// 益事 Worker 入口（Cloudflare Workers + 静态资源）
// - /api/chat  : 同域转发魔搭 OpenAI 兼容对话接口（文本 Qwen / 识图 Qwen-VL）
// - /api/image : 文生图代理（Qwen-Image，兼容同步与异步任务）
// - /api/health: 部署自检（只报告密钥是否配置，不泄露密钥）
// 其余请求交给静态资源（index.html / css / js / imagenes）。
// 密钥只来自 Workers 的 Secret：env.MODELSCOPE_API_KEY。

const BASES = [
  'https://api-inference.modelscope.cn/v1',
  'https://api-inference.modelscope.ai/v1'
];
const TEXT_MODEL = 'Qwen/Qwen3.5-35B-A3B';
const VISION_MODEL = 'Qwen/Qwen3.5-35B-A3B';
const IMAGE_MODEL = 'Qwen/Qwen-Image';
const TEXT_FALLBACKS = ['Qwen/Qwen3.8-Flash-Next', 'Qwen/Qwen3.5-27B', 'Qwen/Qwen4-35B-A3B'];
const VISION_FALLBACKS = ['PaddlePaddle/ERNIE-4.5-VL-28B-A3B-PT', 'OpenGVLab/InternVL3_5-241B-A28B'];
const IMAGE_FALLBACKS = ['Qwen/Qwen-Image-2512', 'Tongyi-MAI/Z-Image-Turbo'];

const MAX_MESSAGES = 12;
const MAX_TEXT_CHARS = 4000;
const MAX_IMAGE_CHARS = 6000000; // data URL 上限，约 4.5MB 原图
const MAX_PROMPT_CHARS = 800;
const POLL_TIMES = 6;
const POLL_INTERVAL = 1500;

const SYSTEM_PROMPT = [
  '你是「益事」的通用 AI 助手，服务对象包括老人、儿童和成年人。',
  '用户问什么都可以回答：生活、学习、工作、写作、翻译、科技、旅行、美食、影视、音乐、健康常识等。',
  '请始终使用通俗易懂的中文大白话回答，句子短、步骤清楚，必要时分点说明；先直接回答，再补充必要的注意事项。',
  '遇到紧急或危险情况（如胸痛、昏迷、火灾、正在被骗转账），先提醒立即拨打 110、120 或反诈专线 96110，并给出当下最关键的处置步骤。',
  '不要做医学诊断、不要推荐具体药物剂量；不确定时如实说明并建议咨询专业人士或官方渠道。',
  '不生成违法、暴力、色情或伤害他人的内容；不索要身份证号、银行卡号、验证码等敏感信息。',
  '回答尽量控制在 500 字以内，语气自然、友好、可执行。'
].join('\n');

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders() }
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getKey(env) {
  let key = env && env.MODELSCOPE_API_KEY;
  if (typeof key !== 'string') return '';
  key = key.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key;
}

let modelsCache = { at: 0, ids: [] };

async function listModels() {
  const now = Date.now();
  if (modelsCache.ids.length && now - modelsCache.at < 10 * 60 * 1000) {
    return modelsCache.ids;
  }
  try {
    const res = await fetch(`${BASES[0]}/models`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return modelsCache.ids;
    const data = await res.json();
    const ids = (data && data.data ? data.data : [])
      .map((m) => m && m.id)
      .filter(Boolean);
    modelsCache = { at: now, ids };
    return ids;
  } catch (_) {
    return modelsCache.ids;
  }
}

function modelCandidates(preferred, fallbacks, ids, kind) {
  const all = [preferred, ...fallbacks];
  if (!ids || !ids.length) return all;
  const available = all.filter((m) => ids.includes(m));
  if (available.length) return available;
  if (kind === 'vision') return [preferred];
  const qwen = ids.find((id) => /^Qwen\/Qwen(3\.5|3\.8|4)/.test(id));
  return qwen ? [qwen] : [preferred];
}

function normalizeMessages(input) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const m of input) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;

    if (typeof m.content === 'string') {
      const text = m.content.trim().slice(0, MAX_TEXT_CHARS);
      if (text) out.push({ role: m.role, content: text });
      continue;
    }

    if (Array.isArray(m.content)) {
      const parts = [];
      for (const p of m.content) {
        if (!p || typeof p !== 'object') continue;
        if (p.type === 'text' && typeof p.text === 'string') {
          const text = p.text.trim().slice(0, MAX_TEXT_CHARS);
          if (text) parts.push({ type: 'text', text });
        } else if (p.type === 'image_url' && p.image_url && typeof p.image_url.url === 'string') {
          const url = p.image_url.url;
          if ((/^data:image\//i.test(url) || /^https?:\/\//i.test(url)) && url.length <= MAX_IMAGE_CHARS) {
            parts.push({ type: 'image_url', image_url: { url } });
          }
        }
      }
      if (parts.length) out.push({ role: m.role, content: parts });
    }
  }
  return out.slice(-MAX_MESSAGES);
}

