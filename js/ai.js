// 益事 M3 AI 公益助手：文本问答、图片识别、科普图解生成与本地对话记录
document.addEventListener('DOMContentLoaded', () => {
  const cfg = window.YISHI_CONFIG || {};
  const aiCfg = cfg.AI || {};
  const chatEndpoint = aiCfg.CHAT_ENDPOINT || '/api/chat';
  const imageEndpoint = aiCfg.IMAGE_ENDPOINT || '/api/image';
  const HISTORY_KEY = (cfg.STORAGE_KEYS && cfg.STORAGE_KEYS.AI_HISTORY) || 'yishi_ai_history';
  const MAX_HISTORY = 60;
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

  const messagesEl = document.getElementById('ai-messages');
  if (!messagesEl) return;

  const inputEl = document.getElementById('ai-input');
  const sendBtn = document.getElementById('ai-send-btn');
  const imageGenBtn = document.getElementById('ai-image-gen-btn');
  const imageInput = document.getElementById('ai-image-input');
  const attachPreview = document.getElementById('ai-attach-preview');
  const attachImg = document.getElementById('ai-attach-img');
  const attachRemove = document.getElementById('ai-attach-remove');
  const clearBtn = document.getElementById('ai-clear-btn');
  const statusEl = document.getElementById('ai-status');
  const suggestionsEl = document.getElementById('ai-suggestions');

  let history = loadHistory();
  let pendingImage = '';
  let busy = false;

  function loadHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
        .map((m) => ({
          role: m.role,
          text: typeof m.text === 'string' ? m.text : '',
          image: typeof m.image === 'string' && /^https?:\/\//.test(m.image) ? m.image : '',
          hasImage: Boolean(m.hasImage)
        }))
        .slice(-MAX_HISTORY);
    } catch (_) {
      return [];
    }
  }

  function persist() {
    const slim = history.slice(-MAX_HISTORY).map((m) => ({
      role: m.role,
      text: m.text || '',
      image: m.image && /^https?:\/\//.test(m.image) ? m.image : '',
      hasImage: Boolean(m.image || m.hasImage)
    }));
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(slim));
    } catch (_) {}
  }

  function showStatus(text, type) {
    if (!statusEl) return;
    if (!text) {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.className = 'banner';
      return;
    }
    statusEl.hidden = false;
    statusEl.textContent = text;
    statusEl.className = type === 'ok' ? 'feedback ok' : 'banner';
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function makeAvatar(role) {
    const av = document.createElement('div');
    av.className = 'ai-avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = role === 'user' ? '我' : '益';
    return av;
  }

  function renderMessage(msg) {
    const row = document.createElement('div');
    row.className = `ai-msg ai-msg-${msg.role}`;
    if (msg.error) row.classList.add('ai-msg-error');

    row.appendChild(makeAvatar(msg.role));

    const bubble = document.createElement('div');
    bubble.className = 'ai-burbuja';

    if (msg.text) {
      bubble.appendChild(document.createTextNode(msg.text));
    }

    if (msg.image) {
      const img = document.createElement('img');
      img.src = msg.image;
      img.alt = msg.role === 'user' ? '我发送的图片' : 'AI 生成的科普图解';
      img.loading = 'lazy';
      bubble.appendChild(img);
    } else if (msg.hasImage && msg.role === 'user') {
      const desc = document.createElement('span');
      desc.className = 'ai-imagen-desc';
      desc.textContent = '（图片消息：为节省本机存储，刷新后不再显示图片，可重新发送）';
      bubble.appendChild(desc);
    }

    row.appendChild(bubble);
    messagesEl.appendChild(row);
  }

  function renderBienvenida() {
    const box = document.createElement('div');
    box.className = 'ai-bienvenida';
    const h = document.createElement('h2');
    h.textContent = '你好，我是益事公益助手';
    const p = document.createElement('p');
    p.className = 'nota';
    p.textContent = '可以问我防诈骗、急救、食品安全、居家安全等常识；也可以发一张截图或照片，我帮你看看有没有风险。';
    box.appendChild(h);
    box.appendChild(p);
    messagesEl.appendChild(box);
  }

  function renderAll() {
    messagesEl.innerHTML = '';
    if (!history.length) {
      renderBienvenida();
      return;
    }
    history.forEach(renderMessage);
    scrollToBottom();
  }

  function showTyping(label) {
    removeTyping();
    const row = document.createElement('div');
    row.className = 'ai-msg ai-msg-assistant';
    row.id = 'ai-typing-indicator';
    row.appendChild(makeAvatar('assistant'));

    const bubble = document.createElement('div');
    bubble.className = 'ai-burbuja';
    if (label) {
      const t = document.createElement('span');
      t.textContent = label;
      bubble.appendChild(t);
    }
    const dots = document.createElement('span');
    dots.className = 'ai-typing';
    dots.innerHTML = '<span></span><span></span><span></span>';
    bubble.appendChild(dots);
    row.appendChild(bubble);
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function removeTyping() {
    const el = document.getElementById('ai-typing-indicator');
    if (el) el.remove();
  }

  function setBusy(state) {
    busy = state;
    sendBtn.disabled = state;
    imageGenBtn.disabled = state;
    imageInput.disabled = state;
  }

  function clearAttach() {
    pendingImage = '';
    attachPreview.hidden = true;
    attachImg.removeAttribute('src');
    if (imageInput) imageInput.value = '';
  }

  function autoGrow() {
    inputEl.style.height = 'auto';
    inputEl.style.height = `${Math.min(inputEl.scrollHeight, 150)}px`;
  }

  async function safeJson(res) {
    try {
      return await res.json();
    } catch (_) {
      return {};
    }
  }

  function apiErrorMessage(status, data) {
    if (data && data.error) return data.error;
    if (status === 404) {
      return 'AI 代理还没生效（/api 返回 404）。请确认 Worker 已用 src/index.js 部署，并在 Runtime variables and secrets 配置 MODELSCOPE_API_KEY。';
    }
    if (status === 429) return 'AI 免费额度暂时用完了，请过一会儿再试。';
    if (status >= 500) return 'AI 服务暂时不可用，请稍后再试。';
    return 'AI 请求失败，请稍后再试。';
  }

  function buildApiMessages() {
    return history.slice(-12).map((m) => {
      if (m.role === 'user' && m.image) {
        return {
          role: 'user',
          content: [
            { type: 'text', text: m.text || '请帮我看看这张图片有没有风险。' },
            { type: 'image_url', image_url: { url: m.image } }
          ]
        };
      }
      return { role: m.role, content: m.text || '' };
    });
  }

  async function callChat() {
    if (window.location.protocol === 'file:') {
      throw new Error('当前是本地文件方式打开，无法调用 AI 代理。请用部署后的网址（或本地开发服务器）访问。');
    }
    let res;
    try {
      res = await fetch(chatEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: buildApiMessages() })
      });
    } catch (_) {
      throw new Error('网络请求失败，请检查手机网络后重试。');
    }
    const data = await safeJson(res);
    if (!res.ok) throw new Error(apiErrorMessage(res.status, data));
    if (data.error) throw new Error(data.error);
    return (data.reply || '').trim() || '（AI 没有返回内容，请再问一次。）';
  }

  async function sendMessage(text, image) {
    text = (text || '').trim();
    if (!text && !image) return;
    if (busy) return;

    showStatus('');
    setBusy(true);

    history.push({ role: 'user', text, image: image || '', hasImage: Boolean(image) });
    persist();
    renderAll();
    inputEl.value = '';
    autoGrow();
    clearAttach();
    showTyping();

    try {
      const reply = await callChat();
      removeTyping();
      history.push({ role: 'assistant', text: reply });
      persist();
      renderAll();
    } catch (err) {
      removeTyping();
      const msg = String(err && err.message ? err.message : err);
      history.push({ role: 'assistant', text: msg, error: true });
      renderAll();
    } finally {
      setBusy(false);
      inputEl.focus();
    }
  }

  async function generateImage() {
    const typed = inputEl.value.trim();
    const lastUser = [...history].reverse().find((m) => m.role === 'user' && m.text);
    const prompt = typed || (lastUser ? lastUser.text : '');
    if (!prompt) {
      showStatus('先在输入框写下想生成的科普图解主题，例如「防电信诈骗三步核查」。', 'error');
      inputEl.focus();
      return;
    }
    if (busy) return;

    showStatus('');
    setBusy(true);
    history.push({ role: 'user', text: `请生成一张科普图解：${prompt}` });
    persist();
    renderAll();
    inputEl.value = '';
    autoGrow();
    showTyping('正在绘制科普图解，请稍候…');

    try {
      if (window.location.protocol === 'file:') {
        throw new Error('当前是本地文件方式打开，无法调用 AI 代理。请用部署后的网址访问。');
      }
      let res;
      try {
        res = await fetch(imageEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt })
        });
      } catch (_) {
        throw new Error('网络请求失败，请检查手机网络后重试。');
      }
      const data = await safeJson(res);
      if (!res.ok) throw new Error(apiErrorMessage(res.status, data));
      if (data.error) throw new Error(data.error);

      const url = data.image || '';
      if (!url) throw new Error('AI 没有返回图片，可能今日免费额度已用完。');

      removeTyping();
      history.push({
        role: 'assistant',
        text: '已为你生成科普图解：',
        image: url,
        hasImage: true
      });
      persist();
      renderAll();
      showStatus('图解已生成。若图片未显示或报额度错误，可稍后再试。', 'ok');
    } catch (err) {
      removeTyping();
      const msg = String(err && err.message ? err.message : err);
      history.push({ role: 'assistant', text: `图解生成失败：${msg}`, error: true });
      renderAll();
    } finally {
      setBusy(false);
    }
  }

  // 事件绑定
  sendBtn.addEventListener('click', () => {
    sendMessage(inputEl.value, pendingImage);
  });

  inputEl.addEventListener('input', autoGrow);

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendMessage(inputEl.value, pendingImage);
    }
  });

  imageGenBtn.addEventListener('click', generateImage);

  imageInput.addEventListener('change', () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) return;
    if (!/^image\//i.test(file.type || '')) {
      showStatus('请选择图片文件（如 JPG、PNG）。', 'error');
      imageInput.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showStatus('图片超过 4MB，请先压缩或换一张更小的图片。', 'error');
      imageInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingImage = String(reader.result || '');
      if (pendingImage) {
        attachImg.src = pendingImage;
        attachPreview.hidden = false;
        showStatus('');
      }
    };
    reader.onerror = () => showStatus('读取图片失败，请重试。', 'error');
    reader.readAsDataURL(file);
    imageInput.value = '';
  });

  attachRemove.addEventListener('click', clearAttach);

  suggestionsEl.querySelectorAll('[data-ai-suggest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      inputEl.value = btn.dataset.aiSuggest || '';
      autoGrow();
      inputEl.focus();
    });
  });

  clearBtn.addEventListener('click', () => {
    if (!history.length) {
      showStatus('当前没有对话记录。', 'ok');
      return;
    }
    if (!window.confirm('确定清空本地对话记录吗？此操作不可恢复。')) return;
    history = [];
    clearAttach();
    persist();
    renderAll();
    showStatus('已清空对话记录。', 'ok');
  });

  renderAll();
});
