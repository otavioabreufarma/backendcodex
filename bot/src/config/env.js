import dotenv from 'dotenv';

dotenv.config();

export const env = {
  discordToken: process.env.DISCORD_TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  guildId: process.env.DISCORD_GUILD_ID || '',
  panelChannelId: process.env.PANEL_CHANNEL_ID || '',
  backendBaseUrl: process.env.BACKEND_BASE_URL || 'http://localhost:8080',
  botToBackendToken: process.env.BOT_TO_BACKEND_TOKEN || 'change-me',
  backendToBotToken: process.env.BACKEND_TO_BOT_TOKEN || 'change-me',
  notifyPort: Number(process.env.NOTIFY_PORT || 3001)
};