function accountHint(text) {
  const t = String(text || '');
  if (/email (verification|verify)|verify (your )?email|verified account|complete your profile|账户验证|邮箱验证|账号验证/i.test(t)) {
    return '魔搭账号还没完成邮箱/账户验证。请打开 https://modelscope.cn/my/settings/account 完成邮箱验证和资料补全后再试；令牌本身通常没问题。';
  }
  if (/real.?name|实名/i.test(t)) {
    return '魔搭账号已绑定阿里云，但阿里云账号还没完成实名认证。请打开 https://www.modelscope.cn/my/accountsettings 完成实名认证后再试；令牌本身通常没问题。';
  }
  if (/bind.*alibaba|bind your alibaba|绑定阿里云|阿里云账号/i.test(t)) {
    return '魔搭账号还没绑定阿里云账号。请登录 ModelScope，在账号设置里绑定阿里云账号并完成实名认证后再试；令牌本身通常没问题。';
  }
  return '';
}

function chatError(status, raw, model, ids) {
  const text = String(raw || '');
  if (status === 429 || /quota|额度|rate limit|too many/i.test(text)) {
    return 'AI 免费额度暂时用完了，请过一会儿再试。';
  }
  if (status === 403) {
    const hint = accountHint(text);
    if (hint) return hint;
    return '魔搭以 403 拒绝了请求，通常是账号未完成验证/实名，或该模型无权限。请打开 https://modelscope.cn/my/settings/account 检查账号状态后再试。';
  }
  if (status === 401) {
    const hint = accountHint(text);
    if (hint) return hint;
    if (ids && ids.length && model && !ids.includes(model)) {
      return 'AI 模型已下架或暂不可用，请稍后重试。';
    }
    return 'AI 服务鉴权失败：请确认 MODELSCOPE_API_KEY 是 ModelScope 访问令牌（通常以 ms- 开头，且没有多余空格）；若令牌无误，也可能是所选模型已下架。';
  }
  if (status === 404 || /model.*not.*(found|exist)|no such model/i.test(text)) {
    return 'AI 模型暂不可用，请稍后重试或切换其他模型。';
  }
  return 'AI 服务暂时不可用，请稍后再试。';
}

function imageError(status, raw) {
  const text = String(raw || '');
  if (status === 429 || /quota|额度|rate limit|too many|insufficient/i.test(text)) {
    return '图片生成额度暂时用完了，请明天再试，或先使用文字问答。';
  }
  if (status === 403) {
    const hint = accountHint(text);
    if (hint) return hint;
    return '魔搭以 403 拒绝了生图请求，通常是账号未完成验证/实名或该模型无权限。请打开 https://modelscope.cn/my/settings/account 检查账号状态后再试。';
  }
  if (status === 401) {
    const hint = accountHint(text);
    if (hint) return hint;
    return 'AI 服务鉴权失败：请确认 MODELSCOPE_API_KEY 是 ModelScope 访问令牌；也可能是生图模型暂不可用。';
  }
  return '图片生成暂时不可用，请稍后再试。';
}

function extractImageUrl(node) {
  if (!node) return '';
  if (typeof node === 'string') {
    return /^https?:\/\/\S+$/i.test(node) ? node : '';
  }
  if (typeof node !== 'object') return '';
  if (typeof node.url === 'string' && /^https?:\/\//i.test(node.url)) return node.url;
  if (typeof node.b64_json === 'string' && node.b64_json) {
    return `data:image/png;base64,${node.b64_json}`;
  }
  for (const key of ['data', 'images', 'output', 'output_images', 'results', 'result']) {
    const value = node[key];
    if (Array.isArray(value)) {
      for (const item of value) {
        const url = extractImageUrl(item);
        if (url) return url;
      }
    } else if (value && typeof value === 'object') {
      const url = extractImageUrl(value);
      if (url) return url;
    }
  }
  return '';
}

async function handleHealth(env) {
  const key = getKey(env);
  return json({
    ok: true,
    worker: 'yishi',
    keyConfigured: Boolean(key),
    keyLooksLikeAccessToken: /^ms-/.test(key),
    keyLength: key.length,
    textModel: TEXT_MODEL,
    visionModel: VISION_MODEL,
    imageModel: IMAGE_MODEL,
    time: new Date().toISOString()
  });
}

function probeChat(key, model) {
  return (async () => {
    const out = {};
    for (const base of BASES) {
      const name = base.includes('.ai/') ? 'ai' : 'cn';
      try {
        const res = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: 'ping' }],
            temperature: 0,
            max_tokens: 1,
            stream: false
          })
        });
        const raw = await res.text();
        let data = null;
        try {
          data = JSON.parse(raw);
        } catch (_) {}
        const content = data && data.choices && data.choices[0] && data.choices[0].message
          ? data.choices[0].message.content
          : '';
        const err = data && data.error && data.error.message
          ? String(data.error.message)
          : res.ok ? '' : String(raw).slice(0, 200);
        out[name] = {
          status: res.status,
          ok: res.ok,
          contentLength: typeof content === 'string' ? content.length : 0,
          error: err ? err.replace(key, '***').slice(0, 240) : ''
        };
        if (res.ok) break;
        if (res.status !== 401 && res.status !== 403) break;
      } catch (e) {
        out[name] = { status: 0, ok: false, error: String(e).slice(0, 160) };
      }
    }
    return out;
  })();
}

