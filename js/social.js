// 益事社交模块：个人主页、评论、好友、私信、游戏评分与资料编辑
(() => {
  'use strict';

  const api = window.yishiApi || {};
  const client = api.client || null;

  const state = {
    user: null,
    profile: null,
    profiles: new Map(),
    friendships: [],
    friends: [],
    activeChat: null,
    currentGameId: null,
    currentProfileUser: null,
    ratingPick: 0
  };

  const $ = (id) => document.getElementById(id);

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

  function fmtTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    const diff = Date.now() - d.getTime();
    if (diff < 60 * 1000) return '刚刚';
    if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
    const now = new Date();
    if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`;
    return d.toLocaleDateString('zh-CN');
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

  function emptyBox(text) {
    return `<div class="empty-box">${esc(text)}</div>`;
  }

  function humanize(err) {
    return (api.humanizeError && api.humanizeError(err)) || String(err && err.message ? err.message : err);
  }

  function avatarHtml(profile, cls) {
    const p = profile || {};
    const name = p.nickname || '用户';
    const url = safeUrl(p.avatar_url);
    return `<span class="avatar ${cls || ''}">${url
      ? `<img src="${esc(url)}" alt="${esc(name)}的头像" loading="lazy">`
      : esc(name.slice(0, 1) || '益')}</span>`;
  }

  function avatarButton(profile, cls, extra) {
    const p = profile || {};
    return `<button type="button" class="avatar-btn ${cls || ''}" data-open-user="${esc(p.id || '')}" aria-label="查看${esc(p.nickname || '用户')}的主页" ${extra || ''}>${avatarHtml(p)}</button>`;
  }

  function starsHtml(avg, count) {
    const value = Number(avg) || 0;
    const n = Math.round(value);
    const icons = Array.from({ length: 5 }, (_, i) =>
      `<i data-lucide="star" class="${i < n ? 'star-on' : 'star-off'}"></i>`
    ).join('');
    return `<span class="stars" aria-label="评分 ${value.toFixed(1)} 分">${icons}</span><span class="nota">${value.toFixed(1)} 分 · ${Number(count) || 0} 人评价</span>`;
  }

  function coverHtml(url, cls, fallbackIcon) {
    const safe = safeUrl(url);
    return `<div class="media-cover ${cls || ''}">${safe
      ? `<img src="${esc(safe)}" alt="" loading="lazy">`
      : `<i data-lucide="${fallbackIcon || 'image'}"></i>`}</div>`;
  }

  async function loadProfiles(ids) {
    if (!client) return;
    const list = Array.from(new Set((ids || []).filter((id) => id && !state.profiles.has(id))));
    if (!list.length) return;
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .in('id', list);
    if (error) throw error;
    (data || []).forEach((p) => state.profiles.set(p.id, p));
  }

  async function profileOf(id) {
    if (!id) return { id: '', nickname: '用户' };
    if (!state.profiles.has(id)) {
      try { await loadProfiles([id]); } catch (_) {}
    }
    return state.profiles.get(id) || { id, nickname: '用户' };
  }

  async function loadFriends() {
    if (!client || !state.user) {
      state.friendships = [];
      state.friends = [];
      return;
    }
    const me = state.user.id;
    const { data, error } = await client
      .from('friendships')
      .select('*')
      .or(`requester.eq.${me},addressee.eq.${me}`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    state.friendships = data || [];
    const ids = state.friendships.map((f) => (f.requester === me ? f.addressee : f.requester));
    await loadProfiles(ids);
    state.friends = state.friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => ({ friendship: f, user: state.profiles.get(f.requester === me ? f.addressee : f.requester) }))
      .filter((row) => row.user);
  }

  function friendshipWith(userId) {
    const me = state.user && state.user.id;
    if (!me) return null;
    return state.friendships.find((f) =>
      (f.requester === me && f.addressee === userId) ||
      (f.addressee === me && f.requester === userId)
    ) || null;
  }

  async function refreshMyFriendsCard() {
    const summary = $('my-friends-summary');
    const requests = $('my-friend-requests');
    if (!summary || !requests) return;
    if (!state.user) {
      summary.textContent = '登录后可以添加好友、互发私信。';
      requests.innerHTML = '';
      return;
    }
    try {
      await loadFriends();
      const incoming = state.friendships.filter((f) => f.status === 'pending' && f.addressee === state.user.id);
      summary.textContent = state.friends.length
        ? `已有 ${state.friends.length} 位好友，可进入好友列表聊天。`
        : '还没有好友，去别人的主页打个招呼吧。';
      requests.innerHTML = incoming.map((f) => {
        const p = state.profiles.get(f.requester) || { nickname: '用户' };
        return `<div class="friend-request-row">
          ${avatarButton(p)}
          <div class="friend-request-copy"><strong>${esc(p.nickname || '用户')}</strong><span class="nota">请求加你为好友</span></div>
          <button type="button" class="boton-次" data-friend-action="accepted" data-friend-id="${esc(f.id)}">同意</button>
          <button type="button" class="boton-次" data-friend-action="rejected" data-friend-id="${esc(f.id)}">拒绝</button>
        </div>`;
      }).join('');
      refreshIcons();
    } catch (err) {
      summary.textContent = `好友信息加载失败：${humanize(err)}`;
    }
  }

  function friendActionHtml(targetId) {
    if (!state.user) return '<button type="button" class="boton" data-require-login="1"><i data-lucide="user-plus"></i> 加好友</button>';
    if (targetId === state.user.id) return '<button type="button" class="boton-次" data-open-friends><i data-lucide="users"></i> 我的好友</button>';
    const f = friendshipWith(targetId);
    if (!f) return `<button type="button" class="boton" data-friend-action="add" data-user-id="${esc(targetId)}"><i data-lucide="user-plus"></i> 加好友</button>`;
    if (f.status === 'accepted') {
      return `<button type="button" class="boton" data-open-chat="${esc(targetId)}"><i data-lucide="message-circle"></i> 发私信</button>
        <button type="button" class="boton-次" data-friend-action="remove" data-friend-id="${esc(f.id)}">删除好友</button>`;
    }
    if (f.status === 'pending' && f.requester === state.user.id) {
      return '<button type="button" class="boton-次" disabled>已申请，等待对方同意</button>';
    }
    if (f.status === 'pending') {
      return `<button type="button" class="boton" data-friend-action="accepted" data-friend-id="${esc(f.id)}">同意好友</button>
        <button type="button" class="boton-次" data-friend-action="rejected" data-friend-id="${esc(f.id)}">拒绝</button>`;
    }
    return `<button type="button" class="boton-次" data-friend-action="add" data-user-id="${esc(targetId)}">重新申请</button>`;
  }

  async function openUserProfile(userId) {
    if (!renderProfileModal()) return;
    const body = $('user-profile-body');
    if (!userId) return;
    state.currentProfileUser = userId;
    body.innerHTML = '<p class="nota">正在加载个人主页…</p>';
    $('user-profile-modal').hidden = false;

    try {
      let profile = state.profiles.get(userId);
      if (!profile) {
        const { data, error } = await client.from('profiles').select('*').eq('id', userId).maybeSingle();
        if (error) throw error;
        profile = data || { id: userId, nickname: '用户' };
        state.profiles.set(userId, profile);
      }
      const isSelf = state.user && state.user.id === userId;
      let [videosRes, gamesRes, friendsRes] = await Promise.all([
        client.from('videos').select('id, title, category, cover_url, status, plays, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(30),
        client.from('games').select('id, name, category, cover_url, rating_avg, rating_count, heat, status, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(30),
        client.from('friendships').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester.eq.${userId},addressee.eq.${userId}`)
      ]);
      if (videosRes.error && /cover_url|column .* does not exist|42703/i.test(videosRes.error.message || '')) {
        videosRes = await client.from('videos').select('id, title, category, status, plays, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(30);
        if (!videosRes.error && videosRes.data) videosRes.data.forEach((v) => { v.cover_url = null; });
      }
      if (gamesRes.error && /cover_url|rating_avg|rating_count|column .* does not exist|42703/i.test(gamesRes.error.message || '')) {
        gamesRes = await client.from('games').select('id, name, category, heat, status, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(30);
        if (!gamesRes.error && gamesRes.data) gamesRes.data.forEach((g) => { g.cover_url = null; g.rating_avg = 0; g.rating_count = 0; });
      }
      const videos = (videosRes.data || []).filter((v) => isSelf || v.status === 'approved');
      const games = (gamesRes.data || []).filter((g) => isSelf || g.status === 'approved');
      const chips = [];
      if (profile.gender) chips.push(profile.gender);
      if (profile.region) chips.push(profile.region);

      body.innerHTML = `
        <div class="profile-public-hero">
          <div class="profile-public-cover">${coverHtml(profile.cover_url, 'profile-cover-img', 'image')}</div>
          <div class="profile-public-main">
            ${avatarHtml(profile, 'avatar-lg')}
            <div class="profile-public-copy">
              <h3>${esc(profile.nickname || '用户')}</h3>
              <p class="nota">${esc(profile.bio || '这个人很神秘，还没有填写简介。')}</p>
              <div class="profile-chips">${chips.map((x) => `<span class="chip-meta">${esc(x)}</span>`).join('')}</div>
            </div>
          </div>
          <div class="profile-public-stats">
            <div><strong>${videos.length}</strong><span>视频</span></div>
            <div><strong>${games.length}</strong><span>游戏</span></div>
            <div><strong>${friendsRes.count || 0}</strong><span>好友</span></div>
          </div>
          <div class="fila-acciones">${friendActionHtml(userId)}</div>
        </div>
        <section class="profile-public-section">
          <h3>TA 的视频</h3>
          <div class="mini-grid">${videos.length ? videos.map((v) => `
            <button type="button" class="mini-card" data-open-video="${esc(v.id)}">
              ${coverHtml(v.cover_url, 'mini-cover', 'clapperboard')}
              <span class="mini-title">${esc(v.title || '未命名视频')}</span>
              <span class="nota">${esc(v.category || '其他')} · ${Number(v.plays) || 0} 播放</span>
            </button>`).join('') : emptyBox('暂无内容')}</div>
        </section>
        <section class="profile-public-section">
          <h3>TA 的游戏</h3>
          <div class="mini-grid">${games.length ? games.map((g) => `
            <button type="button" class="mini-card" data-open-game="${esc(g.id)}">
              ${coverHtml(g.cover_url, 'mini-cover', 'gamepad-2')}
              <span class="mini-title">${esc(g.name || '未命名游戏')}</span>
              <span class="nota">${esc(g.category || '其他')} · ${Number(g.rating_avg || 0).toFixed(1)} 分</span>
            </button>`).join('') : emptyBox('暂无内容')}</div>
        </section>`;
      refreshIcons();
    } catch (err) {
      body.innerHTML = emptyBox(`加载个人主页失败：${humanize(err)}`);
    }
  }

  function renderProfileModal() {
    if (!$('user-profile-modal') || !$('user-profile-body')) return false;
    if (!client) {
      $('user-profile-body').innerHTML = emptyBox('Supabase 未连接，暂时无法打开个人主页。');
      $('user-profile-modal').hidden = false;
      return false;
    }
    return true;
  }

  async function submitComment(targetType, targetId, text, feedbackEl) {
    if (!state.user) {
      showBox(feedbackEl, '发表评论需要先登录。', 'error');
      return false;
    }
    const content = String(text || '').trim();
    if (!content) {
      showBox(feedbackEl, '评论内容不能为空。', 'error');
      return false;
    }
    const { error } = await client.from('comments').insert({
      user_id: state.user.id,
      target_type: targetType,
      target_id: targetId,
      content
    });
    if (error) {
      showBox(feedbackEl, humanize(error), 'error');
      return false;
    }
    return true;
  }

  async function mountComments(container, targetType, targetId) {
    if (!container) return;
    if (!client) {
      container.innerHTML = emptyBox('Supabase 未连接，暂时无法显示评论。');
      return;
    }
    container.innerHTML = '<p class="nota">正在加载评论…</p>';
    try {
      const { data, error } = await client
        .from('comments')
        .select('id, user_id, content, created_at')
        .eq('target_type', targetType)
        .eq('target_id', targetId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      const rows = data || [];
      await loadProfiles(rows.map((r) => r.user_id));
      const listHtml = rows.length ? rows.map((r) => {
        const p = state.profiles.get(r.user_id) || { nickname: '用户' };
        return `<div class="comment-row">
          ${avatarButton(p)}
          <div class="comment-copy">
            <div class="comment-head"><strong>${esc(p.nickname || '用户')}</strong><span class="nota">${esc(fmtTime(r.created_at))}</span></div>
            <p>${esc(r.content)}</p>
          </div>
        </div>`;
      }).join('') : emptyBox('暂无评论');
      container.innerHTML = `
        <form class="comment-form" data-comment-form>
          <textarea rows="2" maxlength="500" placeholder="${state.user ? '写下你的评论…' : '登录后可以发表评论'}" ${state.user ? '' : 'disabled'}></textarea>
          <div class="comment-actions">
            <div class="feedback" data-comment-feedback hidden></div>
            <button type="submit" class="boton" ${state.user ? '' : 'disabled'}>发表评论</button>
          </div>
        </form>
        <div class="comment-list">${listHtml}</div>`;
      const form = container.querySelector('[data-comment-form]');
      const feedback = container.querySelector('[data-comment-feedback]');
      if (form && state.user) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const input = form.querySelector('textarea');
          const btn = form.querySelector('button');
          btn.disabled = true;
          const ok = await submitComment(targetType, targetId, input ? input.value : '', feedback);
          btn.disabled = false;
          if (ok) await mountComments(container, targetType, targetId);
        });
      }
      refreshIcons();
    } catch (err) {
      container.innerHTML = emptyBox(`评论加载失败：${humanize(err)}`);
    }
  }

  async function openGame(gameId) {
    if (!client) return;
    const body = $('game-detail-body');
    if (!body) return;
    state.currentGameId = gameId;
    $('game-detail-modal').hidden = false;
    body.innerHTML = '<p class="nota">正在加载游戏详情…</p>';
    try {
      const { data: game, error } = await client.from('games').select('*').eq('id', gameId).maybeSingle();
      if (error) throw error;
      if (!game) throw new Error('游戏不存在或已下架');
      const author = await profileOf(game.user_id);
      const [ratingsRes] = await Promise.all([
        client.from('game_ratings').select('id, user_id, stars, content, created_at').eq('game_id', gameId).order('created_at', { ascending: false }).limit(100)
      ]);
      const ratings = ratingsRes.data || [];
      await loadProfiles(ratings.map((r) => r.user_id));
      const myRating = state.user ? ratings.find((r) => r.user_id === state.user.id) : null;
      const avg = ratings.length ? ratings.reduce((sum, r) => sum + Number(r.stars || 0), 0) / ratings.length : Number(game.rating_avg || 0);
      const title = game.name || '未命名游戏';

      const ratingForm = state.user
        ? (myRating
          ? `<div class="rating-done"><i data-lucide="check-circle-2"></i> 你已经评价过这个游戏：${starsHtml(myRating.stars, 1)}</div>`
          : `<form id="rating-form" class="rating-form">
              <p class="nota">给这个游戏打分（1-5 星，提交后不能修改）</p>
              <div class="rating-picker" id="rating-picker">${[1,2,3,4,5].map((n) => `<button type="button" class="rating-star" data-rating-star="${n}" aria-label="${n} 星"><i data-lucide="star"></i></button>`).join('')}</div>
              <textarea id="rating-content" rows="2" maxlength="300" placeholder="写下你的评价（选填）"></textarea>
              <div class="feedback" id="rating-feedback" hidden></div>
              <button type="submit" class="boton" id="rating-submit">提交评价</button>
            </form>`)
        : '<p class="nota">登录后可以给游戏打分并发表评价。</p>';

      body.innerHTML = `
        <div class="game-detail-head">
          ${coverHtml(game.cover_url, 'game-detail-cover', 'gamepad-2')}
          <div class="game-detail-copy">
            <h3>${esc(title)}</h3>
            <div class="game-author">${avatarButton(author)} <button type="button" class="link-btn" data-open-user="${esc(game.user_id)}">${esc(author.nickname || '用户')}</button></div>
            <p class="nota">${esc(game.category || '其他')} · ${esc(game.intro || '暂无简介')}</p>
            <div class="game-rating-summary">${starsHtml(avg, ratings.length)}</div>
            ${safeUrl(game.game_url) ? `<a class="boton" href="${esc(safeUrl(game.game_url))}" target="_blank" rel="noopener noreferrer"><i data-lucide="external-link"></i> 打开游戏</a>` : ''}
          </div>
        </div>
        <section class="profile-public-section"><h3>玩家评价</h3>${ratingForm}
          <div class="rating-list">${ratings.length ? ratings.map((r) => {
            const p = state.profiles.get(r.user_id) || { nickname: '用户' };
            return `<div class="rating-row">${avatarButton(p)}<div class="rating-copy"><div class="comment-head"><strong>${esc(p.nickname || '用户')}</strong>${starsHtml(r.stars, 1)}<span class="nota">${esc(fmtTime(r.created_at))}</span></div>${r.content ? `<p>${esc(r.content)}</p>` : ''}</div></div>`;
          }).join('') : emptyBox('暂无评价')}</div>
        </section>
        <section class="profile-public-section"><h3>评论</h3><div id="game-comments"></div></section>`;
      refreshIcons();
      mountComments($('game-comments'), 'game', gameId);

      const picker = $('rating-picker');
      if (picker) {
        picker.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-rating-star]');
          if (!btn) return;
          state.ratingPick = Number(btn.dataset.ratingStar) || 0;
          picker.querySelectorAll('[data-rating-star]').forEach((item) => {
            item.classList.toggle('active', Number(item.dataset.ratingStar) <= state.ratingPick);
          });
        });
      }
      const form = $('rating-form');
      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const feedback = $('rating-feedback');
          if (!state.ratingPick) {
            showBox(feedback, '请先选择 1-5 星。', 'error');
            return;
          }
          const btn = $('rating-submit');
          btn.disabled = true;
          const { error: insErr } = await client.from('game_ratings').insert({
            game_id: state.currentGameId,
            user_id: state.user.id,
            stars: state.ratingPick,
            content: ($('rating-content') && $('rating-content').value.trim()) || null
          });
          btn.disabled = false;
          if (insErr) {
            showBox(feedback, /duplicate|unique/i.test(String(insErr.message || '')) ? '你已经评价过这个游戏了。' : humanize(insErr), 'error');
          } else {
            await openGame(state.currentGameId);
          }
        });
      }
    } catch (err) {
      body.innerHTML = emptyBox(`加载游戏详情失败：${humanize(err)}`);
    }
  }

  async function openFriendsModal() {
    const body = $('friends-body');
    if (!body || !$('friends-modal')) return;
    if (!state.user) {
      body.innerHTML = emptyBox('登录后可以查看好友。');
      $('friends-modal').hidden = false;
      return;
    }
    $('friends-modal').hidden = false;
    body.innerHTML = '<p class="nota">正在加载好友…</p>';
    try {
      await loadFriends();
      const incoming = state.friendships.filter((f) => f.status === 'pending' && f.addressee === state.user.id);
      const outgoing = state.friendships.filter((f) => f.status === 'pending' && f.requester === state.user.id);
      const friendRows = state.friends.length ? state.friends.map(({ friendship, user }) => `
        <div class="friend-row">
          ${avatarButton(user)}
          <div class="friend-row-copy"><strong>${esc(user.nickname || '用户')}</strong><span class="nota">${esc(user.bio || '好友')}</span></div>
          <button type="button" class="boton-次" data-open-chat="${esc(user.id)}"><i data-lucide="message-circle"></i> 私信</button>
          <button type="button" class="boton-次" data-friend-action="remove" data-friend-id="${esc(friendship.id)}">删除</button>
        </div>`).join('') : emptyBox('暂无好友');
      body.innerHTML = `
        <section><h3>好友申请</h3>${incoming.length ? incoming.map((f) => {
          const p = state.profiles.get(f.requester) || { nickname: '用户' };
          return `<div class="friend-row">${avatarButton(p)}<div class="friend-row-copy"><strong>${esc(p.nickname || '用户')}</strong><span class="nota">请求加你为好友</span></div><button type="button" class="boton-次" data-friend-action="accepted" data-friend-id="${esc(f.id)}">同意</button><button type="button" class="boton-次" data-friend-action="rejected" data-friend-id="${esc(f.id)}">拒绝</button></div>`;
        }).join('') : '<p class="nota">暂无新的好友申请。</p>'}</section>
        <section><h3>我的好友（${state.friends.length}）</h3>${friendRows}</section>
        ${outgoing.length ? `<p class="nota">已发出 ${outgoing.length} 个好友申请，等待对方同意。</p>` : ''}`;
      refreshIcons();
    } catch (err) {
      body.innerHTML = emptyBox(`好友加载失败：${humanize(err)}`);
    }
  }

  async function friendAction(action, data) {
    if (!state.user || !client) return;
    if (!action) return;
    try {
      if (action === 'add') {
        const existing = friendshipWith(data.userId);
        if (existing && existing.status === 'rejected') {
          await client.from('friendships').delete().eq('id', existing.id);
        } else if (existing) {
          return;
        }
        const { error } = await client.from('friendships').insert({ requester: state.user.id, addressee: data.userId, status: 'pending' });
        if (error && !/duplicate|unique/i.test(String(error.message || ''))) throw error;
      } else if (action === 'remove') {
        const { error } = await client.from('friendships').delete().eq('id', data.friendId);
        if (error) throw error;
      } else {
        const { error } = await client.from('friendships').update({ status: action === 'accepted' ? 'accepted' : 'rejected' }).eq('id', data.friendId);
        if (error) throw error;
      }
      await loadFriends();
      await refreshMyFriendsCard();
      if (window.yishiApp && window.yishiApp.refreshMyStats) window.yishiApp.refreshMyStats();
      if (state.currentProfileUser) await openUserProfile(state.currentProfileUser);
      if (!$('friends-modal').hidden) await openFriendsModal();
      refreshIcons();
    } catch (err) {
      const body = $('friends-body');
      if (body && !$('friends-modal').hidden) body.insertAdjacentHTML('afterbegin', `<div class="feedback error">${esc(humanize(err))}</div>`);
      else showBox($('profile-edit-feedback'), humanize(err), 'error');
    }
  }

  async function loadConversations() {
    const list = $('conversation-list');
    if (!list) return;
    if (!state.user || !client) {
      list.innerHTML = emptyBox('登录后可以查看私信。');
      return;
    }
    list.innerHTML = '<p class="nota">正在加载会话…</p>';
    try {
      await loadFriends();
      const me = state.user.id;
      const { data, error } = await client
        .from('messages')
        .select('*')
        .or(`sender.eq.${me},receiver.eq.${me}`)
        .order('created_at', { ascending: false })
        .limit(400);
      if (error) throw error;
      const map = new Map();
      (data || []).forEach((m) => {
        const other = m.sender === me ? m.receiver : m.sender;
        if (!map.has(other)) map.set(other, { other, last: m, unread: 0 });
        if (m.receiver === me && !m.read_at) map.get(other).unread += 1;
      });
      await loadProfiles(Array.from(map.keys()));
      const rows = Array.from(map.values());
      if (!rows.length) {
        list.innerHTML = emptyBox('还没有会话，先去和好友聊天吧');
        return;
      }
      list.innerHTML = rows.map((row) => {
        const p = state.profiles.get(row.other) || { nickname: '用户' };
        return `<div class="conversation-row ${state.activeChat === row.other ? 'active' : ''}" data-open-chat="${esc(row.other)}" role="button" tabindex="0">
          ${avatarButton(p)}
          <span class="conversation-copy"><strong>${esc(p.nickname || '用户')}</strong><span class="nota">${esc(row.last.content || '')}</span></span>
          <span class="conversation-meta">${esc(fmtTime(row.last.created_at))}${row.unread ? `<b class="unread-badge">${row.unread}</b>` : ''}</span>
        </div>`;
      }).join('');
      refreshIcons();
    } catch (err) {
      list.innerHTML = emptyBox(`会话加载失败：${humanize(err)}`);
    }
  }

  async function refreshUnread() {
    const dot = $('messages-unread-dot');
    if (!dot) return;
    if (!state.user || !client) {
      dot.hidden = true;
      return;
    }
    try {
      const { count, error } = await client
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver', state.user.id)
        .is('read_at', null);
      if (error) throw error;
      dot.hidden = !count;
    } catch (_) {
      dot.hidden = true;
    }
  }

  async function openChat(userId) {
    if (!client) return;
    const empty = $('chat-empty');
    const view = $('chat-view');
    const messagesEl = $('chat-messages');
    if (!state.user) {
      showBox($('messages-feedback'), '登录后可以查看私信。', 'error');
      return;
    }
    try {
      await loadFriends();
      const f = friendshipWith(userId);
      if (!f || f.status !== 'accepted') {
        showBox($('messages-feedback'), '只有好友之间才能互发私信。', 'error');
        return;
      }
      const other = await profileOf(userId);
      state.activeChat = userId;
      const me = state.user.id;
      const { data, error } = await client
        .from('messages')
        .select('*')
        .or(`and(sender.eq.${me},receiver.eq.${userId}),and(sender.eq.${userId},receiver.eq.${me})`)
        .order('created_at', { ascending: true })
        .limit(500);
      if (error) throw error;
      const avatarSpan = $('chat-user-avatar');
      if (avatarSpan) avatarSpan.outerHTML = `<span id="chat-user-avatar" class="avatar avatar-sm">${safeUrl(other.avatar_url) ? `<img src="${esc(safeUrl(other.avatar_url))}" alt="">` : esc((other.nickname || '好').slice(0, 1))}</span>`;
      const nameEl = $('chat-user-name');
      if (nameEl) nameEl.textContent = other.nickname || '好友';
      messagesEl.innerHTML = (data || []).length ? data.map((m) => `
        <div class="chat-bubble-row ${m.sender === me ? 'mine' : 'theirs'}">
          <div class="chat-bubble">${esc(m.content)}</div>
          <span class="chat-time">${esc(fmtTime(m.created_at))}</span>
        </div>`).join('') : '<p class="nota chat-empty-line">还没有消息，打个招呼吧。</p>';
      empty.hidden = true;
      view.hidden = false;
      messagesEl.scrollTop = messagesEl.scrollHeight;
      await client.from('messages').update({ read_at: new Date().toISOString() })
        .eq('receiver', me).eq('sender', userId).is('read_at', null);
      await Promise.all([refreshUnread(), loadConversations()]);
      refreshIcons();
    } catch (err) {
      showBox($('messages-feedback'), `打开会话失败：${humanize(err)}`, 'error');
    }
  }

  async function sendMessage(text) {
    if (!state.user || !state.activeChat) return;
    const content = String(text || '').trim();
    if (!content) return;
    const feedback = $('messages-feedback');
    showBox(feedback, '', '');
    const { error } = await client.from('messages').insert({
      sender: state.user.id,
      receiver: state.activeChat,
      content
    });
    if (error) {
      showBox(feedback, humanize(error), 'error');
      return;
    }
    const input = $('chat-input');
    if (input) input.value = '';
    await openChat(state.activeChat);
  }

  async function uploadImage(bucket, file) {
    if (!file) return '';
    if (!/^image\//i.test(file.type || '')) throw new Error('请选择图片文件。');
    if (file.size > 5 * 1024 * 1024) throw new Error('图片不能超过 5MB。');
    const extMatch = String(file.name || '').match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const path = `${state.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await client.storage.from(bucket).upload(path, file, { upsert: false });
    if (error) throw error;
    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return (data && data.publicUrl) || '';
  }

  function fillProfileForm() {
    const p = state.profile || {};
    const set = (id, value) => { const el = $(id); if (el) el.value = value || ''; };
    set('profile-nickname-input', p.nickname);
    set('profile-bio-input', p.bio);
    set('profile-gender-input', p.gender);
    set('profile-region-input', p.region);
  }

  async function handleProfileEdit(e) {
    e.preventDefault();
    const feedback = $('profile-edit-feedback');
    if (!state.user || !client) {
      showBox(feedback, '请先登录。', 'error');
      return;
    }
    const btn = $('profile-edit-submit');
    if (btn) btn.disabled = true;
    showBox(feedback, '', '');
    try {
      const payload = {
        nickname: ($('profile-nickname-input') && $('profile-nickname-input').value.trim()) || '新朋友',
        bio: ($('profile-bio-input') && $('profile-bio-input').value.trim()) || null,
        gender: ($('profile-gender-input') && $('profile-gender-input').value) || null,
        region: ($('profile-region-input') && $('profile-region-input').value.trim()) || null
      };
      const avatarFile = $('profile-avatar-file') && $('profile-avatar-file').files[0];
      const coverFile = $('profile-cover-file') && $('profile-cover-file').files[0];
      if (avatarFile) payload.avatar_url = await uploadImage('avatars', avatarFile);
      if (coverFile) payload.cover_url = await uploadImage('covers', coverFile);
      const { data, error } = await client.from('profiles').update(payload).eq('id', state.user.id).select('*').single();
      if (error) throw error;
      state.profile = data;
      state.profiles.set(state.user.id, data);
      if (window.yishiApp && window.yishiApp.refreshProfile) await window.yishiApp.refreshProfile();
      fillProfileForm();
      ['profile-avatar-file', 'profile-cover-file'].forEach((id) => { const el = $(id); if (el) el.value = ''; });
      showBox(feedback, '个人主页已保存。', 'ok');
    } catch (err) {
      const raw = String(err && err.message ? err.message : err);
      if (/column .* does not exist|schema cache|42703/i.test(raw)) {
        showBox(feedback, '个人主页扩展字段还没创建，请先在 Supabase SQL Editor 执行 supabase/m6.sql。', 'error');
      } else if (/bucket|storage/i.test(raw)) {
        showBox(feedback, '头像/背景存储桶还没创建，请先执行 supabase/m6.sql 里的 Storage 部分。', 'error');
      } else {
        showBox(feedback, humanize(err), 'error');
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const userBtn = e.target.closest('[data-open-user]');
      if (userBtn) {
        e.preventDefault();
        e.stopPropagation();
        openUserProfile(userBtn.dataset.openUser);
        return;
      }
      const gameBtn = e.target.closest('[data-open-game]');
      if (gameBtn) {
        e.preventDefault();
        e.stopPropagation();
        openGame(gameBtn.dataset.openGame);
        return;
      }
      const videoBtn = e.target.closest('[data-open-video]');
      if (videoBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (window.yishiStudy && window.yishiStudy.openVideo) window.yishiStudy.openVideo(videoBtn.dataset.openVideo);
        return;
      }
      const chatBtn = e.target.closest('[data-open-chat]');
      if (chatBtn) {
        e.preventDefault();
        e.stopPropagation();
        openChat(chatBtn.dataset.openChat);
        return;
      }
      const friendBtn = e.target.closest('[data-friend-action]');
      if (friendBtn) {
        e.preventDefault();
        e.stopPropagation();
        const action = friendBtn.dataset.friendAction;
        friendAction(action === 'add' ? 'add' : action, {
          userId: friendBtn.dataset.userId,
          friendId: friendBtn.dataset.friendId
        });
        return;
      }
      if (e.target.closest('[data-open-friends]')) {
        e.preventDefault();
        e.stopPropagation();
        if (window.yishiApp && window.yishiApp.switchTab && e.target.closest('#profile-friend-count-btn')) {
          window.yishiApp.switchTab('profile');
        }
        openFriendsModal();
        return;
      }
      if (e.target.closest('[data-require-login]')) {
        e.preventDefault();
        showBox($('messages-feedback'), '请先在「我的」登录。', 'error');
        return;
      }
    });

    document.querySelectorAll('[data-cerrar-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = $(btn.dataset.cerrarModal);
        if (modal) modal.hidden = true;
      });
    });

    const messagesNav = document.querySelector('.barra-inferior [data-vista="messages"]');
    if (messagesNav) {
      messagesNav.addEventListener('click', () => {
        refreshMessagesPanel();
      });
    }
    const refreshBtn = $('messages-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', refreshMessagesPanel);

    const chatForm = $('chat-form');
    if (chatForm) {
      chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await sendMessage($('chat-input') && $('chat-input').value);
      });
    }
    const chatInput = $('chat-input');
    if (chatInput) {
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (chatForm) chatForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      });
    }
    const chatProfile = $('chat-profile-btn');
    if (chatProfile) chatProfile.addEventListener('click', () => { if (state.activeChat) openUserProfile(state.activeChat); });
    const chatUser = $('chat-user-btn');
    if (chatUser) chatUser.addEventListener('click', () => { if (state.activeChat) openUserProfile(state.activeChat); });

    const editForm = $('profile-edit-form');
    if (editForm) editForm.addEventListener('submit', handleProfileEdit);

    window.addEventListener('yishi:auth-changed', (e) => {
      const detail = (e && e.detail) || {};
      state.user = detail.user || null;
      state.profile = detail.profile || null;
      if (state.profile) state.profiles.set(state.profile.id, state.profile);
      fillProfileForm();
      refreshUnread();
      refreshMyFriendsCard();
      loadConversations();
      if (!state.user) {
        state.activeChat = null;
        const view = $('chat-view');
        const empty = $('chat-empty');
        if (view) view.hidden = true;
        if (empty) empty.hidden = false;
      }
    });

    window.addEventListener('focus', refreshUnread);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshUnread();
    });
  }

  async function refreshMessagesPanel() {
    await Promise.all([loadConversations(), refreshUnread()]);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    bindEvents();
    refreshIcons();
    if (!client) return;
    try {
      const { data } = await client.auth.getSession();
      state.user = data && data.session ? data.session.user : null;
      if (state.user) {
        try {
          state.profile = await api.fetchProfile(state.user);
          if (state.profile) state.profiles.set(state.profile.id, state.profile);
        } catch (_) {}
      }
      fillProfileForm();
      refreshMessagesPanel();
      refreshMyFriendsCard();
    } catch (_) {}
  });

  window.yishiSocial = {
    openUserProfile,
    openGame,
    openFriends: openFriendsModal,
    openChat,
    refreshMessages: refreshMessagesPanel,
    refreshUnread,
    mountComments,
    refreshIcons,
    refreshMyFriendsCard
  };
})();
