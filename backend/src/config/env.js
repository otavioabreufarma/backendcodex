import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 8080),
  nodeEnv: process.env.NODE_ENV || 'development',
  baseUrl: process.env.BASE_URL || 'http://localhost:8080',
  databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/vip',
  backendToBotToken: process.env.BACKEND_TO_BOT_TOKEN || 'change-me',
  botToBackendToken: process.env.BOT_TO_BACKEND_TOKEN || 'change-me',
  pluginSharedSecret: process.env.PLUGIN_SHARED_SECRET || 'change-me',
  webhookSecret: process.env.INFINITEPAY_WEBHOOK_SECRET || 'change-me',
  steamReturnUrl: process.env.STEAM_RETURN_URL || 'http://localhost:8080/api/auth/steam/callback',
  steamRealm: process.env.STEAM_REALM || 'http://localhost:8080',
  infinitePayApiKey: process.env.INFINITEPAY_API_KEY || '',
  infinitePayApiUrl: process.env.INFINITEPAY_API_URL || 'https://api.infinitepay.io'
};