let diagCache = { at: 0, result: null };
const DIAG_TTL = 10 * 60 * 1000;

async function handleDiag(env, url) {
  const now = Date.now();
  if (diagCache.result && now - diagCache.at < DIAG_TTL) {
    return json({ ...diagCache.result, cached: true });
  }
  const key = getKey(env);
  const ids = await listModels();
  const textModel = modelCandidates(TEXT_MODEL, TEXT_FALLBACKS, ids, 'text')[0] || TEXT_MODEL;
  const result = {
    keyConfigured: Boolean(key),
    keyLooksLikeAccessToken: /^ms-/.test(key),
    keyLength: key.length,
    modelsListed: ids.length,
    textModel,
    textModelListed: ids.includes(textModel),
    visionModel: modelCandidates(VISION_MODEL, VISION_FALLBACKS, ids, 'vision')[0] || VISION_MODEL,
    imageModel: IMAGE_MODEL,
    probe: null
  };
  if (key && url.searchParams.get('probe') === '1') {
    result.probe = await probeChat(key, textModel);
  }
  diagCache = { at: now, result };
  return json(result);
}

async function handleChat(request, env) {
  const key = getKey(env);
  if (!key) {
    return json({ error: 'AI 代理未配置密钥：请在 Workers 的 Runtime variables and secrets 添加 Secret 类型的 MODELSCOPE_API_KEY。' }, 500);
  }

  let payload;
  try {
    payload = await request.json();
  } catch (_) {
    return json({ error: '请求格式不正确，需要 JSON。' }, 400);
  }

  const messages = normalizeMessages(payload && payload.messages);
  if (!messages.length) {
    return json({ error: '没有可发送的对话内容。' }, 400);
  }

  const hasImage = messages.some(
    (m) => Array.isArray(m.content) && m.content.some((c) => c.type === 'image_url')
  );

  const ids = await listModels();
  const candidates = modelCandidates(
    hasImage ? VISION_MODEL : TEXT_MODEL,
    hasImage ? VISION_FALLBACKS : TEXT_FALLBACKS,
    ids,
    hasImage ? 'vision' : 'text'
  );

  let lastStatus = 0;
  let lastRaw = '';
  let usedModel = candidates[0] || (hasImage ? VISION_MODEL : TEXT_MODEL);

  for (let bi = 0; bi < BASES.length; bi += 1) {
    const base = BASES[bi];
    const list = bi === 0 ? candidates : candidates.slice(0, 1);
    for (const model of list) {
      usedModel = model;
      let upstream;
      try {
        upstream = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
            temperature: 0.5,
            max_tokens: 900,
            stream: false
          })
        });
      } catch (_) {
        lastStatus = 0;
        lastRaw = '';
        continue;
      }

      const rawText = await upstream.text();
      lastStatus = upstream.status;
      lastRaw = rawText;

      if (!upstream.ok) {
        if (upstream.status === 403) {
          return json({ error: chatError(upstream.status, rawText, model, ids), status: upstream.status }, 502);
        }
        if (upstream.status !== 401 && upstream.status !== 403 && upstream.status !== 404) {
          return json({ error: chatError(upstream.status, rawText, model, ids), status: upstream.status }, 502);
        }
        if (ids.length && ids.includes(model)) break;
        continue;
      }

      let data;
      try {
        data = JSON.parse(rawText);
      } catch (_) {
        return json({ error: 'AI 服务返回格式异常，请稍后再试。' }, 502);
      }

      const reply = data && data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : '';

      if (typeof reply !== 'string' || !reply.trim()) {
        return json({ error: 'AI 没有返回有效内容，请再问一次。' }, 502);
      }

      return json({ reply: reply.trim(), model });
    }
  }

  if (lastStatus === 0) {
    return json({ error: '连接 AI 服务失败，请稍后再试。' }, 502);
  }
  return json({ error: chatError(lastStatus, lastRaw, usedModel, ids), status: lastStatus }, 502);
}

