// 公开前端配置（仅包含公开 URL 与 publishable anon key，不包含任何服务端密钥）
window.YISHI_CONFIG = {
  SUPABASE_URL: 'https://mcpzsfsaqvvnjyrrcoyl.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_jUb5zNPTg1gMFo_sWkImSA_aCBW9oxo',
  AI: {
    CHAT_ENDPOINT: '/api/chat',
    IMAGE_ENDPOINT: '/api/image'
  },
  STORAGE_KEYS: {
    ACTIVE_TAB: 'yishi_active_tab',
    AI_HISTORY: 'yishi_ai_history'
  }
};
