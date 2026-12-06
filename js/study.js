// 益事学习视频模块：分类筛选、播放统计、点赞收藏、投稿上传、举报与快捷审核
document.addEventListener('DOMContentLoaded', () => {
  const api = window.yishiApi;
  if (!api || !api.client) return;

  const client = api.client;
  const LIKED_KEY = 'yishi_liked_videos';
  const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
  const FILE_HINT = '未选择文件（若在应用内置预览里点按没反应，是 WebView 不支持系统文件选择器；请切换到上方「填写视频链接」，或用手机浏览器打开本网页再上传）';
  const CAT_LABELS = {
    elder: '银发课堂', kid: '童心守护', adult: '成人通识',
    生活: '生活', 美食: '美食', 旅游: '旅游', 影视: '影视', 音乐: '音乐',
    科技: '科技', 搞笑: '搞笑', 学习: '学习', 游戏: '游戏', 其他: '其他'
  };
  const CAT_ICONS = {
    elder: 'sprout', kid: 'baby', adult: 'shield-check', 生活: 'house', 美食: 'utensils',
    旅游: 'plane', 影视: 'clapperboard', 音乐: 'music', 科技: 'cpu', 搞笑: 'smile',
    学习: 'book-open', 游戏: 'gamepad-2', 其他: 'shapes'
  };
  const STATUS_LABELS = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
  };

  const catButtons = document.querySelectorAll('[data-study-cat]');
  const chipFavorites = document.getElementById('chip-favorites');
  const chipMine = document.getElementById('chip-mine');
  const searchInput = document.getElementById('study-search');
  const refreshBtn = document.getElementById('study-refresh-btn');
  const openUploadBtn = document.getElementById('open-upload-btn');
  const studyFeedback = document.getElementById('study-feedback');
  const videoListEl = document.getElementById('video-list');

  // 播放弹窗元素
  const playerModal = document.getElementById('video-player-modal');
  const playerTitle = document.getElementById('player-title');
  const playerVideo = document.getElementById('player-video');
  const playerCat = document.getElementById('player-cat');
  const playerStatus = document.getElementById('player-status');
  const playerStats = document.getElementById('player-stats');
  const playerAuthor = document.getElementById('player-author');
  const playerAuthorBtn = document.getElementById('player-author-btn');
  const playerAuthorAvatar = document.getElementById('player-author-avatar');
  const playerIntro = document.getElementById('player-intro');
  const playerLikeBtn = document.getElementById('player-like-btn');
  const playerFavBtn = document.getElementById('player-fav-btn');
  const playerReportToggle = document.getElementById('player-report-toggle');
  const reportForm = document.getElementById('report-form');
  const reportReasonInput = document.getElementById('report-reason');
  const reportSubmitBtn = document.getElementById('report-submit-btn');
  const reportCancelBtn = document.getElementById('report-cancel-btn');
  const adminVideoBar = document.getElementById('admin-video-bar');
  const adminApproveBtn = document.getElementById('admin-approve-btn');
  const adminRejectBtn = document.getElementById('admin-reject-btn');
  const playerFeedback = document.getElementById('player-feedback');

  // 上传弹窗元素
  const uploadModal = document.getElementById('video-upload-modal');
  const uploadForm = document.getElementById('upload-form');
  const uploadTitleInput = document.getElementById('upload-title');
  const uploadCategorySelect = document.getElementById('upload-category');
  const uploadIntroInput = document.getElementById('upload-intro');
  const uploadCoverInput = document.getElementById('upload-cover');
  const uploadModeTabs = document.querySelectorAll('[data-upload-mode]');
  const uploadFileGroup = document.getElementById('upload-file-group');
  const uploadFileInput = document.getElementById('upload-file');
  const uploadFileName = document.getElementById('upload-file-name');
  const uploadUrlGroup = document.getElementById('upload-url-group');
  const uploadUrlInput = document.getElementById('upload-url');
  const uploadFeedback = document.getElementById('upload-feedback');
  const uploadSubmitBtn = document.getElementById('upload-submit-btn');

  let uploadMode = 'file';

  let authUser = null;
  let authProfile = null;
  let activeCat = 'all';
  let videos = [];
  let authorMap = new Map();
  let favoriteIds = new Set();
  let likedIds = loadLikedSet();
  let playedThisSession = new Set();
  let activeVideo = null;

  function loadLikedSet() {
    try {
      const raw = JSON.parse(localStorage.getItem(LIKED_KEY) || '[]');
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveLikedSet() {
    try {
      localStorage.setItem(LIKED_KEY, JSON.stringify(Array.from(likedIds)));
    } catch (_) {}
  }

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

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('zh-CN');
    } catch (_) {
      return String(iso).slice(0, 10);
    }
  }

  function resolveVideoUrl(storagePath) {
    if (!storagePath) return '';
    if (/^https?:\/\//i.test(storagePath)) return storagePath;
    const { data } = client.storage.from('videos').getPublicUrl(storagePath);
    return (data && data.publicUrl) || '';
  }

  function isAdmin() {
    return Boolean(authProfile && authProfile.is_admin);
  }

  function refreshIcons() {
    if (typeof window.yishiRefreshIcons === 'function') window.yishiRefreshIcons();
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function safeUrl(value) {
    const url = String(value || '').trim();
    return /^https?:\/\/\S+/i.test(url) ? url : '';
  }

  function authorProfile(id) {
    return authorMap.get(id) || { id, nickname: '学习伙伴' };
  }

  function authorName(id) {
    return authorProfile(id).nickname || '学习伙伴';
  }

  function avatarMarkup(profile, cls) {
    const p = profile || {};
    const url = safeUrl(p.avatar_url);
    return `<span class="avatar ${cls || ''}">${url
      ? `<img src="${esc(url)}" alt="" loading="lazy">`
      : esc((p.nickname || '学').slice(0, 1))}</span>`;
  }

  function coverMarkup(url, category) {
    const safe = safeUrl(url);
    return `<div class="study-cover">${safe
      ? `<img src="${esc(safe)}" alt="" loading="lazy">`
      : `<span class="cover-placeholder"><i data-lucide="${CAT_ICONS[category] || 'clapperboard'}"></i></span>`}</div>`;
  }

  function startOfWeek() {
    const now = new Date();
    const day = now.getUTCDay();
    const diff = (day + 6) % 7;
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff));
  }

  function setCategory(cat) {
    activeCat = cat || 'all';
    catButtons.forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.studyCat === activeCat));
    });
    renderVideoList();
  }

  function filteredVideos() {
    const kw = (searchInput.value || '').trim().toLowerCase();
    return videos.filter((v) => {
      if (activeCat === 'favorites') {
        if (!favoriteIds.has(v.id)) return false;
      } else if (activeCat === 'mine') {
        if (!authUser || v.user_id !== authUser.id) return false;
      } else if (activeCat !== 'all') {
        if (v.category !== activeCat) return false;
      }

      // 普通列表中隐藏他人未过审视频（RLS 已拦截，这里再做前端一致展示）
      if (activeCat !== 'mine' && !isAdmin()) {
        const isOwn = authUser && v.user_id === authUser.id;
        if (v.status !== 'approved' && !isOwn) return false;
      }

      if (kw) {
        const hay = `${v.title || ''} ${v.intro || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function renderVideoList() {
    videoListEl.innerHTML = '';
    const list = filteredVideos();

    if (list.length === 0) {
      const empty = document.createElement('article');
      empty.className = 'tarjeta';
      const title = document.createElement('h2');
      title.textContent = activeCat === 'favorites'
        ? '还没有收藏视频'
        : activeCat === 'mine'
          ? '你还没有投稿过视频'
          : '暂时没有匹配的学习视频';
      const desc = document.createElement('p');
      desc.className = 'nota';
      desc.textContent = activeCat === 'all' && videos.length === 0
        ? '你可以点击首页的发布按钮上传第一个学习视频，并在播放弹窗里直接审核发布。'
        : '试试切换其他分类或清空搜索关键词。';
      empty.appendChild(title);
      empty.appendChild(desc);
      videoListEl.appendChild(empty);
      return;
    }

    list.forEach((v) => {
      const card = document.createElement('article');
      card.className = 'tarjeta video-card';

      const cover = document.createElement('div');
      cover.innerHTML = coverMarkup(v.cover_url, v.category);
      card.appendChild(cover);

      const top = document.createElement('div');
      top.className = 'video-card-top';

      const catBadge = document.createElement('span');
      catBadge.className = 'chip-meta';
      catBadge.textContent = CAT_LABELS[v.category] || '视频';
      top.appendChild(catBadge);

      if (v.status !== 'approved') {
        const st = document.createElement('span');
        st.className = `chip-meta estado-${v.status}`;
        st.textContent = STATUS_LABELS[v.status] || v.status;
        top.appendChild(st);
      }

      const body = document.createElement('div');
      const h2 = document.createElement('h2');
      h2.className = 'video-card-titulo';
      h2.textContent = v.title || '未命名视频';

      const intro = document.createElement('p');
      intro.className = 'nota';
      intro.textContent = (v.intro || '').trim() || '暂无简介，点击观看了解详细常识。';

      body.appendChild(h2);
      body.appendChild(intro);

      const foot = document.createElement('div');
      foot.className = 'video-card-pie';

      const meta = document.createElement('button');
      meta.type = 'button';
      meta.className = 'author-chip';
      meta.dataset.openUser = v.user_id || '';
      meta.innerHTML = `${avatarMarkup(authorProfile(v.user_id), 'avatar-xs')}<span>${esc(authorName(v.user_id))}</span><span class="nota">${v.plays || 0} 播放 · ${v.likes || 0} 赞</span>`;

      const watchBtn = document.createElement('button');
      watchBtn.type = 'button';
      watchBtn.className = 'boton-次';
      watchBtn.innerHTML = '<i data-lucide="play"></i> 观看';
      watchBtn.addEventListener('click', () => openPlayer(v.id));

      foot.appendChild(meta);
      foot.appendChild(watchBtn);

      card.appendChild(top);
      card.appendChild(body);
      card.appendChild(foot);
      videoListEl.appendChild(card);
    });
  }

  function updatePlayerButtons() {
    if (!activeVideo) return;
    const liked = likedIds.has(activeVideo.id);
    const faved = favoriteIds.has(activeVideo.id);

    playerLikeBtn.innerHTML = `<i data-lucide="thumbs-up"></i> ${liked ? '已赞' : '点赞'} (${activeVideo.likes || 0})`;
    playerLikeBtn.classList.toggle('activo', liked);

    playerFavBtn.innerHTML = `<i data-lucide="star"></i> ${faved ? '已收藏' : '收藏'}`;
    playerFavBtn.classList.toggle('activo', faved);

    playerStats.textContent = `${activeVideo.plays || 0} 播放 · ${activeVideo.likes || 0} 赞`;

    if (activeVideo.status !== 'approved') {
      playerStatus.hidden = false;
      playerStatus.className = `chip-meta estado-${activeVideo.status}`;
      playerStatus.textContent = STATUS_LABELS[activeVideo.status] || activeVideo.status;
    } else {
      playerStatus.hidden = true;
    }

    adminVideoBar.hidden = !isAdmin();
  }

  async function openPlayer(videoOrId) {
    const videoId = typeof videoOrId === 'string' ? videoOrId : (videoOrId && videoOrId.id);
    let v = videos.find((item) => item.id === videoId);
    if (!v && videoId) {
      try {
        let res = await client
          .from('videos')
          .select('id, user_id, title, category, intro, storage_path, cover_url, status, plays, likes, created_at')
          .eq('id', videoId)
          .maybeSingle();
        if (res.error && /cover_url|column .* does not exist|42703/i.test(res.error.message || '')) {
          res = await client
            .from('videos')
            .select('id, user_id, title, category, intro, storage_path, status, plays, likes, created_at')
            .eq('id', videoId)
            .maybeSingle();
          if (!res.error && res.data) res.data.cover_url = null;
        }
        if (!res.error && res.data) {
          v = res.data;
          videos.push(v);
        }
      } catch (_) {}
    }
    if (!v) return;
    activeVideo = v;
    showBox(playerFeedback, '', '');
    reportForm.hidden = true;
    reportForm.reset();

    playerTitle.textContent = v.title || '视频播放';
    playerCat.textContent = CAT_LABELS[v.category] || '视频';
    const ap = authorProfile(v.user_id);
    playerAuthor.innerHTML = `${esc(ap.nickname || '学习伙伴')} <span class="nota">· ${esc(formatDate(v.created_at))}</span>`;
    if (playerAuthorAvatar) {
      playerAuthorAvatar.innerHTML = safeUrl(ap.avatar_url)
        ? `<img src="${esc(safeUrl(ap.avatar_url))}" alt="">`
        : esc((ap.nickname || '学').slice(0, 1));
    }
    if (playerAuthorBtn) playerAuthorBtn.dataset.openUser = v.user_id || '';
    playerIntro.textContent = (v.intro || '').trim() || '暂无文字简介。';

    const url = resolveVideoUrl(v.storage_path);
    if (url) {
      playerVideo.src = url;
    } else {
      playerVideo.removeAttribute('src');
      playerVideo.load();
      showBox(playerFeedback, '该视频暂无可播放地址。', 'error');
    }

    updatePlayerButtons();
    playerModal.hidden = false;
    refreshIcons();
    if (window.yishiSocial && window.yishiSocial.mountComments) {
      window.yishiSocial.mountComments(document.getElementById('video-comments'), 'video', v.id);
    }

    if (!playedThisSession.has(v.id)) {
      playedThisSession.add(v.id);
      try {
        const { error } = await client.rpc('inc_plays', { v: v.id });
        if (!error) {
          v.plays = (v.plays || 0) + 1;
          updatePlayerButtons();
          renderVideoList();
        }
      } catch (_) {}
    }
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.hidden = true;
    if (modalId === 'video-player-modal') {
      playerVideo.pause();
      playerVideo.removeAttribute('src');
      playerVideo.load();
      activeVideo = null;
    }
  }

  async function loadStudyData() {
    showBox(studyFeedback, '', '');
    try {
      let res = await client
        .from('videos')
        .select('id, user_id, title, category, intro, cover_url, storage_path, status, plays, likes, created_at')
        .order('created_at', { ascending: false });
      if (res.error && /cover_url|column .* does not exist|42703/i.test(res.error.message || '')) {
        res = await client
          .from('videos')
          .select('id, user_id, title, category, intro, storage_path, status, plays, likes, created_at')
          .order('created_at', { ascending: false });
        if (!res.error && res.data) res.data.forEach((v) => { v.cover_url = null; });
      }
      if (res.error) throw res.error;
      videos = res.data || [];

      const userIds = Array.from(new Set(videos.map((v) => v.user_id).filter(Boolean)));
      authorMap = new Map();
      if (userIds.length > 0) {
        const { data: profs } = await client
          .from('profiles')
          .select('*')
          .in('id', userIds);
        (profs || []).forEach((p) => {
          authorMap.set(p.id, p);
        });
      }

      favoriteIds = new Set();
      if (authUser) {
        const { data: favRows } = await client
          .from('favorites')
          .select('video_id')
          .eq('user_id', authUser.id);
        (favRows || []).forEach((r) => favoriteIds.add(r.video_id));
      }

      renderVideoList();
      refreshIcons();
      if (activeVideo) {
        const fresh = videos.find((x) => x.id === activeVideo.id);
        if (fresh) {
          activeVideo = fresh;
          updatePlayerButtons();
        }
      }
    } catch (err) {
      videos = [];
      renderVideoList();
      const raw = String(err && err.message ? err.message : err);
      if (/permission denied/i.test(raw)) {
        showBox(studyFeedback, '学习视频表尚未完成授权（permission denied）。请先在 Supabase SQL Editor 运行 supabase/m6.sql 提供的授权 SQL，再点「刷新」。', 'error');
      } else {
        showBox(studyFeedback, `加载课程失败：${api.humanizeError(err)}`, 'error');
      }
    }
  }

  // 事件绑定
  catButtons.forEach((btn) => {
    btn.addEventListener('click', () => setCategory(btn.dataset.studyCat));
  });

  searchInput.addEventListener('input', renderVideoList);
  refreshBtn.addEventListener('click', loadStudyData);

  document.querySelectorAll('[data-cerrar-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.cerrarModal));
  });
  [playerModal, uploadModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal.id);
    });
  });

  function setUploadMode(mode) {
    uploadMode = mode === 'url' ? 'url' : 'file';
    uploadModeTabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t.dataset.uploadMode === uploadMode));
    });
    uploadFileGroup.hidden = uploadMode !== 'file';
    uploadUrlGroup.hidden = uploadMode !== 'url';
    showBox(uploadFeedback, '', '');
  }

  uploadModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => setUploadMode(tab.dataset.uploadMode));
  });

  uploadFileInput.addEventListener('change', () => {
    const f = uploadFileInput.files && uploadFileInput.files[0];
    if (!f) {
      uploadFileName.textContent = FILE_HINT;
      return;
    }
    const mb = (f.size / (1024 * 1024)).toFixed(2);
    uploadFileName.textContent = `已选：${f.name}（${mb} MB）`;
  });

  openUploadBtn.addEventListener('click', () => {
    if (!authUser) {
      showBox(studyFeedback, '投稿视频需要先登录账号，请先在「我的」完成登录。', 'error');
      if (window.yishiApp && window.yishiApp.switchTab) {
        window.yishiApp.switchTab('profile');
      }
      return;
    }
    showBox(uploadFeedback, '', '');
    uploadForm.reset();
    uploadFileName.textContent = FILE_HINT;
    setUploadMode('file');
    uploadModal.hidden = false;
  });

  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!authUser) return;
    showBox(uploadFeedback, '', '');

    const title = uploadTitleInput.value.trim();
    const category = uploadCategorySelect.value;
    const intro = uploadIntroInput.value.trim();
    const coverUrl = uploadCoverInput ? uploadCoverInput.value.trim() : '';

    if (!title) {
      showBox(uploadFeedback, '请填写视频标题。', 'error');
      return;
    }
    if (coverUrl && !/^https?:\/\/\S+/i.test(coverUrl)) {
      showBox(uploadFeedback, '封面地址需要以 http:// 或 https:// 开头。', 'error');
      return;
    }

    if (!isAdmin()) {
      try {
        const { count } = await client.from('videos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', authUser.id)
          .gte('created_at', startOfWeek().toISOString());
        if ((count || 0) >= 20) {
          showBox(uploadFeedback, '本周发布次数已达上限，请下周再试', 'error');
          return;
        }
      } catch (_) {}
    }

    let storagePath = '';
    uploadSubmitBtn.disabled = true;

    try {
      if (uploadMode === 'url') {
        const videoUrl = (uploadUrlInput.value || '').trim();
        if (!/^https?:\/\/.+/i.test(videoUrl)) {
          showBox(uploadFeedback, '请输入以 http:// 或 https:// 开头的有效视频地址。', 'error');
          uploadSubmitBtn.disabled = false;
          return;
        }
        storagePath = videoUrl;
      } else {
        const file = uploadFileInput.files && uploadFileInput.files[0];
        if (!file) {
          showBox(uploadFeedback, '请先选择一个视频文件，或切换到「填写视频链接」。', 'error');
          uploadSubmitBtn.disabled = false;
          return;
        }
        const isVideo = (file.type && file.type.startsWith('video/')) ||
          /\.(mp4|webm|mov|m4v|3gp|mkv|avi)$/i.test(file.name || '');
        if (!isVideo) {
          showBox(uploadFeedback, '请选择视频文件（如 MP4、WebM、MOV）。', 'error');
          uploadSubmitBtn.disabled = false;
          return;
        }
        if (file.size > MAX_VIDEO_BYTES) {
          showBox(uploadFeedback, '视频文件超过 50MB，请压缩或换一个更短的片段再传。', 'error');
          uploadSubmitBtn.disabled = false;
          return;
        }

        const extMatch = (file.name || '').match(/\.([a-zA-Z0-9]+)$/);
        const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';
        const rand = Math.random().toString(36).slice(2, 8);
        storagePath = `${authUser.id}/${Date.now()}_${rand}.${ext}`;

        uploadSubmitBtn.textContent = '正在上传视频…';
        const { error: upErr } = await client.storage
          .from('videos')
          .upload(storagePath, file, {
            contentType: file.type || 'video/mp4',
            upsert: false
          });
        if (upErr) throw upErr;
      }

      uploadSubmitBtn.textContent = '正在写入课程记录…';
      const payload = {
        user_id: authUser.id,
        title,
        category,
        intro,
        cover_url: coverUrl || null,
        storage_path: storagePath,
        status: 'pending'
      };
      let { error: insErr } = await client.from('videos').insert(payload);
      if (insErr && /cover_url|column .* does not exist|42703/i.test(insErr.message || '')) {
        const fallback = { ...payload };
        delete fallback.cover_url;
        ({ error: insErr } = await client.from('videos').insert(fallback));
      }
      if (insErr) throw insErr;

      closeModal('video-upload-modal');
      setCategory('mine');
      await loadStudyData();
      showBox(studyFeedback, '投稿成功！已进入「我的投稿」（待审核状态），管理员审核通过后所有人可见。', 'ok');
    } catch (err) {
      const raw = String(err && err.message ? err.message : err);
      if (/本周发布次数已达上限/.test(raw)) {
        showBox(uploadFeedback, '本周发布次数已达上限，请下周再试', 'error');
      } else if (/row-level security|policy|unauthorized/i.test(raw)) {
        showBox(uploadFeedback, '存储桶或数据表缺少上传权限，请确认已执行 supabase/m6.sql 里的 Storage 策略。', 'error');
      } else {
        showBox(uploadFeedback, api.humanizeError(err), 'error');
      }
    } finally {
      uploadSubmitBtn.disabled = false;
      uploadSubmitBtn.textContent = '提交并等待审核';
    }
  });

  playerLikeBtn.addEventListener('click', async () => {
    if (!activeVideo) return;
    if (likedIds.has(activeVideo.id)) {
      showBox(playerFeedback, '你已经给这条视频点过赞啦！', 'ok');
      return;
    }
    playerLikeBtn.disabled = true;
    showBox(playerFeedback, '', '');
    try {
      const { error } = await client.rpc('inc_likes', { v: activeVideo.id });
      if (error) throw error;
      likedIds.add(activeVideo.id);
      saveLikedSet();
      activeVideo.likes = (activeVideo.likes || 0) + 1;
      updatePlayerButtons();
      renderVideoList();
    } catch (err) {
      const raw = String(err && err.message ? err.message : err);
      if (/Could not find the function|inc_likes/i.test(raw)) {
        showBox(playerFeedback, '请先在 Supabase SQL Editor 执行 supabase/m6.sql 创建 inc_likes 函数。', 'error');
      } else {
        showBox(playerFeedback, api.humanizeError(err), 'error');
      }
    } finally {
      playerLikeBtn.disabled = false;
    }
  });

  playerFavBtn.addEventListener('click', async () => {
    if (!activeVideo) return;
    if (!authUser) {
      showBox(playerFeedback, '收藏课程需要先登录账号，请点底部「我的」登录。', 'error');
      return;
    }
    playerFavBtn.disabled = true;
    showBox(playerFeedback, '', '');
    const faved = favoriteIds.has(activeVideo.id);
    try {
      if (faved) {
        const { error } = await client
          .from('favorites')
          .delete()
          .eq('user_id', authUser.id)
          .eq('video_id', activeVideo.id);
        if (error) throw error;
        favoriteIds.delete(activeVideo.id);
        showBox(playerFeedback, '已取消收藏。', 'ok');
      } else {
        const { error } = await client
          .from('favorites')
          .insert({ user_id: authUser.id, video_id: activeVideo.id });
        if (error) throw error;
        favoriteIds.add(activeVideo.id);
        showBox(playerFeedback, '已加入「我的收藏」！', 'ok');
      }
      updatePlayerButtons();
      if (activeCat === 'favorites') renderVideoList();
    } catch (err) {
      showBox(playerFeedback, api.humanizeError(err), 'error');
    } finally {
      playerFavBtn.disabled = false;
    }
  });

  playerReportToggle.addEventListener('click', () => {
    if (!authUser) {
      showBox(playerFeedback, '提交举报需要先登录账号，请先前往「我的」登录。', 'error');
      return;
    }
    reportForm.hidden = !reportForm.hidden;
    showBox(playerFeedback, '', '');
  });

  reportCancelBtn.addEventListener('click', () => {
    reportForm.hidden = true;
    reportForm.reset();
  });

  reportForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeVideo || !authUser) return;
    const reason = reportReasonInput.value.trim();
    if (!reason) return;

    reportSubmitBtn.disabled = true;
    showBox(playerFeedback, '', '');
    try {
      const { error } = await client
        .from('reports')
        .insert({
          target_type: 'video',
          target_id: activeVideo.id,
          reason,
          reporter: authUser.id
        });
      if (error) throw error;
      reportForm.hidden = true;
      reportForm.reset();
      showBox(playerFeedback, '举报已提交，感谢你帮助维护社区内容安全。', 'ok');
    } catch (err) {
      showBox(playerFeedback, api.humanizeError(err), 'error');
    } finally {
      reportSubmitBtn.disabled = false;
    }
  });

  async function adminSetStatus(newStatus) {
    if (!activeVideo || !isAdmin()) return;
    adminApproveBtn.disabled = true;
    adminRejectBtn.disabled = true;
    showBox(playerFeedback, '', '');
    try {
      const { error } = await client
        .from('videos')
        .update({ status: newStatus })
        .eq('id', activeVideo.id);
      if (error) throw error;
      activeVideo.status = newStatus;
      updatePlayerButtons();
      renderVideoList();
      showBox(playerFeedback, newStatus === 'approved' ? '已审核通过，所有人现在都可以在课程列表看到它！' : '已驳回该视频。', 'ok');
    } catch (err) {
      showBox(playerFeedback, api.humanizeError(err), 'error');
    } finally {
      adminApproveBtn.disabled = false;
      adminRejectBtn.disabled = false;
    }
  }

  adminApproveBtn.addEventListener('click', () => adminSetStatus('approved'));
  adminRejectBtn.addEventListener('click', () => adminSetStatus('rejected'));

  window.addEventListener('yishi:auth-changed', (e) => {
    const detail = (e && e.detail) || {};
    authUser = detail.user || null;
    authProfile = detail.profile || null;

    chipFavorites.hidden = !authUser;
    chipMine.hidden = !authUser;
    if (!authUser && (activeCat === 'favorites' || activeCat === 'mine')) {
      activeCat = 'all';
      catButtons.forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.studyCat === 'all'));
      });
    }
    loadStudyData();
  });

  // 初始先拉取公开课程
  loadStudyData();

  window.yishiStudy = {
    openVideo: openPlayer,
    reload: loadStudyData
  };
});