async function fetchTask(base, key, taskId) {
  const res = await fetch(`${base}/tasks/${encodeURIComponent(taskId)}`, {
    headers: {
      Authorization: `Bearer ${key}`,
      'X-ModelScope-Task-Type': 'image_generation'
    }
  });
  const raw = await res.text();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch (_) {}
  return { ok: res.ok, status: res.status, raw, data };
}

async function handleImage(request, env) {
  const key = getKey(env);
  if (!key) {
    return json({ error: 'AI 代理未配置密钥：请在 Workers 的 Runtime variables and secrets 添加 Secret 类型的 MODELSCOPE_API_KEY。' }, 500);
  }

  let payload;
  try {
    payload = await request.json();
  } catch (_) {
    return json({ error: '请求格式不正确，需要 JSON。' }, 400);
  }

  const prompt = String((payload && payload.prompt) || '').trim().slice(0, MAX_PROMPT_CHARS);
  if (!prompt) {
    return json({ error: '请提供想生成的图片主题。' }, 400);
  }

  const fullPrompt = `${prompt}。风格：清新现代的插画，构图简洁，配色自然；如画面需要文字，请使用清晰易读的中文。`;
  const candidates = [IMAGE_MODEL, ...IMAGE_FALLBACKS];

  let lastStatus = 0;
  let lastRaw = '';

  for (let bi = 0; bi < BASES.length; bi += 1) {
    const base = BASES[bi];
    const list = bi === 0 ? candidates : [IMAGE_MODEL];
    for (const model of list) {
      let upstream;
      try {
        upstream = await fetch(`${base}/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
            'X-ModelScope-Async-Mode': 'true'
          },
          body: JSON.stringify({
            model,
            prompt: fullPrompt,
            n: 1,
            size: '1024x1024'
          })
        });
      } catch (_) {
        lastStatus = 0;
        lastRaw = '';
        continue;
      }

      const rawText = await upstream.text();
      lastStatus = upstream.status;
      lastRaw = rawText;

      if (!upstream.ok) {
        if (upstream.status === 403) {
          return json({ error: imageError(upstream.status, rawText), status: upstream.status }, 502);
        }
        if (upstream.status !== 401 && upstream.status !== 403 && upstream.status !== 404) {
          return json({ error: imageError(upstream.status, rawText), status: upstream.status }, 502);
        }
        continue;
      }

      let data;
      try {
        data = JSON.parse(rawText);
      } catch (_) {
        return json({ error: 'AI 图像服务返回格式异常，请稍后再试。' }, 502);
      }

      let image = extractImageUrl(data);
      const taskId = data && (data.task_id || data.id || (data.data && data.data.task_id));

      if (!image && taskId) {
        for (let i = 0; i < POLL_TIMES && !image; i += 1) {
          await sleep(POLL_INTERVAL);
          const task = await fetchTask(base, key, taskId);
          if (!task.ok) {
            if (task.status === 429 || task.status === 401 || task.status === 403) {
              return json({ error: imageError(task.status, task.raw) }, 502);
            }
            continue;
          }
          const status = task.data && (task.data.task_status || task.data.status || '');
          if (/FAILED|ERROR/i.test(String(status))) {
            return json({ error: '图片生成失败，可能今日免费额度已用完，请稍后再试。' }, 502);
          }
          image = extractImageUrl(task.data);
          if (image) break;
        }
      }

      if (!image && taskId) {
        return json({ error: '图片仍在生成中，请稍后再试；若持续失败可能是今日免费额度已用完。' }, 504);
      }
      if (!image) {
        return json({ error: 'AI 没有返回图片，可能今日免费额度已用完。' }, 502);
      }

      return json({ image, model });
    }
  }

  if (lastStatus === 0) {
    return json({ error: '连接 AI 图像服务失败，请稍后再试。' }, 502);
  }
  return json({ error: imageError(lastStatus, lastRaw), status: lastStatus }, 502);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith('/api/')) {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders() });
      }
      if (path === '/api/health') {
        return handleHealth(env);
      }
      if (path === '/api/diag') {
        return handleDiag(env, url);
      }
      if (path === '/api/chat') {
        if (request.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);
        return handleChat(request, env);
      }
      if (path === '/api/image') {
        if (request.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);
        return handleImage(request, env);
      }
      return json({ error: '接口不存在。' }, 404);
    }

    // 非 API 请求交给静态资源
    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not Found', { status: 404 });
  }
};
