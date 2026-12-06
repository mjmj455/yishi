(() => {
  'use strict';

  const ARTICLES = [
    {
      id: 'a01', category: '防诈', icon: 'shield-check', tone: 'tone-1',
      title: '接到“公检法”电话，先做这三件事',
      summary: '凡是让你转账到“安全账户”的，基本都是骗局。先挂断，再核实，最后报警。',
      body: [
        '真正的公检法不会通过电话、社交软件办案，也不会让你把钱转到所谓“安全账户”。听到“涉嫌洗钱”“通缉令”“资金审查”这些词，先保持冷静。',
        '第一步，直接挂断电话。第二步，用自己知道的官方号码回拨相关单位核实，不要拨打对方提供的号码。第三步，如果已经透露了银行卡或验证码，立刻联系银行冻结并拨打 110。',
        '家里有老人的，可以把这段提醒打印出来贴在电话旁。遇到拿不准的情况，先和子女或邻居商量，不要一个人按对方指示操作。'
      ]
    },
    {
      id: 'a02', category: '急救', icon: 'heart-pulse', tone: 'tone-2',
      title: '异物卡喉：海姆立克法怎么用',
      summary: '看到有人突然说不出话、双手抓喉，先判断是否完全梗阻，再决定是否施救。',
      body: [
        '如果对方还能咳嗽、能发声，说明气道没有完全堵住，应鼓励他用力咳嗽，不要盲目拍背或用手抠。',
        '如果对方不能说话、不能咳嗽、面色发紫，应立刻让他身体前倾，用掌根在两肩胛骨之间连续拍击 5 次；若无效，从背后环抱其腹部，快速向内向上冲击 5 次，反复交替，直到异物排出或急救人员到达。',
        '对孕妇或明显肥胖者，腹部冲击位置应改到胸部中央。对 1 岁以下婴儿，应采用拍背和胸部按压的组合，不要直接做成人腹部冲击。施救同时务必让人拨打 120。'
      ]
    },
    {
      id: 'a03', category: '食品安全', icon: 'refrigerator', tone: 'tone-3',
      title: '冰箱不是保险箱：这几种食物别久放',
      summary: '冷藏只能减缓细菌繁殖，不能无限期保鲜。熟食、切开的水果和剩菜要特别注意。',
      body: [
        '熟食和剩菜放进冰箱前应先分装、尽快降温，冷藏建议不超过 24 小时，再次食用前要彻底加热。切开的水果要用保鲜膜包好，尽量当天吃完。',
        '生肉、海鲜和熟食要分层存放，生食放在下层，避免汁液滴到熟食上。冰箱不要塞得太满，冷气需要流通才能保持温度稳定。',
        '如果食物出现酸味、黏液、颜色异常或包装鼓胀，不要尝一口再判断，直接丢弃。冰箱冷藏室建议保持在 4℃ 以下，冷冻室保持在 -18℃ 以下。'
      ]
    },
    {
      id: 'a04', category: '居家安全', icon: 'bath', tone: 'tone-4',
      title: '家里有老人，浴室防滑这样做',
      summary: '浴室是老人跌倒的高发区域。防滑垫、扶手和照明，比事后补救更重要。',
      body: [
        '淋浴区和浴缸旁应铺设带吸盘的防滑垫，地面保持干燥。马桶旁和淋浴区安装牢固的扶手，位置要让老人坐下、起身时都能借力。',
        '洗澡水温不要过高，时间不宜过长。老人洗澡时最好家里有人，门不要反锁，可以在门外留一把备用钥匙。',
        '夜间去卫生间要有感应小夜灯，走道不要堆放杂物。拖鞋选择包脚、防滑的款式，避免穿普通一次性拖鞋进浴室。'
      ]
    },
    {
      id: 'a05', category: '出行安全', icon: 'bike', tone: 'tone-5',
      title: '夜间骑车，前后灯比反光条更重要',
      summary: '被看见，才是夜间骑行安全的第一步。灯光、头盔和路线选择缺一不可。',
      body: [
        '夜间骑车应打开前白灯和后红灯，让机动车和行人更早发现你。反光条和浅色衣物能起到辅助作用，但不能替代主动照明。',
        '尽量选择有路灯、车流较慢的路线，避开大车右转密集的路口。经过路边停车带时放慢速度，防止突然开门。',
        '头盔要系紧下巴带，刹车和轮胎出发前检查一遍。雨天路滑，适当降低速度，不要为了赶时间闯红灯或逆行。'
      ]
    },
    {
      id: 'a06', category: '网络隐私', icon: 'lock-keyhole', tone: 'tone-6',
      title: '晒照片前，先关掉这几个定位信息',
      summary: '照片原图可能带着拍摄地点和时间。分享到公开平台前，最好先处理一下。',
      body: [
        '手机相机默认可能保存位置信息。把照片发到公开平台时，尽量选择“不带位置信息”的分享方式，或者先截图再发布。',
        '家门口、车牌、快递单、孩子的学校和常去的兴趣班，都尽量不要同时出现在一张公开照片里。组合信息比单张照片更容易暴露行踪。',
        '社交账号的隐私设置要定期检查，陌生人可见范围尽量缩小。收到不明链接不要点，验证码和身份证照片不要随意发给他人。'
      ]
    }
  ];

  const STATE_LABELS = { pending: '待审核', approved: '已通过', rejected: '已驳回' };
  const CAT_ICON = {
    elder: 'sprout', kid: 'baby', adult: 'shield-check', 生活: 'house', 美食: 'utensils',
    旅游: 'plane', 影视: 'clapperboard', 音乐: 'music', 科技: 'cpu', 搞笑: 'smile',
    学习: 'book-open', 游戏: 'gamepad-2', 其他: 'shapes'
  };

  const state = {
    channel: 'all',
    query: '',
    authUser: null,
    authProfile: null,
    videos: [],
    games: [],
    profiles: new Map()
  };

  let dom = {};

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    dom = {
      channels: document.getElementById('home-channels'),
      searchForm: document.getElementById('site-search-form'),
      searchInput: document.getElementById('site-search'),
      recoTitle: document.getElementById('home-reco-title'),
      recoSub: document.getElementById('home-reco-sub'),
      recommended: document.getElementById('home-recommended'),
      recoEmpty: document.getElementById('home-reco-empty'),
      hotVideos: document.getElementById('home-hot-videos'),
      hotGames: document.getElementById('home-hot-games'),
      gamesNota: document.getElementById('home-games-nota'),
      articles: document.getElementById('home-articles'),
      articlesEmpty: document.getElementById('home-articles-empty'),
      studySearch: document.getElementById('study-search'),
      globalBanner: document.getElementById('global-banner'),
      publishSheet: document.getElementById('publish-sheet'),
      gameModal: document.getElementById('game-upload-modal'),
      gameForm: document.getElementById('game-upload-form'),
      gameName: document.getElementById('game-name'),
      gameCategory: document.getElementById('game-category'),
      gameIntro: document.getElementById('game-intro'),
      gameCover: document.getElementById('game-cover'),
      gameUrl: document.getElementById('game-url'),
      gameFeedback: document.getElementById('game-upload-feedback'),
      gameSubmit: document.getElementById('game-upload-submit'),
      gameSectionFeedback: document.getElementById('game-section-feedback'),
      myGamesCard: document.getElementById('my-games-card'),
      myGamesEl: document.getElementById('my-games'),
      myGamesRefresh: document.getElementById('my-games-refresh'),
      adminGamesCard: document.getElementById('admin-games-card'),
      adminGamesEl: document.getElementById('admin-games'),
      adminGamesRefresh: document.getElementById('admin-games-refresh'),
      openGamePublish: document.getElementById('open-game-publish'),
      openGameUpload: document.getElementById('open-game-upload')
    };

    if (!dom.recommended) return;
    bindEvents();
    renderAll();
    refreshAuth();
    loadHomeData();
  }

  function bindEvents() {
    document.querySelectorAll('[data-open-publish]').forEach((btn) => {
      btn.addEventListener('click', openPublishSheet);
    });
    if (dom.openGamePublish) dom.openGamePublish.addEventListener('click', openGameModal);
    if (dom.openGameUpload) {
      dom.openGameUpload.addEventListener('click', () => {
        closePublishSheet();
        openGameModal();
      });
    }

    const uploadBtn = document.getElementById('open-upload-btn');
    if (uploadBtn) uploadBtn.addEventListener('click', closePublishSheet);

    if (dom.publishSheet) {
      dom.publishSheet.querySelectorAll('[data-close-publish]').forEach((btn) => {
        btn.addEventListener('click', closePublishSheet);
      });
    }

    if (dom.channels) {
      dom.channels.querySelectorAll('[data-canal]').forEach((btn) => {
        btn.addEventListener('click', () => selectChannel(btn));
      });
    }

    if (dom.searchInput) {
      dom.searchInput.addEventListener('input', () => applySearch(dom.searchInput.value));
    }
    if (dom.searchForm) {
      dom.searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applySearch(dom.searchInput ? dom.searchInput.value : '');
        goTab('home');
        scrollToSection('seccion-recomendados');
      });
    }

    if (dom.gameForm) dom.gameForm.addEventListener('submit', submitGame);
    if (dom.myGamesRefresh) dom.myGamesRefresh.addEventListener('click', loadMyGames);
    if (dom.adminGamesRefresh) dom.adminGamesRefresh.addEventListener('click', loadAdminGames);

    document.querySelectorAll('[data-cerrar-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeAnyModal(btn.dataset.cerrarModal));
    });
    document.querySelectorAll('.modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAnyModal(modal.id);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      closePublishSheet();
      document.querySelectorAll('.modal:not([hidden])').forEach((modal) => closeAnyModal(modal.id));
    });

    window.addEventListener('yishi:auth-changed', (e) => {
      const detail = (e && e.detail) || {};
      state.authUser = detail.user || null;
      state.authProfile = detail.profile || null;
      updateUserCards();
    });
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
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

  function goTab(tab) {
    if (window.yishiApp && typeof window.yishiApp.switchTab === 'function') window.yishiApp.switchTab(tab);
  }

  function showGlobal(text, type) {
    if (!dom.globalBanner) return;
    if (!text) {
      dom.globalBanner.hidden = true;
      dom.globalBanner.textContent = '';
      dom.globalBanner.className = 'banner';
      return;
    }
    dom.globalBanner.hidden = false;
    dom.globalBanner.textContent = text;
    dom.globalBanner.className = type === 'ok' ? 'feedback ok' : 'banner';
  }

  function showBox(box, text, type) {
    if (!box) return;
    if (!text) {
      box.hidden = true;
      box.textContent = '';
      box.className = 'feedback';
      return;
    }
    box.hidden = false;
    box.textContent = text;
    box.className = `feedback ${type || 'error'}`;
  }

  function refreshIcons() {
    if (typeof window.yishiRefreshIcons === 'function') window.yishiRefreshIcons();
  }

  function openPublishSheet() {
    if (!dom.publishSheet) return;
    dom.publishSheet.hidden = false;
    document.body.classList.add('sheet-abierto');
  }

  function closePublishSheet() {
    if (!dom.publishSheet) return;
    dom.publishSheet.hidden = true;
    document.body.classList.remove('sheet-abierto');
  }

  function closeAnyModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    if (id === 'video-player-modal') {
      const video = document.getElementById('player-video');
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    }
  }

  function selectChannel(btn) {
    const canal = btn.dataset.canal || '推荐';
    if (dom.channels) {
      dom.channels.querySelectorAll('[data-canal]').forEach((item) => {
        item.setAttribute('aria-selected', String(item === btn));
      });
    }

    state.query = '';
    if (dom.searchInput) dom.searchInput.value = '';
    syncStudySearch('');

    if (canal === '热门') {
      scrollToSection('seccion-populares');
      return;
    }
    if (canal === '学习') {
      scrollToSection('seccion-aprender');
      return;
    }
    if (canal === '游戏') {
      scrollToSection('seccion-juegos');
      return;
    }

    state.channel = canal === '推荐' ? 'all' : canal;
    renderAll();
    scrollToSection('seccion-recomendados');
  }

  function scrollToSection(id) {
    const section = document.getElementById(id);
    if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function applySearch(value) {
    const query = String(value || '').trim();
    state.query = query;
    if (query) {
      state.channel = 'all';
      if (dom.channels) {
        dom.channels.querySelectorAll('[data-canal]').forEach((item) => {
          item.setAttribute('aria-selected', String(item.dataset.canal === '推荐'));
        });
      }
    }
    syncStudySearch(query);
    renderAll();
  }

  function syncStudySearch(query) {
    if (!dom.studySearch) return;
    dom.studySearch.value = query;
    dom.studySearch.dispatchEvent(new Event('input'));
  }

  function matches(text) {
    if (!state.query) return true;
    return String(text || '').toLowerCase().includes(state.query.toLowerCase());
  }

  function authorProfile(id) {
    return state.profiles.get(id) || { id, nickname: '用户' };
  }

  function authorName(id) {
    return authorProfile(id).nickname || '用户';
  }

  function avatarMarkup(profile, cls) {
    const p = profile || {};
    const url = safeUrl(p.avatar_url);
    return `<span class="avatar ${cls || ''}">${url
      ? `<img src="${esc(url)}" alt="" loading="lazy">`
      : esc((p.nickname || '益').slice(0, 1))}</span>`;
  }

  async function loadProfiles(ids) {
    const api = window.yishiApi;
    if (!api || !api.client) return;
    const list = Array.from(new Set((ids || []).filter(Boolean)));
    if (!list.length) return;
    const { data, error } = await api.client
      .from('profiles')
      .select('*')
      .in('id', list);
    if (error) throw error;
    (data || []).forEach((p) => state.profiles.set(p.id, p));
  }

  async function fetchHomeVideos() {
    const api = window.yishiApi;
    const base = () => api.client.from('videos')
      .select('id, user_id, title, category, intro, cover_url, plays, likes, created_at')
      .eq('status', 'approved').order('created_at', { ascending: false }).limit(80);
    let res = await base();
    if (res.error && /cover_url|column .* does not exist|42703/i.test(res.error.message || '')) {
      res = await api.client.from('videos')
        .select('id, user_id, title, category, intro, plays, likes, created_at')
        .eq('status', 'approved').order('created_at', { ascending: false }).limit(80);
      if (!res.error && res.data) res.data.forEach((v) => { v.cover_url = null; });
    }
    return res;
  }

  async function fetchHomeGames() {
    const api = window.yishiApi;
    let res = await api.client.from('games')
      .select('id, user_id, name, category, intro, game_url, cover_url, heat, rating_avg, rating_count, created_at')
      .eq('status', 'approved').order('heat', { ascending: false }).limit(80);
    if (res.error && /cover_url|rating_avg|rating_count|column .* does not exist|42703/i.test(res.error.message || '')) {
      res = await api.client.from('games')
        .select('id, user_id, name, category, intro, game_url, heat, created_at')
        .eq('status', 'approved').order('heat', { ascending: false }).limit(80);
      if (!res.error && res.data) {
        res.data.forEach((g) => { g.cover_url = null; g.rating_avg = 0; g.rating_count = 0; });
      }
    }
    return res;
  }

  async function loadHomeData() {
    const api = window.yishiApi;
    if (!api || !api.client) {
      renderAll();
      return;
    }
    try {
      const [videosRes, gamesRes] = await Promise.all([fetchHomeVideos(), fetchHomeGames()]);
      state.videos = videosRes.error ? [] : (videosRes.data || []);
      state.games = gamesRes.error ? [] : (gamesRes.data || []);
      if (videosRes.error && gamesRes.error) {
        console.warn('首页内容加载失败：', humanize(videosRes.error.message ? videosRes.error : gamesRes.error));
      }
      await loadProfiles([
        ...state.videos.map((v) => v.user_id),
        ...state.games.map((g) => g.user_id)
      ]);
    } catch (err) {
      console.warn('首页内容加载失败：', humanize(err));
      state.videos = [];
      state.games = [];
    }
    renderAll();
  }

  function filteredItems() {
    const videos = state.videos.filter((v) => matches(`${v.title} ${v.category} ${authorName(v.user_id)} ${v.intro || ''}`));
    const games = state.games.filter((g) => matches(`${g.name} ${g.category} ${authorName(g.user_id)} ${g.intro || ''}`));
    if (state.channel === '游戏') return games.map((g) => ({ type: 'game', item: g }));
    if (state.channel !== 'all') {
      return videos.filter((v) => v.category === state.channel).map((v) => ({ type: 'video', item: v }));
    }
    const mixed = [];
    const max = Math.max(videos.length, games.length);
    for (let i = 0; i < max; i += 1) {
      if (videos[i]) mixed.push({ type: 'video', item: videos[i] });
      if (games[i]) mixed.push({ type: 'game', item: games[i] });
    }
    return mixed;
  }

  function coverMarkup(url, icon) {
    const safe = safeUrl(url);
    return `<div class="feed-cover">${safe
      ? `<img src="${esc(safe)}" alt="" loading="lazy">`
      : `<span class="cover-placeholder"><i data-lucide="${icon || 'image'}"></i></span>`}</div>`;
  }

  function videoCard(v) {
    const p = authorProfile(v.user_id);
    return `<article class="feed-card" data-open-video="${esc(v.id)}" tabindex="0" role="button" aria-label="观看${esc(v.title)}">
      ${coverMarkup(v.cover_url, CAT_ICON[v.category] || 'clapperboard')}
      <div class="feed-body">
        <h3 class="feed-title">${esc(v.title || '未命名视频')}</h3>
        <div class="feed-meta">
          <button type="button" class="author-chip" data-open-user="${esc(v.user_id)}">${avatarMarkup(p, 'avatar-xs')}<span>${esc(p.nickname || '用户')}</span></button>
          <span>${Number(v.plays) || 0} 播放</span>
        </div>
      </div>
    </article>`;
  }

  function gameCard(g) {
    const p = authorProfile(g.user_id);
    return `<article class="feed-card" data-open-game="${esc(g.id)}" tabindex="0" role="button" aria-label="查看游戏${esc(g.name)}">
      ${coverMarkup(g.cover_url, 'gamepad-2')}
      <div class="feed-body">
        <h3 class="feed-title">${esc(g.name || '未命名游戏')}</h3>
        <div class="feed-meta">
          <button type="button" class="author-chip" data-open-user="${esc(g.user_id)}">${avatarMarkup(p, 'avatar-xs')}<span>${esc(p.nickname || '用户')}</span></button>
          <span class="game-score"><i data-lucide="star"></i> ${Number(g.rating_avg || 0).toFixed(1)}</span>
        </div>
      </div>
    </article>`;
  }

  function renderAll() {
    renderRecommended();
    renderHotVideos();
    renderGames();
    renderArticles();
  }

  function renderRecommended() {
    const list = filteredItems();
    dom.recommended.innerHTML = '';
    dom.recoEmpty.hidden = list.length > 0;
    dom.recoEmpty.textContent = '暂无内容';

    if (state.query) {
      dom.recoTitle.textContent = '搜索结果';
      dom.recoSub.textContent = `“${state.query}” · ${list.length} 条内容`;
    } else if (state.channel !== 'all') {
      dom.recoTitle.textContent = state.channel;
      dom.recoSub.textContent = `共 ${list.length} 条内容`;
    } else {
      dom.recoTitle.textContent = '推荐';
      dom.recoSub.textContent = '真实发布的视频与游戏';
    }

    dom.recommended.innerHTML = list.map((entry) => entry.type === 'game' ? gameCard(entry.item) : videoCard(entry.item)).join('');
    dom.recommended.querySelectorAll('.feed-card').forEach((card) => {
      card.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        card.click();
      });
    });
    refreshIcons();
  }

  function renderHotVideos() {
    if (!dom.hotVideos) return;
    const top = state.videos.slice()
      .sort((a, b) => (Number(b.plays) || 0) - (Number(a.plays) || 0))
      .slice(0, 10);
    dom.hotVideos.innerHTML = '';
    if (!top.length) {
      dom.hotVideos.innerHTML = '<div class="empty-box">暂无视频</div>';
      return;
    }
    dom.hotVideos.innerHTML = top.map((video, index) => `
      <button type="button" class="ranking-item" data-open-video="${esc(video.id)}">
        <span class="ranking-num">${index + 1}</span>
        ${coverMarkup(video.cover_url, CAT_ICON[video.category] || 'clapperboard').replace('feed-cover', 'ranking-cover')}
        <span class="ranking-body"><strong class="ranking-title">${esc(video.title || '未命名视频')}</strong><span class="nota">${esc(video.category || '其他')} · ${esc(authorName(video.user_id))} · ${Number(video.plays) || 0} 播放</span></span>
        <span class="ranking-duration">${esc(video.category || '')}</span>
      </button>`).join('');
    refreshIcons();
  }

  function formatHeat(value) {
    const num = Number(value) || 0;
    if (num >= 10000) return `${(num / 10000).toFixed(1)}万`;
    return num.toLocaleString('zh-CN');
  }

  function renderGames() {
    if (!dom.hotGames) return;
    const top = state.games.slice().sort((a, b) => (Number(b.heat) || 0) - (Number(a.heat) || 0)).slice(0, 10);
    if (dom.gamesNota) dom.gamesNota.textContent = '按热度 · 真实内容';
    dom.hotGames.innerHTML = '';
    if (!top.length) {
      dom.hotGames.innerHTML = '<div class="empty-box">暂无数据</div>';
      return;
    }
    dom.hotGames.innerHTML = top.map((game, index) => `
      <button type="button" class="ranking-item" data-open-game="${esc(game.id)}">
        <span class="ranking-num">${index + 1}</span>
        ${coverMarkup(game.cover_url, 'gamepad-2').replace('feed-cover', 'ranking-cover')}
        <span class="ranking-body"><strong class="ranking-title">${esc(game.name || '未命名游戏')}</strong><span class="nota">${esc(game.category || '其他')} · ${esc(authorName(game.user_id))} · ${Number(game.rating_avg || 0).toFixed(1)} 分</span></span>
        <span class="ranking-heat">${formatHeat(game.heat)} 热度</span>
      </button>`).join('');
    refreshIcons();
  }

  function renderArticles() {
    if (!dom.articles) return;
    const list = ARTICLES.filter((a) => matches(`${a.title} ${a.summary} ${a.category} ${a.body.join(' ')}`));
    dom.articles.innerHTML = '';
    dom.articlesEmpty.hidden = list.length > 0;

    const frag = document.createDocumentFragment();
    list.forEach((article) => {
      const card = el('article', 'article-card tarjeta');
      const head = el('div', 'article-head');
      const icon = el('div', `article-icon ${article.tone}`);
      icon.innerHTML = `<i data-lucide="${article.icon}"></i>`;
      head.appendChild(icon);

      const copy = el('div', 'article-copy');
      copy.appendChild(el('span', 'chip-meta', article.category));
      copy.appendChild(el('h3', 'article-title', article.title));
      copy.appendChild(el('p', 'nota', article.summary));
      head.appendChild(copy);

      const toggle = el('button', 'article-toggle', '展开');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      head.appendChild(toggle);

      const body = el('div', 'article-body');
      body.hidden = true;
      article.body.forEach((paragraph) => body.appendChild(el('p', null, paragraph)));
      body.appendChild(el('div', 'article-footer', '益事学习分区 · 内容仅供日常参考，紧急情况请及时拨打 120 / 110。'));

      toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        toggle.textContent = expanded ? '展开' : '收起';
        body.hidden = expanded;
      });

      card.appendChild(head);
      card.appendChild(body);
      frag.appendChild(card);
    });
    dom.articles.appendChild(frag);
    refreshIcons();
  }

  async function refreshAuth() {
    const api = window.yishiApi;
    if (!api || !api.client) {
      updateUserCards();
      return;
    }
    try {
      const { data } = await api.client.auth.getSession();
      state.authUser = data && data.session ? data.session.user : null;
      if (state.authUser && typeof api.fetchProfile === 'function') {
        try { state.authProfile = await api.fetchProfile(state.authUser); } catch (_) { state.authProfile = null; }
      } else {
        state.authProfile = null;
      }
    } catch (_) {
      state.authUser = null;
      state.authProfile = null;
    }
    updateUserCards();
  }

  function isAdmin() {
    return Boolean(state.authProfile && state.authProfile.is_admin);
  }

  function updateUserCards() {
    if (dom.myGamesCard) {
      dom.myGamesCard.hidden = !state.authUser;
      if (state.authUser) loadMyGames();
    }
    if (dom.adminGamesCard) {
      dom.adminGamesCard.hidden = !isAdmin();
      if (isAdmin()) loadAdminGames();
    }
  }

  async function loadMyGames() {
    if (!dom.myGamesEl) return;
    if (!state.authUser) {
      dom.myGamesCard.hidden = true;
      return;
    }
    dom.myGamesCard.hidden = false;
    dom.myGamesEl.innerHTML = '<p class="nota">正在加载我的游戏…</p>';
    const api = window.yishiApi;
    if (!api || !api.client) {
      dom.myGamesEl.innerHTML = '<div class="empty-box">Supabase 未连接，暂时无法读取你的游戏投稿。</div>';
      return;
    }
    try {
      const { data, error } = await api.client
        .from('games')
        .select('*')
        .eq('user_id', state.authUser.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      if (!data || !data.length) {
        dom.myGamesEl.innerHTML = '<div class="empty-box">还没有发布过游戏。点击上方「发布游戏」提交第一个吧。</div>';
        return;
      }
      dom.myGamesEl.innerHTML = data.map((game) => {
        const st = STATE_LABELS[game.status] ? game.status : 'pending';
        const link = /^https?:\/\//i.test(String(game.game_url || ''))
          ? `<a class="boton-次" href="${esc(safeUrl(game.game_url))}" target="_blank" rel="noopener noreferrer">打开游戏链接</a>` : '';
        return `<div class="submission-row"><div class="submission-head"><span class="submission-name">${esc(game.name || '未命名游戏')}</span><span class="chip-meta estado-${st}">${esc(STATE_LABELS[st] || st)}</span></div>
          <p class="nota">${esc(game.category || '其他')} · ${esc(game.intro || '暂无简介')}</p>
          <p class="nota">提交于 ${esc(formatDate(game.created_at))}</p>
          <div class="submission-actions">${link}<button type="button" class="boton-次" data-open-game="${esc(game.id)}">查看详情</button></div></div>`;
      }).join('');
      refreshIcons();
    } catch (err) {
      dom.myGamesEl.innerHTML = '<div class="empty-box">读取我的游戏失败：' + esc(humanize(err)) + '</div>';
    }
  }

  async function loadAdminGames() {
    if (!dom.adminGamesEl || !dom.adminGamesCard) return;
    if (!isAdmin()) {
      dom.adminGamesCard.hidden = true;
      return;
    }
    dom.adminGamesCard.hidden = false;
    dom.adminGamesEl.innerHTML = '<p class="nota">正在加载待审核游戏…</p>';
    const api = window.yishiApi;
    if (!api || !api.client) {
      dom.adminGamesEl.innerHTML = '<div class="empty-box">Supabase 未连接，暂时无法读取待审核游戏。</div>';
      return;
    }
    try {
      const { data, error } = await api.client
        .from('games')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20);
      if (error) throw error;
      if (!data || !data.length) {
        dom.adminGamesEl.innerHTML = '<div class="empty-box">暂无待审核游戏。</div>';
        return;
      }
      dom.adminGamesEl.innerHTML = '';
      data.forEach((game) => dom.adminGamesEl.appendChild(renderAdminGameRow(game)));
      refreshIcons();
    } catch (err) {
      dom.adminGamesEl.innerHTML = '<div class="empty-box">读取待审核游戏失败：' + esc(humanize(err)) + '</div>';
    }
  }

  function renderAdminGameRow(game) {
    const row = el('div', 'submission-row');
    const head = el('div', 'submission-head');
    head.appendChild(el('span', 'submission-name', game.name || '未命名游戏'));
    head.appendChild(el('span', 'chip-meta estado-pending', '待审核'));
    row.appendChild(head);
    row.appendChild(el('p', 'nota', `${game.category || '其他'} · ${game.intro || '暂无简介'}`));
    row.appendChild(el('p', 'nota', `提交于 ${formatDate(game.created_at)}`));

    const actions = el('div', 'submission-actions');
    if (/^https?:\/\//i.test(String(game.game_url || ''))) {
      const link = el('a', 'boton-次', '查看链接');
      link.href = game.game_url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.appendChild(link);
    }
    const approve = el('button', 'boton-次');
    approve.type = 'button';
    approve.innerHTML = '<i data-lucide="check"></i> 通过';
    approve.addEventListener('click', () => setGameStatus(game, 'approved', approve));
    const reject = el('button', 'boton-危险');
    reject.type = 'button';
    reject.innerHTML = '<i data-lucide="ban"></i> 驳回';
    reject.addEventListener('click', () => setGameStatus(game, 'rejected', reject));
    actions.appendChild(approve);
    actions.appendChild(reject);
    row.appendChild(actions);
    return row;
  }

  async function setGameStatus(game, status, button) {
    const api = window.yishiApi;
    if (!api || !api.client || !isAdmin()) return;
    if (button) button.disabled = true;
    showBox(dom.gameSectionFeedback, '', '');
    try {
      const { error } = await api.client.from('games').update({ status }).eq('id', game.id);
      if (error) throw error;
      showBox(dom.gameSectionFeedback, status === 'approved' ? `已通过「${game.name}」，它会出现在游戏排行里。` : `已驳回「${game.name}」。`, 'ok');
      await Promise.all([loadAdminGames(), loadHomeData()]);
    } catch (err) {
      showBox(dom.gameSectionFeedback, `更新游戏状态失败：${humanize(err)}`, 'error');
    } finally {
      if (button) button.disabled = false;
    }
  }

  function humanize(err) {
    const api = window.yishiApi;
    if (api && typeof api.humanizeError === 'function') return api.humanizeError(err);
    return String(err && err.message ? err.message : err);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('zh-CN'); } catch (_) { return String(iso).slice(0, 10); }
  }

  function openGameModal() {
    if (!dom.gameModal) return;
    if (!state.authUser) {
      showGlobal('发布游戏需要先登录，请先在「我的」完成登录。');
      goTab('profile');
      return;
    }
    showBox(dom.gameFeedback, '', '');
    dom.gameForm.reset();
    dom.gameModal.hidden = false;
    refreshIcons();
  }

  async function submitGame(e) {
    e.preventDefault();
    if (!state.authUser) {
      showBox(dom.gameFeedback, '发布游戏需要先登录，请先在「我的」完成登录。', 'error');
      return;
    }
    const api = window.yishiApi;
    if (!api || !api.client) {
      showBox(dom.gameFeedback, 'Supabase 未连接，暂时无法提交游戏。请检查网络后刷新页面。', 'error');
      return;
    }

    const name = dom.gameName.value.trim();
    const category = dom.gameCategory.value;
    const intro = dom.gameIntro.value.trim();
    const coverUrl = dom.gameCover ? dom.gameCover.value.trim() : '';
    const gameUrl = dom.gameUrl.value.trim();

    if (!name) {
      showBox(dom.gameFeedback, '请填写游戏名称。', 'error');
      return;
    }
    if (!/^https?:\/\/\S+/i.test(gameUrl)) {
      showBox(dom.gameFeedback, '请填写以 http:// 或 https:// 开头的游戏链接。', 'error');
      return;
    }
    if (coverUrl && !/^https?:\/\/\S+/i.test(coverUrl)) {
      showBox(dom.gameFeedback, '封面地址需要以 http:// 或 https:// 开头。', 'error');
      return;
    }

    dom.gameSubmit.disabled = true;
    dom.gameSubmit.textContent = '正在提交…';
    showBox(dom.gameFeedback, '', '');

    try {
      if (!isAdmin()) {
        const period = 14 * 24 * 60 * 60 * 1000;
        const origin = Date.UTC(1970, 0, 5);
        const since = new Date(origin + Math.floor((Date.now() - origin) / period) * period).toISOString();
        const { count, error: cntErr } = await api.client
          .from('games')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', state.authUser.id)
          .gte('created_at', since);
        if (cntErr) throw cntErr;
        if ((count || 0) >= 1) {
          showBox(dom.gameFeedback, '游戏发布次数已达上限，请下个周期再试', 'error');
          dom.gameSubmit.disabled = false;
          dom.gameSubmit.textContent = '提交并等待审核';
          return;
        }
      }

      const payload = {
        user_id: state.authUser.id,
        name,
        category,
        intro,
        cover_url: coverUrl || null,
        game_url: gameUrl,
        status: 'pending'
      };
      let { error } = await api.client.from('games').insert(payload);
      if (error && /cover_url|column .* does not exist|42703/i.test(error.message || '')) {
        const fallback = { ...payload };
        delete fallback.cover_url;
        ({ error } = await api.client.from('games').insert(fallback));
      }
      if (error) throw error;

      closeAnyModal('game-upload-modal');
      dom.gameForm.reset();
      showGlobal('游戏已提交审核。管理员通过后会出现在游戏排行里。', 'ok');
      showBox(dom.gameSectionFeedback, '已提交「' + name + '」，当前状态：待审核。', 'ok');
      await Promise.all([loadMyGames(), isAdmin() ? loadAdminGames() : Promise.resolve()]);
    } catch (err) {
      const raw = String(err && err.message ? err.message : err);
      if (/游戏发布次数已达上限/.test(raw)) {
        showBox(dom.gameFeedback, '游戏发布次数已达上限，请下个周期再试', 'error');
      } else if (/relation .* does not exist|schema cache/i.test(raw)) {
        showBox(dom.gameFeedback, '游戏表还没创建，请在 Supabase SQL Editor 运行 supabase/m6.sql。', 'error');
      } else if (/permission denied|row-level security|policy/i.test(raw)) {
        showBox(dom.gameFeedback, '游戏表缺少写入权限，请运行 supabase/m6.sql 里的 games 授权 SQL。', 'error');
      } else {
        showBox(dom.gameFeedback, humanize(err), 'error');
      }
    } finally {
      dom.gameSubmit.disabled = false;
      dom.gameSubmit.textContent = '提交并等待审核';
    }
  }
})();
