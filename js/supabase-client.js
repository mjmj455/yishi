// Supabase 客户端封装与常见错误汉化
(() => {
  const cfg = window.YISHI_CONFIG || {};
  let client = null;
  let initError = '';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    initError = '未能加载 Supabase 组件，请检查网络连接后刷新页面。';
  } else if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
    initError = 'Supabase 连接信息缺失，请检查 js/config.js。';
  } else {
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }

  function humanizeError(err) {
    if (!err) return '发生未知错误，请稍后重试。';
    const msg = String(err.message || err.error_description || err);
    if (/Invalid login credentials/i.test(msg)) return '邮箱或密码不对，请核对后再试。';
    if (/User already registered/i.test(msg)) return '这个邮箱已经注册过了，请直接切换为登录。';
    if (/Password should be at least/i.test(msg)) return '密码长度至少需要 6 位。';
    if (/Unable to validate email address|invalid format/i.test(msg)) return '邮箱格式好像不太对，请检查有没有多打空格。';
    if (/Email not confirmed/i.test(msg)) return '邮箱尚未验证，请先去邮箱点击确认链接。';
    if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return '网络请求失败，请检查手机网络是否畅通。';
    if (/rate limit/i.test(msg)) return '操作太频繁了，请稍等片刻再试。';
    return msg;
  }

  async function fetchProfile(user) {
    if (!client || !user) return null;
    const { data, error } = await client
      .from('profiles')
      .select('id, nickname, is_admin, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async function ensureProfile(user, preferredNickname) {
    if (!client || !user) return null;
    let profile = await fetchProfile(user);
    if (!profile) {
      const payload = { id: user.id };
      if (preferredNickname) payload.nickname = preferredNickname;
      const { data, error } = await client
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select('id, nickname, is_admin, created_at')
        .single();
      if (error) throw error;
      return data;
    }

    if (preferredNickname && preferredNickname !== profile.nickname) {
      const { data, error } = await client
        .from('profiles')
        .update({ nickname: preferredNickname })
        .eq('id', user.id)
        .select('id, nickname, is_admin, created_at')
        .single();
      if (!error && data) profile = data;
    }
    return profile;
  }

  window.yishiApi = {
    client,
    initError,
    humanizeError,
    fetchProfile,
    ensureProfile
  };
})();
