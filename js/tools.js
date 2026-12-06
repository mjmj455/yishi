document.addEventListener('DOMContentLoaded', () => {
  const api = window.yishiApi || {};
  const client = api.client || null;
  const MAX_FILE_BYTES = 50 * 1024 * 1024;
  const ALLOWED_EXT = ['exe', 'msi', 'apk', 'dmg', 'pkg', 'zip', '7z', 'rar', 'gz', 'tgz', 'deb', 'rpm'];
  const FILE_HINT = '未选择文件。支持 Windows / Android / macOS 安装包或压缩包；文件会上传到私有存储待审核，SHA-256 只在本机计算。';
  const STATUS_LABELS = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
  };

  const linksEl = document.getElementById('software-links');
  const linksRefreshBtn = document.getElementById('software-links-refresh');
  const mineEl = document.getElementById('software-mine');
  const mineRefreshBtn = document.getElementById('software-mine-refresh');
  const toolsFeedback = document.getElementById('tools-feedback');
  const openBtn = document.getElementById('open-software-submit');

  const modal = document.getElementById('software-submit-modal');
  const form = document.getElementById('software-submit-form');
  const nameInput = document.getElementById('software-name');
  const urlInput = document.getElementById('software-official-url');
  const fileInput = document.getElementById('software-file');
  const fileInfo = document.getElementById('software-file-info');
  const hashInput = document.getElementById('software-hash');
  const submitBtn = document.getElementById('software-submit-btn');
  const submitFeedback = document.getElementById('software-submit-feedback');

  if (!linksEl || !mineEl || !modal) return;

  let authUser = null;
  let pendingFile = null;
  let pendingHash = '';
  let hashing = false;
  let hashToken = 0;
  let mineToken = 0;

  function showBox(el, text, type) {
    if (!el) return;
    if (!text) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'feedback';
      return;
    }
    el.hidden = false;
    el.textContent = text;
    el.className = `feedback ${type || 'error'}`;
  }

  function rawMessage(err) {
    return String(err && err.message ? err.message : err);
  }

  function humanize(err) {
    return (api.humanizeError && api.humanizeError(err)) || rawMessage(err);
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('zh-CN');
    } catch (_) {
      return String(iso).slice(0, 10);
    }
  }

  function isHttpUrl(url) {
    return /^https?:\/\/\S+/i.test(String(url || '').trim());
  }

  function domainOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch (_) {
      return '';
    }
  }

  function emptyBox(text) {
    const box = document.createElement('div');
    box.className = 'empty-box';
    box.textContent = text;
    return box;
  }

  function renderLinks(rows) {
    linksEl.innerHTML = '';
    if (!rows.length) {
      linksEl.appendChild(emptyBox('官方链接库还是空的。你可以在 Supabase 运行 supabase/m6.sql 里的种子链接，或等管理员在后续后台上架。'));
      return;
    }
    rows.forEach((row) => {
      const name = String(row.name || '未命名入口');
      const url = String(row.official_url || '').trim();
      if (!isHttpUrl(url)) return;

      const link = document.createElement('a');
      link.className = 'tool-link';
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      const icon = document.createElement('span');
      icon.className = 'tool-link-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<i data-lucide="link"></i>';

      const body = document.createElement('span');
      body.className = 'tool-link-body';
      const strong = document.createElement('strong');
      strong.textContent = name;
      const small = document.createElement('small');
      small.textContent = domainOf(url) || '官方链接';
      body.appendChild(strong);
      body.appendChild(small);

      const arrow = document.createElement('span');
      arrow.className = 'tool-link-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.innerHTML = '<i data-lucide="arrow-up-right"></i>';

      link.appendChild(icon);
      link.appendChild(body);
      link.appendChild(arrow);
      linksEl.appendChild(link);
    });

    if (!linksEl.children.length) {
      linksEl.appendChild(emptyBox('官方链接库里的地址格式不正确，请管理员在后续后台修正。'));
    }
    if (typeof window.yishiRefreshIcons === 'function') window.yishiRefreshIcons();
  }

  async function loadLinks() {
    linksEl.innerHTML = '';
    const tip = document.createElement('p');
    tip.className = 'nota';
    tip.textContent = '正在加载官方入口…';
    linksEl.appendChild(tip);

    if (!client) {
      linksEl.innerHTML = '';
      linksEl.appendChild(emptyBox('Supabase 未连接，暂时无法读取官方链接库。'));
      return;
    }
    try {
      const { data, error } = await client
        .from('software_links')
        .select('id, name, official_url, created_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      renderLinks(data || []);
    } catch (err) {
      const raw = rawMessage(err);
      linksEl.innerHTML = '';
      if (/relation .* does not exist|schema cache/i.test(raw)) {
        linksEl.appendChild(emptyBox('官方链接表还没创建，请在 Supabase SQL Editor 运行 supabase/m6.sql。'));
      } else if (/permission denied|row-level security|policy/i.test(raw)) {
        linksEl.appendChild(emptyBox('官方链接表缺少读取权限，请运行 supabase/m6.sql 里的 software_links 授权 SQL。'));
      } else {
        linksEl.appendChild(emptyBox(`读取官方链接失败：${humanize(err)}`));
      }
    }
  }

  function renderMine(rows) {
    mineEl.innerHTML = '';
    if (!rows.length) {
      mineEl.appendChild(emptyBox('还没有投递记录。点击右上角「+ 投递软件」，选择安装包后会在本机计算 SHA-256 指纹。'));
      return;
    }

    rows.forEach((row) => {
      const box = document.createElement('div');
      box.className = 'submission-row';

      const head = document.createElement('div');
      head.className = 'submission-head';

      const name = document.createElement('span');
      name.className = 'submission-name';
      name.textContent = row.name || '未命名软件';

      const status = document.createElement('span');
      const st = STATUS_LABELS[row.status] ? row.status : 'pending';
      status.className = st === 'approved' ? 'chip-meta' : `chip-meta estado-${st}`;
      status.textContent = STATUS_LABELS[st] || st;

      head.appendChild(name);
      head.appendChild(status);

      const hash = document.createElement('p');
      hash.className = 'submission-hash';
      hash.textContent = `SHA-256：${row.file_hash || '—'}`;

      const meta = document.createElement('p');
      meta.className = 'nota';
      meta.textContent = `投递时间：${formatDate(row.created_at)}`;

      const actions = document.createElement('div');
      actions.className = 'submission-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'boton-次 copy-hash-btn';
      copyBtn.textContent = '复制指纹';
      copyBtn.addEventListener('click', async () => {
        if (!row.file_hash) return;
        try {
          await navigator.clipboard.writeText(row.file_hash);
          showBox(toolsFeedback, 'SHA-256 指纹已复制。', 'ok');
        } catch (_) {
          showBox(toolsFeedback, '未能自动复制，请长按指纹手动复制。', 'error');
        }
      });
      actions.appendChild(copyBtn);

      if (isHttpUrl(row.official_url)) {
        const openLink = document.createElement('button');
        openLink.type = 'button';
        openLink.className = 'boton-次';
        openLink.textContent = '查看官网';
        openLink.addEventListener('click', () => {
          window.open(row.official_url, '_blank', 'noopener,noreferrer');
        });
        actions.appendChild(openLink);
      }

      box.appendChild(head);
      box.appendChild(hash);
      box.appendChild(meta);
      box.appendChild(actions);
      mineEl.appendChild(box);
    });
  }

  async function loadMine() {
    const token = ++mineToken;
    mineEl.innerHTML = '';
    if (!authUser) {
      mineEl.appendChild(emptyBox('登录后可以查看自己投递的软件和审核状态。'));
      return;
    }
    if (!client) {
      mineEl.appendChild(emptyBox('Supabase 未连接，暂时无法读取投递记录。'));
      return;
    }

    const tip = document.createElement('p');
    tip.className = 'nota';
    tip.textContent = '正在加载我的投递…';
    mineEl.appendChild(tip);

    try {
      const { data, error } = await client
        .from('software_submissions')
        .select('id, name, official_url, file_hash, status, created_at')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (token !== mineToken) return;
      if (error) throw error;
      renderMine(data || []);
    } catch (err) {
      if (token !== mineToken) return;
      const raw = rawMessage(err);
      mineEl.innerHTML = '';
      if (/relation .* does not exist|schema cache/i.test(raw)) {
        mineEl.appendChild(emptyBox('投递表还没创建，请在 Supabase SQL Editor 运行 supabase/m6.sql。'));
      } else if (/permission denied|row-level security|policy/i.test(raw)) {
        mineEl.appendChild(emptyBox('投递表缺少读取权限，请运行 supabase/m6.sql 里的 software_submissions 授权 SQL。'));
      } else {
        mineEl.appendChild(emptyBox(`读取投递记录失败：${humanize(err)}`));
      }
    }
  }

  async function sha256Hex(file) {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function resetSubmit() {
    hashToken += 1;
    form.reset();
    pendingFile = null;
    pendingHash = '';
    hashing = false;
    hashInput.value = '';
    fileInfo.textContent = FILE_HINT;
    submitBtn.disabled = false;
    submitBtn.textContent = '提交审核';
    showBox(submitFeedback, '', '');
  }

  function closeSubmit() {
    modal.hidden = true;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '提交审核';
    }
  }

  function openSubmit() {
    if (!authUser) {
      showBox(toolsFeedback, '投递软件需要先登录账号，请到「我的」登录后再来。', 'error');
      if (window.yishiApp && window.yishiApp.switchTab) window.yishiApp.switchTab('profile');
      return;
    }
    resetSubmit();
    showBox(toolsFeedback, '', '');
    modal.hidden = false;
    nameInput.focus();
  }

  fileInput.addEventListener('change', async () => {
    const token = ++hashToken;
    pendingFile = null;
    pendingHash = '';
    hashInput.value = '';
    hashing = false;
    submitBtn.disabled = false;
    submitBtn.textContent = '提交审核';
    showBox(submitFeedback, '', '');

    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      fileInfo.textContent = FILE_HINT;
      return;
    }

    const extMatch = (file.name || '').match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';
    if (!ALLOWED_EXT.includes(ext)) {
      showBox(submitFeedback, '请选择安装包或压缩包（如 exe、msi、apk、dmg、pkg、zip、7z、rar）。', 'error');
      fileInput.value = '';
      fileInfo.textContent = FILE_HINT;
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showBox(submitFeedback, '文件超过 50MB，请换一个更小的安装包或压缩包。', 'error');
      fileInput.value = '';
      fileInfo.textContent = FILE_HINT;
      return;
    }
    if (!window.crypto || !crypto.subtle) {
      showBox(submitFeedback, '当前环境不支持本地 SHA-256（需要 https 或 localhost）。请用手机浏览器打开部署后的网址。', 'error');
      fileInput.value = '';
      fileInfo.textContent = FILE_HINT;
      return;
    }

    hashing = true;
    submitBtn.disabled = true;
    submitBtn.textContent = '正在计算指纹…';
    showBox(submitFeedback, '', '');
    fileInfo.textContent = `正在计算 ${file.name} 的 SHA-256…`;
    try {
      const hash = await sha256Hex(file);
      if (token !== hashToken) return;
      pendingFile = file;
      pendingHash = hash;
      hashInput.value = hash;
      fileInfo.textContent = `已选：${file.name}（${(file.size / 1024 / 1024).toFixed(2)} MB），指纹已计算。`;
    } catch (err) {
      if (token !== hashToken) return;
      showBox(submitFeedback, `计算 SHA-256 失败：${humanize(err)}`, 'error');
      fileInput.value = '';
      fileInfo.textContent = FILE_HINT;
    } finally {
      if (token === hashToken) {
        hashing = false;
        submitBtn.disabled = !pendingFile;
        submitBtn.textContent = '提交审核';
      }
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!authUser) {
      showBox(submitFeedback, '请先登录后再投递。', 'error');
      return;
    }
    if (!client) {
      showBox(submitFeedback, 'Supabase 未连接，暂时无法投递。', 'error');
      return;
    }
    if (hashing) {
      showBox(submitFeedback, '还在计算 SHA-256，请稍等一下。', 'error');
      return;
    }

    const name = nameInput.value.trim();
    const officialUrl = urlInput.value.trim();
    if (!name) {
      showBox(submitFeedback, '请填写软件名称。', 'error');
      return;
    }
    if (officialUrl && !isHttpUrl(officialUrl)) {
      showBox(submitFeedback, '官网地址需要以 http:// 或 https:// 开头。', 'error');
      return;
    }
    if (!pendingFile || !pendingHash) {
      showBox(submitFeedback, '请先选择安装包，并等待 SHA-256 指纹计算完成。', 'error');
      return;
    }

    const fileToUpload = pendingFile;
    const hashToSubmit = pendingHash;
    const extMatch = (fileToUpload.name || '').match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'bin';
    const rand = Math.random().toString(36).slice(2, 8);
    const storagePath = `${authUser.id}/${Date.now()}_${rand}.${ext}`;

    submitBtn.disabled = true;
    submitBtn.textContent = '正在上传安装包…';
    showBox(submitFeedback, '', '');
    try {
      const { error: upErr } = await client.storage
        .from('software-private')
        .upload(storagePath, fileToUpload, {
          contentType: fileToUpload.type || 'application/octet-stream',
          upsert: false
        });
      if (upErr) throw upErr;

      submitBtn.textContent = '正在写入投递记录…';
      const { error: insErr } = await client
        .from('software_submissions')
        .insert({
          user_id: authUser.id,
          name,
          official_url: officialUrl || '',
          file_hash: hashToSubmit,
          storage_path: storagePath,
          status: 'pending'
        });
      if (insErr) throw insErr;

      modal.hidden = true;
      await loadMine();
      showBox(toolsFeedback, '投递成功！文件已存入私有存储，等待管理员审核；SHA-256 指纹已记录。', 'ok');
    } catch (err) {
      const raw = rawMessage(err);
      if (/Bucket not found|bucket.*not.*found/i.test(raw)) {
        showBox(submitFeedback, '私有存储桶 software-private 还没创建，请运行 supabase/m6.sql。', 'error');
      } else if (/relation .* does not exist|schema cache/i.test(raw)) {
        showBox(submitFeedback, '投递表还没创建，请运行 supabase/m6.sql。', 'error');
      } else if (/row-level security|policy|permission denied|unauthorized/i.test(raw)) {
        showBox(submitFeedback, '存储桶或投递表缺少权限，请运行 supabase/m6.sql 里的投递授权 SQL。', 'error');
      } else if (/too large|maximum.*size|exceeded/i.test(raw)) {
        showBox(submitFeedback, '文件超过存储桶大小限制，请换一个更小的安装包。', 'error');
      } else {
        showBox(submitFeedback, humanize(err), 'error');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '提交审核';
    }
  });

  openBtn.addEventListener('click', openSubmit);
  linksRefreshBtn.addEventListener('click', loadLinks);
  mineRefreshBtn.addEventListener('click', loadMine);

  modal.querySelectorAll('[data-cerrar-modal]').forEach((btn) => {
    btn.addEventListener('click', closeSubmit);
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeSubmit();
  });

  window.addEventListener('yishi:auth-changed', (e) => {
    const detail = (e && e.detail) || {};
    authUser = detail.user || null;
    if (!authUser && !modal.hidden) closeSubmit();
    loadMine();
  });

  loadLinks();
  loadMine();
});
