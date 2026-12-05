// 益事 Worker 入口（Cloudflare Workers + 静态资源）
// - /api/chat  : 同域转发魔搭 OpenAI 兼容对话接口（文本 Qwen / 识图 Qwen-VL）
// - /api/image : 文生图代理（Qwen-Image，兼容同步与异步任务）
// - /api/health: 部署自检（只报告密钥是否配置，不泄露密钥）
// 其余请求交给静态资源（index.html / css / js / imagenes）。
// 密钥只来自 Workers 的 Secret：env.MODELSCOPE_API_KEY。

const BASE = 'https://api-inference.modelscope.cn/v1';
const TEXT_MODEL = 'Qwen/Qwen2.5-7B-Instruct';
const VISION_MODEL = 'Qwen/Qwen2.5-VL-7B-Instruct';
const IMAGE_MODEL = 'Qwen/Qwen-Image';

const MAX_MESSAGES = 12;
const MAX_TEXT_CHARS = 4000;
const MAX_IMAGE_CHARS = 6000000; // data URL 上限，约 4.5MB 原图
const MAX_PROMPT_CHARS = 800;
const POLL_TIMES = 6;
const POLL_INTERVAL = 1500;

const SYSTEM_PROMPT = [
  '你是「益事」公益常识助手，服务对象包括老人、儿童和成年人。',
  '请始终使用通俗易懂的中文大白话回答，句子短、步骤清楚，必要时分点说明。',
  '重点覆盖：防范电信与养老诈骗、急救常识、食品安全、居家与出行安全、绿色软件使用。',
  '遇到紧急或危险情况（如胸痛、昏迷、火灾、正在被骗转账），先提醒立即拨打 110、120 或反诈专线 96110，并给出当下最关键的处置步骤。',
  '不要做医学诊断、不要推荐具体药物剂量；不确定时如实说明并建议咨询专业人士或官方渠道。',
  '不生成违法、暴力、色情或伤害他人的内容；不索要身份证号、银行卡号、验证码等敏感信息。',
  '回答尽量控制在 400 字以内，语气温和、可执行。'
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

function chatError(status, raw) {
  const text = String(raw || '');
  if (status === 429 || /quota|额度|rate limit|too many/i.test(text)) {
    return 'AI 免费额度暂时用完了，请过一会儿再试。';
  }
  if (status === 401 || status === 403 || /unauthorized|invalid.*(key|token)|api.?key/i.test(text)) {
    return 'AI 服务鉴权失败，请在 Workers 的 Runtime variables and secrets 里检查 MODELSCOPE_API_KEY（Secret）。';
  }
  if (status === 404 || /model.*not.*(found|exist)|no such model/i.test(text)) {
    return 'AI 模型暂不可用，请稍后重试或切换其他模型。';
  }
  return 'AI 服务暂时不可用，请稍后再试。';
}

function imageError(status, raw) {
  const text = String(raw || '');
  if (status === 429 || /quota|额度|rate limit|too many|insufficient/i.test(text)) {
    return '科普图解生成额度暂时用完了，请明天再试，或先使用文字问答。';
  }
  if (status === 401 || status === 403 || /unauthorized|invalid.*(key|token)/i.test(text)) {
    return 'AI 服务鉴权失败，请在 Workers 的 Secret 里检查 MODELSCOPE_API_KEY。';
  }
  return '图解生成暂时不可用，请稍后再试。';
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
  return json({
    ok: true,
    worker: 'yishi',
    keyConfigured: Boolean(env && env.MODELSCOPE_API_KEY),
    time: new Date().toISOString()
  });
}

async function handleChat(request, env) {
  const key = env && env.MODELSCOPE_API_KEY;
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
  const model = hasImage ? VISION_MODEL : TEXT_MODEL;

  let upstream;
  try {
    upstream = await fetch(`${BASE}/chat/completions`, {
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
    return json({ error: '连接 AI 服务失败，请稍后再试。' }, 502);
  }

  const rawText = await upstream.text();
  if (!upstream.ok) {
    return json({ error: chatError(upstream.status, rawText), status: upstream.status }, 502);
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

async function fetchTask(key, taskId) {
  const res = await fetch(`${BASE}/tasks/${encodeURIComponent(taskId)}`, {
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
  const key = env && env.MODELSCOPE_API_KEY;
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
    return json({ error: '请提供想生成的科普图解主题。' }, 400);
  }

  const fullPrompt = `${prompt}。风格：公益科普宣传插画，扁平化，中文大字清晰，配色温暖，适合老人和儿童阅读，画面简洁。`;

  let upstream;
  try {
    upstream = await fetch(`${BASE}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'X-ModelScope-Async-Mode': 'true'
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        prompt: fullPrompt,
        n: 1,
        size: '1024x1024'
      })
    });
  } catch (_) {
    return json({ error: '连接 AI 图像服务失败，请稍后再试。' }, 502);
  }

  const rawText = await upstream.text();
  if (!upstream.ok) {
    return json({ error: imageError(upstream.status, rawText), status: upstream.status }, 502);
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
      const task = await fetchTask(key, taskId);
      if (!task.ok) {
        if (task.status === 429 || task.status === 401 || task.status === 403) {
          return json({ error: imageError(task.status, task.raw) }, 502);
        }
        continue;
      }
      const status = task.data && (task.data.task_status || task.data.status || '');
      if (/FAILED|ERROR/i.test(String(status))) {
        return json({ error: '图解生成失败，可能今日免费额度已用完，请稍后再试。' }, 502);
      }
      image = extractImageUrl(task.data);
      if (image) break;
    }
  }

  if (!image && taskId) {
    return json({ error: '图解仍在生成中，请稍后再试；若持续失败可能是今日免费额度已用完。' }, 504);
  }
  if (!image) {
    return json({ error: 'AI 没有返回图片，可能今日免费额度已用完。' }, 502);
  }

  return json({ image, model: IMAGE_MODEL });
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
