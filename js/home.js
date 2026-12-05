(() => {
  'use strict';

  const MOCK_VIDEOS = [
    { id: 'v01', title: '周末在家做一锅番茄牛腩，汤汁拌饭太香了', category: '美食', author: '小满的厨房', plays: '12.8万', playsValue: 128000, duration: '06:42', emoji: '🍅', tone: 'tone-1', ratio: 'ratio-4-3', desc: '牛腩先煎后炖，番茄分两次下锅，汤汁浓郁又不腻。' },
    { id: 'v02', title: '云南洱海边的清晨，风把云吹成了海', category: '旅游', author: '阿岚在路上', plays: '8.6万', playsValue: 86000, duration: '04:18', emoji: '🌄', tone: 'tone-2', ratio: 'ratio-16-9', desc: '沿着洱海骑一段慢行线，记录日出前后的光影变化。' },
    { id: 'v03', title: '三分钟看懂经典电影里的构图小心机', category: '影视', author: '拉片室', plays: '15.2万', playsValue: 152000, duration: '03:56', emoji: '🎬', tone: 'tone-3', ratio: 'ratio-3-4', desc: '对称、留白、前景遮挡，好画面为什么一眼就能抓住人。' },
    { id: 'v04', title: '用旧手机做一台复古音乐播放器', category: '音乐', author: '耳朵实验室', plays: '6.4万', playsValue: 64000, duration: '05:12', emoji: '🎧', tone: 'tone-4', ratio: 'ratio-1-1', desc: '闲置手机别吃灰，装个本地播放器，再配一副旧耳机。' },
    { id: 'v05', title: '手机相册太乱？试试这套自动整理方法', category: '科技', author: '效率小站', plays: '9.1万', playsValue: 91000, duration: '07:30', emoji: '💻', tone: 'tone-5', ratio: 'ratio-16-9', desc: '按人物、地点和截图自动归类，找照片不用再翻半天。' },
    { id: 'v06', title: '猫咪第一次看到雪，反应也太可爱了', category: '搞笑', author: '团子观察日记', plays: '23.5万', playsValue: 235000, duration: '01:12', emoji: '🐱', tone: 'tone-6', ratio: 'ratio-4-3', desc: '从警惕到试探，再到一头扎进雪堆，全程高能。' },
    { id: 'v07', title: '小阳台也能种菜：新手从这三盆开始', category: '生活', author: '阳台农夫', plays: '4.7万', playsValue: 47000, duration: '08:05', emoji: '🌿', tone: 'tone-2', ratio: 'ratio-3-4', desc: '光照、浇水和土的选择，新手最容易忽略的几个细节。' },
    { id: 'v08', title: '十分钟早餐：一周不重样的快手三明治', category: '美食', author: '早安食堂', plays: '7.3万', playsValue: 73000, duration: '03:21', emoji: '🥪', tone: 'tone-3', ratio: 'ratio-1-1', desc: '提前备好食材，早上十分钟就能带走一份热乎早餐。' },
    { id: 'v09', title: '城市骑行路线：沿着河岸骑到日落', category: '旅游', author: '慢骑地图', plays: '5.9万', playsValue: 59000, duration: '06:08', emoji: '🚲', tone: 'tone-4', ratio: 'ratio-16-9', desc: '避开主干道，串联三个公园和一处旧码头，风景很松弛。' },
    { id: 'v10', title: '老电影里的夏天，为什么总让人怀念', category: '影视', author: '胶片时光', plays: '11.6万', playsValue: 116000, duration: '02:45', emoji: '🎞️', tone: 'tone-5', ratio: 'ratio-3-4', desc: '从蝉鸣、风扇到午后的长镜头，夏天在电影里有了形状。' },
    { id: 'v11', title: '零基础尤克里里：第一首弹唱只要四个和弦', category: '音乐', author: '周末琴房', plays: '3.8万', playsValue: 38000, duration: '09:14', emoji: '🎹', tone: 'tone-6', ratio: 'ratio-4-3', desc: '不用背复杂乐理，先学会四个和弦，就能弹很多歌。' },
    { id: 'v12', title: 'AI 修图实测：老照片修复能到什么程度', category: '科技', author: '像素研究所', plays: '18.9万', playsValue: 189000, duration: '05:40', emoji: '📷', tone: 'tone-1', ratio: 'ratio-16-9', desc: '用同一张老照片测试几款工具，看看细节和自然度。' },
    { id: 'v13', title: '爸爸带娃翻车现场，妈妈看完笑出声', category: '搞笑', author: '一家三口', plays: '26.1万', playsValue: 261000, duration: '02:08', emoji: '😂', tone: 'tone-2', ratio: 'ratio-3-4', desc: '十分钟的父女独处，最后以一身面粉收场。' },
    { id: 'v14', title: '一周收纳计划：从玄关到衣柜的减法', category: '生活', author: '住得舒服', plays: '6.8万', playsValue: 68000, duration: '07:22', emoji: '🧺', tone: 'tone-3', ratio: 'ratio-4-3', desc: '每天只整理一个角落，周末家里就清爽了很多。' },
    { id: 'v15', title: '冰镇柠檬茶：比例对了，比店里还好喝', category: '美食', author: '一杯夏天', plays: '9.9万', playsValue: 99000, duration: '02:36', emoji: '🧋', tone: 'tone-4', ratio: 'ratio-1-1', desc: '茶底、柠檬和糖浆的比例一次讲清，冰块要最后加。' },
    { id: 'v16', title: '海边日落延时：等了两个小时的一分钟', category: '旅游', author: '追光者', plays: '14.3万', playsValue: 143000, duration: '01:58', emoji: '🌅', tone: 'tone-5', ratio: 'ratio-16-9', desc: '从金色到蓝调，完整记录海边日落的一分钟。' }
  ];

  const ARTICLES = [
    {
      id: 'a01', category: '防诈', emoji: '🛡️', tone: 'tone-1',
      title: '接到“公检法”电话，先做这三件事',
      summary: '凡是让你转账到“安全账户”的，基本都是骗局。先挂断，再核实，最后报警。',
      body: [
        '真正的公检法不会通过电话、社交软件办案，也不会让你把钱转到所谓“安全账户”。听到“涉嫌洗钱”“通缉令”“资金审查”这些词，先保持冷静。',
        '第一步，直接挂断电话。第二步，用自己知道的官方号码回拨相关单位核实，不要拨打对方提供的号码。第三步，如果已经透露了银行卡或验证码，立刻联系银行冻结并拨打 110。',
        '家里有老人的，可以把这段提醒打印出来贴在电话旁。遇到拿不准的情况，先和子女或邻居商量，不要一个人按对方指示操作。'
      ]
    },
    {
      id: 'a02', category: '急救', emoji: '🫁', tone: 'tone-2',
      title: '异物卡喉：海姆立克法怎么用',
      summary: '看到有人突然说不出话、双手抓喉，先判断是否完全梗阻，再决定是否施救。',
      body: [
        '如果对方还能咳嗽、能发声，说明气道没有完全堵住，应鼓励他用力咳嗽，不要盲目拍背或用手抠。',
        '如果对方不能说话、不能咳嗽、面色发紫，应立刻让他身体前倾，用掌根在两肩胛骨之间连续拍击 5 次；若无效，从背后环抱其腹部，快速向内向上冲击 5 次，反复交替，直到异物排出或急救人员到达。',
        '对孕妇或明显肥胖者，腹部冲击位置应改到胸部中央。对 1 岁以下婴儿，应采用拍背和胸部按压的组合，不要直接做成人腹部冲击。施救同时务必让人拨打 120。'
      ]
    },
    {
      id: 'a03', category: '食品安全', emoji: '🧊', tone: 'tone-3',
      title: '冰箱不是保险箱：这几种食物别久放',
      summary: '冷藏只能减缓细菌繁殖，不能无限期保鲜。熟食、切开的水果和剩菜要特别注意。',
      body: [
        '熟食和剩菜放进冰箱前应先分装、尽快降温，冷藏建议不超过 24 小时，再次食用前要彻底加热。切开的水果要用保鲜膜包好，尽量当天吃完。',
        '生肉、海鲜和熟食要分层存放，生食放在下层，避免汁液滴到熟食上。冰箱不要塞得太满，冷气需要流通才能保持温度稳定。',
        '如果食物出现酸味、黏液、颜色异常或包装鼓胀，不要尝一口再判断，直接丢弃。冰箱冷藏室建议保持在 4℃ 以下，冷冻室保持在 -18℃ 以下。'
      ]
    },
    {
      id: 'a04', category: '居家安全', emoji: '🛁', tone: 'tone-4',
      title: '家里有老人，浴室防滑这样做',
      summary: '浴室是老人跌倒的高发区域。防滑垫、扶手和照明，比事后补救更重要。',
      body: [
        '淋浴区和浴缸旁应铺设带吸盘的防滑垫，地面保持干燥。马桶旁和淋浴区安装牢固的扶手，位置要让老人坐下、起身时都能借力。',
        '洗澡水温不要过高，时间不宜过长。老人洗澡时最好家里有人，门不要反锁，可以在门外留一把备用钥匙。',
        '夜间去卫生间要有感应小夜灯，走道不要堆放杂物。拖鞋选择包脚、防滑的款式，避免穿普通一次性拖鞋进浴室。'
      ]
    },
    {
      id: 'a05', category: '出行安全', emoji: '🚲', tone: 'tone-5',
      title: '夜间骑车，前后灯比反光条更重要',
      summary: '被看见，才是夜间骑行安全的第一步。灯光、头盔和路线选择缺一不可。',
      body: [
        '夜间骑车应打开前白灯和后红灯，让机动车和行人更早发现你。反光条和浅色衣物能起到辅助作用，但不能替代主动照明。',
        '尽量选择有路灯、车流较慢的路线，避开大车右转密集的路口。经过路边停车带时放慢速度，防止突然开门。',
        '头盔要系紧下巴带，刹车和轮胎出发前检查一遍。雨天路滑，适当降低速度，不要为了赶时间闯红灯或逆行。'
      ]
    },
    {
      id: 'a06', category: '网络隐私', emoji: '🔐', tone: 'tone-6',
      title: '晒照片前，先关掉这几个定位信息',
      summary: '照片原图可能带着拍摄地点和时间。分享到公开平台前，最好先处理一下。',
      body: [
        '手机相机默认可能保存位置信息。把照片发到公开平台时，尽量选择“不带位置信息”的分享方式，或者先截图再发布。',
        '家门口、车牌、快递单、孩子的学校和常去的兴趣班，都尽量不要同时出现在一张公开照片里。组合信息比单张照片更容易暴露行踪。',
        '社交账号的隐私设置要定期检查，陌生人可见范围尽量缩小。收到不明链接不要点，验证码和身份证照片不要随意发给他人。'
      ]
    }
  ];

  const MOCK_GAMES = [
    { id: 'g01', name: '反诈大冒险', category: '益智', heat: 9820, emoji: '🛡️', desc: '识别常见骗局，守住自己的钱袋子' },
    { id: 'g02', name: '汉字消消乐', category: '休闲', heat: 8640, emoji: '🀄', desc: '在方块里找汉字，轻松又解压' },
    { id: 'g03', name: '太空小矿工', category: '动作', heat: 7420, emoji: '🚀', desc: '躲避陨石，收集资源升级飞船' },
    { id: 'g04', name: '小镇面包房', category: '模拟', heat: 6930, emoji: '🥐', desc: '经营一家温暖的小镇面包店' },
    { id: 'g05', name: '安全知识小课堂', category: '教育', heat: 6180, emoji: '🧠', desc: '用情景题学习居家与出行安全' },
    { id: 'g06', name: '森林拼图', category: '益智', heat: 5520, emoji: '🧩', desc: '把散落的森林风景拼回完整画面' },
    { id: 'g07', name: '地铁跑酷练习', category: '动作', heat: 4870, emoji: '🏃', desc: '在无尽轨道上练习反应和节奏' },
    { id: 'g08', name: '猫咪咖啡馆', category: '模拟', heat: 4210, emoji: '🐈', desc: '布置咖啡馆，招待不同的猫咪客人' },
    { id: 'g09', name: '成语接龙', category: '教育', heat: 3660, emoji: '📚', desc: '和朋友轮流接成语，边玩边积累' },
    { id: 'g10', name: '节奏方块', category: '休闲', heat: 3120, emoji: '🎵', desc: '跟着节拍点击方块，挑战手速' }
  ];

  const CATEGORY_EMOJI = {
    生活: '🏡', 美食: '🍜', 旅游: '🌄', 影视: '🎬', 音乐: '🎧',
    科技: '💻', 搞笑: '😂', 学习: '📚', 益智: '🧩', 休闲: '🎮',
    动作: '🚀', 模拟: '🏙️', 教育: '🧠', 其他: '🎮'
  };

  const TONES = ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5', 'tone-6'];
  const STATE_LABELS = { pending: '待审核', approved: '已通过', rejected: '已驳回' };

  const state = {
    channel: 'all',
    query: '',
    authUser: null,
    authProfile: null,
    realGames: []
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
      demoModal: document.getElementById('demo-video-modal'),
      demoTitle: document.getElementById('demo-video-title'),
      demoPortada: document.getElementById('demo-portada'),
      demoDesc: document.getElementById('demo-video-desc'),
      gameModal: document.getElementById('game-upload-modal'),
      gameForm: document.getElementById('game-upload-form'),
      gameName: document.getElementById('game-name'),
      gameCategory: document.getElementById('game-category'),
      gameIntro: document.getElementById('game-intro'),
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
    loadGameRanking();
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
    if (uploadBtn) {
      uploadBtn.addEventListener('click', () => {
        closePublishSheet();
        if (!window.yishiApi || !window.yishiApi.client) {
          showGlobal('Supabase 未连接，暂时无法发布视频。请检查网络后刷新页面。');
        } else if (!state.authUser) {
          showGlobal('发布视频需要先登录，请先在「我的」完成登录。');
        }
      });
    }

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

  function goTab(tab) {
    if (window.yishiApp && typeof window.yishiApp.switchTab === 'function') {
      window.yishiApp.switchTab(tab);
    }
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

  function openDemo(video) {
    if (!dom.demoModal) return;
    dom.demoTitle.textContent = video.title;
    dom.demoPortada.className = `demo-portada ${video.tone || TONES[0]}`;
    dom.demoPortada.textContent = video.emoji || CATEGORY_EMOJI[video.category] || '🎬';
    dom.demoDesc.textContent = `${video.category} · @${video.author} · ${video.plays}播放 · ${video.duration}\n${video.desc || ''}`;
    dom.demoModal.hidden = false;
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

  function filteredVideos() {
    return MOCK_VIDEOS.filter((v) => {
      if (state.channel !== 'all' && v.category !== state.channel) return false;
      return matches(`${v.title} ${v.category} ${v.author} ${v.desc}`);
    });
  }

  function renderAll() {
    renderRecommended();
    renderHotVideos();
    renderGames();
    renderArticles();
  }

  function renderRecommended() {
    const list = filteredVideos();
    dom.recommended.innerHTML = '';
    dom.recoEmpty.hidden = list.length > 0;

    if (state.query) {
      dom.recoTitle.textContent = '搜索结果';
      dom.recoSub.textContent = `“${state.query}” · ${list.length} 条视频`;
    } else if (state.channel !== 'all') {
      dom.recoTitle.textContent = state.channel;
      dom.recoSub.textContent = `共 ${list.length} 条示例视频`;
    } else {
      dom.recoTitle.textContent = '推荐';
      dom.recoSub.textContent = '为你挑选的示例视频';
    }

    const frag = document.createDocumentFragment();
    list.forEach((video) => {
      const card = el('article', 'video-card-mock tarjeta');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `查看示例视频：${video.title}`);

      const cover = el('div', `video-cover ${video.tone} ${video.ratio}`);
      cover.appendChild(el('span', 'video-cover-emoji', video.emoji || '🎬'));
      cover.appendChild(el('span', 'video-duration', video.duration));
      cover.appendChild(el('span', 'video-play', '▶'));

      const body = el('div', 'video-card-body');
      body.appendChild(el('h3', 'video-card-title', video.title));

      const meta = el('div', 'video-card-meta');
      meta.appendChild(el('span', null, `@${video.author}`));
      meta.appendChild(el('span', null, `${video.plays}播放`));
      body.appendChild(meta);

      card.appendChild(cover);
      card.appendChild(body);
      card.addEventListener('click', () => openDemo(video));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDemo(video);
        }
      });
      frag.appendChild(card);
    });
    dom.recommended.appendChild(frag);
  }

  function renderHotVideos() {
    if (!dom.hotVideos) return;
    const top = MOCK_VIDEOS.slice()
      .sort((a, b) => b.playsValue - a.playsValue)
      .slice(0, 10)
      .filter((v) => matches(`${v.title} ${v.category} ${v.author}`));

    dom.hotVideos.innerHTML = '';
    if (!top.length) {
      dom.hotVideos.appendChild(el('div', 'empty-box', '没有匹配的热门视频。'));
      return;
    }

    const frag = document.createDocumentFragment();
    top.forEach((video, index) => {
      const row = el('button', 'ranking-item');
      row.type = 'button';
      row.appendChild(el('span', 'ranking-num', String(index + 1)));
      row.appendChild(el('span', `ranking-cover ${video.tone}`, video.emoji || '🎬'));

      const body = el('span', 'ranking-body');
      body.appendChild(el('strong', 'ranking-title', video.title));
      body.appendChild(el('span', 'nota', `${video.category} · @${video.author} · ${video.plays}播放`));
      row.appendChild(body);
      row.appendChild(el('span', 'ranking-duration', video.duration));
      row.addEventListener('click', () => openDemo(video));
      frag.appendChild(row);
    });
    dom.hotVideos.appendChild(frag);
  }

  function gameEmoji(game) {
    return game.emoji || CATEGORY_EMOJI[game.category] || '🎮';
  }

  function formatHeat(value) {
    const num = Number(value) || 0;
    if (num >= 10000) return `${(num / 10000).toFixed(1)}万`;
    return num.toLocaleString('zh-CN');
  }

  function renderGames() {
    if (!dom.hotGames) return;
    const source = state.realGames.length ? state.realGames : MOCK_GAMES;
    const usingMock = !state.realGames.length;
    const list = source.filter((g) => matches(`${g.name} ${g.category} ${g.desc || g.intro || ''}`));

    if (dom.gamesNota) {
      dom.gamesNota.textContent = usingMock ? '按热度 · 示例数据' : '按热度 · 社区投稿';
    }

    dom.hotGames.innerHTML = '';
    if (!list.length) {
      dom.hotGames.appendChild(el('div', 'empty-box', '没有匹配的游戏。'));
      return;
    }

    const frag = document.createDocumentFragment();
    list.slice(0, 10).forEach((game, index) => {
      const hasUrl = /^https?:\/\//i.test(String(game.game_url || ''));
      const row = hasUrl ? el('a', 'ranking-item') : el('div', 'ranking-item');
      if (hasUrl) {
        row.href = game.game_url;
        row.target = '_blank';
        row.rel = 'noopener noreferrer';
      }

      row.appendChild(el('span', 'ranking-num', String(index + 1)));
      row.appendChild(el('span', `ranking-cover ${game.tone || TONES[index % TONES.length]}`, gameEmoji(game)));

      const body = el('span', 'ranking-body');
      body.appendChild(el('strong', 'ranking-title', game.name || '未命名游戏'));
      body.appendChild(el('span', 'nota', `${game.category || '其他'} · ${game.desc || game.intro || (usingMock ? '示例游戏' : '社区投稿')}`));
      row.appendChild(body);
      row.appendChild(el('span', 'ranking-heat', `🔥 ${formatHeat(game.heat)}`));
      frag.appendChild(row);
    });
    dom.hotGames.appendChild(frag);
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
      head.appendChild(el('div', `article-icon ${article.tone}`, article.emoji));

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
        try {
          state.authProfile = await api.fetchProfile(state.authUser);
        } catch (_) {
          state.authProfile = null;
        }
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
    dom.myGamesEl.innerHTML = '';

    const api = window.yishiApi;
    if (!api || !api.client) {
      dom.myGamesEl.appendChild(el('div', 'empty-box', 'Supabase 未连接，暂时无法读取你的游戏投稿。'));
      return;
    }

    dom.myGamesEl.appendChild(el('p', 'nota', '正在加载我的游戏…'));
    try {
      const { data, error } = await api.client
        .from('games')
        .select('id, name, category, intro, game_url, status, created_at')
        .eq('user_id', state.authUser.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;

      dom.myGamesEl.innerHTML = '';
      if (!data || !data.length) {
        dom.myGamesEl.appendChild(el('div', 'empty-box', '还没有发布过游戏。点击上方「发布游戏」提交第一个吧。'));
        return;
      }

      const frag = document.createDocumentFragment();
      data.forEach((game) => {
        const row = el('div', 'submission-row');
        const head = el('div', 'submission-head');
        head.appendChild(el('span', 'submission-name', game.name || '未命名游戏'));
        const st = STATE_LABELS[game.status] ? game.status : 'pending';
        head.appendChild(el('span', `chip-meta estado-${st}`, STATE_LABELS[st] || st));
        row.appendChild(head);
        row.appendChild(el('p', 'nota', `${game.category || '其他'} · ${game.intro || '暂无简介'}`));
        row.appendChild(el('p', 'nota', `提交于 ${formatDate(game.created_at)}`));

        if (/^https?:\/\//i.test(String(game.game_url || ''))) {
          const actions = el('div', 'submission-actions');
          const link = el('a', 'boton-次', '打开游戏链接');
          link.href = game.game_url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          actions.appendChild(link);
          row.appendChild(actions);
        }
        frag.appendChild(row);
      });
      dom.myGamesEl.appendChild(frag);
    } catch (err) {
      dom.myGamesEl.innerHTML = '';
      const raw = String(err && err.message ? err.message : err);
      if (/relation .* does not exist|schema cache/i.test(raw)) {
        dom.myGamesEl.appendChild(el('div', 'empty-box', '游戏表还没创建，请在 Supabase SQL Editor 运行 supabase/m6.sql。'));
      } else if (/permission denied|row-level security|policy/i.test(raw)) {
        dom.myGamesEl.appendChild(el('div', 'empty-box', '游戏表缺少读取权限，请运行 supabase/m6.sql 里的 games 授权 SQL。'));
      } else {
        dom.myGamesEl.appendChild(el('div', 'empty-box', `读取我的游戏失败：${humanize(err)}`));
      }
    }
  }

  async function loadAdminGames() {
    if (!dom.adminGamesEl || !dom.adminGamesCard) return;
    if (!isAdmin()) {
      dom.adminGamesCard.hidden = true;
      return;
    }
    dom.adminGamesCard.hidden = false;
    dom.adminGamesEl.innerHTML = '';

    const api = window.yishiApi;
    if (!api || !api.client) {
      dom.adminGamesEl.appendChild(el('div', 'empty-box', 'Supabase 未连接，暂时无法读取待审核游戏。'));
      return;
    }

    dom.adminGamesEl.appendChild(el('p', 'nota', '正在加载待审核游戏…'));
    try {
      const { data, error } = await api.client
        .from('games')
        .select('id, name, category, intro, game_url, status, created_at')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20);
      if (error) throw error;

      dom.adminGamesEl.innerHTML = '';
      if (!data || !data.length) {
        dom.adminGamesEl.appendChild(el('div', 'empty-box', '暂无待审核游戏。'));
        return;
      }

      const frag = document.createDocumentFragment();
      data.forEach((game) => frag.appendChild(renderAdminGameRow(game)));
      dom.adminGamesEl.appendChild(frag);
    } catch (err) {
      dom.adminGamesEl.innerHTML = '';
      const raw = String(err && err.message ? err.message : err);
      if (/relation .* does not exist|schema cache/i.test(raw)) {
        dom.adminGamesEl.appendChild(el('div', 'empty-box', '游戏表还没创建，请在 Supabase SQL Editor 运行 supabase/m6.sql。'));
      } else if (/permission denied|row-level security|policy/i.test(raw)) {
        dom.adminGamesEl.appendChild(el('div', 'empty-box', '待审核列表缺少管理员读取权限，请运行 supabase/m6.sql 里的 games 授权 SQL。'));
      } else {
        dom.adminGamesEl.appendChild(el('div', 'empty-box', `读取待审核游戏失败：${humanize(err)}`));
      }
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

    const approve = el('button', 'boton-次', '✅ 通过');
    approve.type = 'button';
    approve.addEventListener('click', () => setGameStatus(game, 'approved', approve));
    const reject = el('button', 'boton-危险', '⛔ 驳回');
    reject.type = 'button';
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
      const { error } = await api.client
        .from('games')
        .update({ status })
        .eq('id', game.id);
      if (error) throw error;
      showBox(
        dom.gameSectionFeedback,
        status === 'approved' ? `已通过「${game.name}」，它会出现在游戏排行里。` : `已驳回「${game.name}」。`,
        'ok'
      );
      await Promise.all([loadAdminGames(), loadGameRanking()]);
    } catch (err) {
      showBox(dom.gameSectionFeedback, `更新游戏状态失败：${humanize(err)}`, 'error');
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function loadGameRanking() {
    if (!dom.hotGames) return;
    const api = window.yishiApi;
    if (!api || !api.client) {
      renderGames();
      return;
    }
    try {
      const { data, error } = await api.client
        .from('games')
        .select('id, name, category, intro, game_url, heat, status, created_at')
        .eq('status', 'approved')
        .order('heat', { ascending: false })
        .limit(10);
      if (error) throw error;
      state.realGames = Array.isArray(data) ? data : [];
    } catch (err) {
      state.realGames = [];
      const raw = String(err && err.message ? err.message : err);
      if (!/relation .* does not exist|schema cache/i.test(raw)) {
        console.warn('游戏榜加载失败：', humanize(err));
      }
    }
    renderGames();
  }

  function humanize(err) {
    const api = window.yishiApi;
    if (api && typeof api.humanizeError === 'function') return api.humanizeError(err);
    return String(err && err.message ? err.message : err);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('zh-CN');
    } catch (_) {
      return String(iso).slice(0, 10);
    }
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
    const gameUrl = dom.gameUrl.value.trim();

    if (!name) {
      showBox(dom.gameFeedback, '请填写游戏名称。', 'error');
      return;
    }
    if (!/^https?:\/\/\S+/i.test(gameUrl)) {
      showBox(dom.gameFeedback, '请填写以 http:// 或 https:// 开头的游戏链接。', 'error');
      return;
    }

    dom.gameSubmit.disabled = true;
    dom.gameSubmit.textContent = '正在提交…';
    showBox(dom.gameFeedback, '', '');

    try {
      const { error } = await api.client
        .from('games')
        .insert({
          user_id: state.authUser.id,
          name,
          category,
          intro,
          game_url: gameUrl,
          status: 'pending'
        });
      if (error) throw error;

      closeAnyModal('game-upload-modal');
      dom.gameForm.reset();
      showGlobal('游戏已提交审核。管理员通过后会出现在游戏排行里。', 'ok');
      showBox(dom.gameSectionFeedback, '已提交「' + name + '」，当前状态：待审核。', 'ok');
      await Promise.all([loadMyGames(), isAdmin() ? loadAdminGames() : Promise.resolve()]);
    } catch (err) {
      const raw = String(err && err.message ? err.message : err);
      if (/relation .* does not exist|schema cache/i.test(raw)) {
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
