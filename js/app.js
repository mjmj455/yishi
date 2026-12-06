// 益事主交互逻辑：标签页切换、登录注册与个人资料管理
window.yishiRefreshIcons = function () {
  try {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  } catch (_) {}
};
window.yishiIcon = function (name, cls) {
  return `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ''}></i>`;
};

document.addEventListener('DOMContentLoaded', () => {
  const cfg = window.YISHI_CONFIG || {};
  const api = window.yishiApi;
  const TAB_KEY = (cfg.STORAGE_KEYS && cfg.STORAGE_KEYS.ACTIVE_TAB) || 'yishi_active_tab';

  const tabButtons = document.querySelectorAll('.barra-inferior [data-vista]');
  const panels = document.querySelectorAll('[data-vista-panel]');
  const jumpButtons = document.querySelectorAll('[data-ir-vista]');
  const brandHome = document.getElementById('brand-home');
  const headerUserPill = document.getElementById('header-user-pill');
  const headerDot = document.getElementById('header-dot');
  const headerUserText = document.getElementById('header-user-text');
  const headerAvatar = document.getElementById('header-avatar');
  const headerAvatarImg = document.getElementById('header-avatar-img');
  const globalBanner = document.getElementById('global-banner');

  const authView = document.getElementById('auth-view');
  const profileView = document.getElementById('profile-view');
  const authModeTabs = document.querySelectorAll('[data-auth-mode]');
  const authForm = document.getElementById('auth-form');
  const nicknameField = document.getElementById('nickname-field');
  const authNicknameInput = document.getElementById('auth-nickname');
  const authEmailInput = document.getElementById('auth-email');
  const authPasswordInput = document.getElementById('auth-password');
  const authSubmitBtn = document.getElementById('auth-submit-btn');
  const authFeedback = document.getElementById('auth-feedback');

  const profileAvatar = document.getElementById('profile-avatar');
  const profileAvatarImg = document.getElementById('profile-avatar-img');
  const profileCoverImg = document.getElementById('profile-cover-img');
  const profileBio = document.getElementById('profile-bio');
  const profileMetaChips = document.getElementById('profile-meta-chips');
  const profileVideoCount = document.getElementById('profile-video-count');
  const profileGameCount = document.getElementById('profile-game-count');
  const profileFriendCount = document.getElementById('profile-friend-count');
  const profileNickname = document.getElementById('profile-nickname');
  const profileRoleBadge = document.getElementById('profile-role-badge');
  const profileEmail = document.getElementById('profile-email');
  const nicknameForm = document.getElementById('nickname-form');
  const editNicknameInput = document.getElementById('edit-nickname');
  const saveNicknameBtn = document.getElementById('save-nickname-btn');
  const profileFeedback = document.getElementById('profile-feedback');

  const adminStatusDesc = document.getElementById('admin-status-desc');
  const adminSqlText = document.getElementById('admin-sql-text');
  const adminSqlActions = document.getElementById('admin-sql-actions');
  const copySqlBtn = document.getElementById('copy-sql-btn');
  const refreshProfileBtn = document.getElementById('refresh-profile-btn');
  const logoutBtn = document.getElementById('logout-btn');

  let currentMode = 'login';
  let currentUser = null;

  function setAvatarImage(img, fallback, profile, fallbackIcon) {
    const url = profile && profile.avatar_url ? String(profile.avatar_url) : '';
    if (img) {
      if (url) {
        img.src = url;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (fallback) {
      fallback.hidden = Boolean(url);
      if (!url) {
        fallback.innerHTML = fallbackIcon || '<i data-lucide="user-round"></i>';
      } else {
        fallback.textContent = '';
      }
    }
  }

  function setCoverImage(img, profile, fallback) {
    const url = profile && profile.cover_url ? String(profile.cover_url) : '';
    if (img) {
      if (url) {
        img.src = url;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (fallback) fallback.hidden = Boolean(url);
  }

  async function refreshMyStats(user) {
    if (!user || !api || !api.client) return;
    try {
      const [videos, games, friends] = await Promise.all([
        api.client.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        api.client.from('games').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        api.client.from('friendships').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester.eq.${user.id},addressee.eq.${user.id}`)
      ]);
      if (profileVideoCount) profileVideoCount.textContent = String(videos.count || 0);
      if (profileGameCount) profileGameCount.textContent = String(games.count || 0);
      if (profileFriendCount) profileFriendCount.textContent = String(friends.count || 0);
    } catch (_) {}
  }

  let currentProfile = null;
  let pendingNickname = '';

  function switchTab(vista) {
    const aliases = { study: 'home' };
    const requested = aliases[vista] || vista;
    const valid = Array.from(panels).some((p) => p.dataset.vistaPanel === requested);
    const target = valid ? requested : 'home';

    tabButtons.forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.vista === target));
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.vistaPanel !== target;
    });
    document.body.dataset.vista = target;

    try {
      localStorage.setItem(TAB_KEY, target);
    } catch (_) {}

    try {
      if (window.history && history.replaceState && `#${target}` !== window.location.hash) {
        history.replaceState(null, '', `#${target}`);
      }
    } catch (_) {}
  }

  function showFeedback(el, text, type) {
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

  function setAuthMode(mode) {
    currentMode = mode === 'register' ? 'register' : 'login';
    authModeTabs.forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.authMode === currentMode));
    });
    nicknameField.hidden = currentMode !== 'register';
    authPasswordInput.autocomplete = currentMode === 'register' ? 'new-password' : 'current-password';
    authSubmitBtn.textContent = currentMode === 'register' ? '注册并登录' : '登录';
    showFeedback(authFeedback, '', '');
  }

  function renderUserState(user, profile) {
    currentUser = user || null;
    currentProfile = profile || null;
    window.dispatchEvent(new CustomEvent('yishi:auth-changed', {
      detail: { user: currentUser, profile: currentProfile }
    }));

    if (!currentUser) {
      headerDot.classList.remove('en-linea');
      headerUserText.textContent = '未登录';
      setAvatarImage(headerAvatarImg, headerAvatar, null, '<i data-lucide="user-round"></i>');
      setAvatarImage(profileAvatarImg, profileAvatar, null, '益');
      setCoverImage(profileCoverImg, null, document.querySelector('.profile-cover-fallback'));
      if (profileBio) profileBio.textContent = '还没有填写简介。';
      if (profileMetaChips) profileMetaChips.innerHTML = '';
      if (profileVideoCount) profileVideoCount.textContent = '0';
      if (profileGameCount) profileGameCount.textContent = '0';
      if (profileFriendCount) profileFriendCount.textContent = '0';
      headerUserPill.setAttribute('aria-label', '前往我的账号');
      authView.hidden = false;
      profileView.hidden = true;
      window.yishiRefreshIcons();
      return;
    }

    const displayName = (currentProfile && currentProfile.nickname) || '新朋友';
    const isAdmin = Boolean(currentProfile && currentProfile.is_admin);
    const email = currentUser.email || '';

    headerDot.classList.add('en-linea');
    headerUserText.textContent = isAdmin ? `${displayName} · 管理` : displayName;
    setAvatarImage(headerAvatarImg, headerAvatar, currentProfile, '<i data-lucide="user-round"></i>');
    headerUserPill.setAttribute('aria-label', `我的账号：${displayName}`);

    authView.hidden = true;
    profileView.hidden = false;

    setAvatarImage(profileAvatarImg, profileAvatar, currentProfile, (displayName.slice(0, 1) || '益'));
    setCoverImage(profileCoverImg, currentProfile, document.querySelector('.profile-cover-fallback'));
    if (profileBio) profileBio.textContent = (currentProfile && currentProfile.bio) || '还没有填写简介。';
    if (profileMetaChips) {
      const chips = [];
      if (currentProfile && currentProfile.gender) chips.push(currentProfile.gender);
      if (currentProfile && currentProfile.region) chips.push(currentProfile.region);
      profileMetaChips.innerHTML = chips.map((item) => `<span class="chip-meta">${String(item).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</span>`).join('');
    }
    refreshMyStats(currentUser);
    profileNickname.textContent = displayName;
    profileEmail.textContent = email;
    editNicknameInput.value = displayName;

    profileRoleBadge.textContent = isAdmin ? '管理员' : '普通用户';
    profileRoleBadge.classList.toggle('es-admin', isAdmin);

    if (isAdmin) {
      adminStatusDesc.textContent = '已激活管理员权限！可以审核学习视频、游戏投稿和绿色软件投递，并处理举报。';
      adminSqlText.hidden = true;
      adminSqlActions.hidden = true;
    } else {
      adminStatusDesc.textContent = '如果这是你的站长账号，请在 Supabase SQL Editor 执行下面这句 SQL 把自己设为管理员，然后点击右上角「刷新状态」：';
      adminSqlText.hidden = false;
      adminSqlActions.hidden = false;
      const safeEmail = email.replace(/'/g, "''");
      adminSqlText.textContent = `update profiles set is_admin = true where id = (select id from auth.users where email = '${safeEmail}');`;
    }
  }

  async function syncSession(user, preferredNick) {
    if (!user) {
      renderUserState(null, null);
      return;
    }
    try {
      const profile = await api.ensureProfile(user, preferredNick);
      renderUserState(user, profile);
    } catch (err) {
      renderUserState(user, { nickname: preferredNick || '新朋友', is_admin: false });
      showFeedback(profileFeedback, `读取个人资料失败：${api.humanizeError(err)}`, 'error');
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.vista));
  });
  jumpButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.irVista));
  });
  brandHome.addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('home');
  });
  headerUserPill.addEventListener('click', () => switchTab('profile'));

  authModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => setAuthMode(tab.dataset.authMode));
  });

  // 恢复上次停留的标签页；旧 #study 深链接会映射到首页
  let initialTab = 'home';
  try {
    const hashTab = (window.location.hash || '').replace('#', '');
    const savedTab = localStorage.getItem(TAB_KEY);
    if (hashTab) initialTab = hashTab;
    else if (savedTab) initialTab = savedTab;
  } catch (_) {}
  switchTab(initialTab);

  async function refreshProfile() {
    if (!currentUser) return null;
    const profile = await api.fetchProfile(currentUser);
    renderUserState(currentUser, profile);
    return profile;
  }

  window.yishiApp = {
    switchTab,
    getState: () => ({ user: currentUser, profile: currentProfile }),
    refreshProfile,
    refreshIcons: window.yishiRefreshIcons,
    refreshMyStats: () => refreshMyStats(currentUser)
  };

  if (!api || !api.client) {
    globalBanner.hidden = false;
    globalBanner.textContent = (api && api.initError) || 'Supabase 初始化失败，请刷新重试。';
    authSubmitBtn.disabled = true;
    return;
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showFeedback(authFeedback, '', '');

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    const nick = authNicknameInput.value.trim();

    if (!email || password.length < 6) {
      showFeedback(authFeedback, '请填写有效邮箱和至少 6 位密码。', 'error');
      return;
    }

    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = currentMode === 'register' ? '注册中…' : '登录中…';

    try {
      if (currentMode === 'register') {
        pendingNickname = nick || '新朋友';
        const { data, error } = await api.client.auth.signUp({ email, password });
        if (error) throw error;

        if (data.session && data.user) {
          await syncSession(data.user, pendingNickname);
          pendingNickname = '';
          authForm.reset();
        } else {
          showFeedback(authFeedback, '注册成功！请检查邮箱完成验证后再登录。', 'ok');
        }
      } else {
        const { data, error } = await api.client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await syncSession(data.user, '');
        authForm.reset();
      }
    } catch (err) {
      showFeedback(authFeedback, api.humanizeError(err), 'error');
    } finally {
      authSubmitBtn.disabled = false;
      authSubmitBtn.textContent = currentMode === 'register' ? '注册并登录' : '登录';
    }
  });

  nicknameForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const newNick = editNicknameInput.value.trim();
    if (!newNick) {
      showFeedback(profileFeedback, '昵称不能为空。', 'error');
      return;
    }

    saveNicknameBtn.disabled = true;
    showFeedback(profileFeedback, '', '');
    try {
      const { data, error } = await api.client
        .from('profiles')
        .update({ nickname: newNick })
        .eq('id', currentUser.id)
        .select('*')
        .single();
      if (error) throw error;
      renderUserState(currentUser, data);
      showFeedback(profileFeedback, '昵称已保存！', 'ok');
    } catch (err) {
      showFeedback(profileFeedback, api.humanizeError(err), 'error');
    } finally {
      saveNicknameBtn.disabled = false;
    }
  });

  refreshProfileBtn.addEventListener('click', async () => {
    if (!currentUser) return;
    refreshProfileBtn.disabled = true;
    showFeedback(profileFeedback, '', '');
    try {
      const profile = await api.fetchProfile(currentUser);
      renderUserState(currentUser, profile);
      showFeedback(profileFeedback, '已刷新最新权限与资料。', 'ok');
    } catch (err) {
      showFeedback(profileFeedback, api.humanizeError(err), 'error');
    } finally {
      refreshProfileBtn.disabled = false;
    }
  });

  copySqlBtn.addEventListener('click', async () => {
    const sql = adminSqlText.textContent || '';
    if (!sql) return;
    try {
      await navigator.clipboard.writeText(sql);
      showFeedback(profileFeedback, '管理员 SQL 已复制到剪贴板，去 Supabase SQL Editor 粘贴执行即可。', 'ok');
    } catch (_) {
      showFeedback(profileFeedback, '未能自动复制，请长按上方 SQL 文本框手动复制。', 'error');
    }
  });

  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    try {
      await api.client.auth.signOut();
      renderUserState(null, null);
      showFeedback(profileFeedback, '', '');
    } catch (err) {
      showFeedback(profileFeedback, api.humanizeError(err), 'error');
    } finally {
      logoutBtn.disabled = false;
    }
  });

  // 初始化登录状态并监听会话变化
  api.client.auth.getSession().then(({ data }) => {
    syncSession(data && data.session ? data.session.user : null, '');
  });

  api.client.auth.onAuthStateChange((_event, session) => {
    syncSession(session ? session.user : null, pendingNickname);
  });
});
