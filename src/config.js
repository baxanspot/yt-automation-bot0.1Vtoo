require('dotenv').config();
const path = require('node:path');
const required = ['DISCORD_TOKEN','DISCORD_CLIENT_ID','OWNER_USER_ID'];
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
module.exports = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.DISCORD_CLIENT_ID,
  guildId: process.env.DISCORD_GUILD_ID,
  ownerId: process.env.OWNER_USER_ID,
  openaiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  timezone: process.env.TIMEZONE || 'Asia/Dhaka',
  uploadDir: path.resolve(process.env.UPLOAD_DIR || './uploads'),
  databaseFile: path.resolve(process.env.DATABASE_FILE || './data/bot.sqlite'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 200),
  youtube: {
    clientId: process.env.YT_CLIENT_ID,
    clientSecret: process.env.YT_CLIENT_SECRET,
    redirectUri: process.env.YT_REDIRECT_URI || 'http://localhost',
    refreshToken: process.env.YT_REFRESH_TOKEN,
    privacy: process.env.YT_DEFAULT_PRIVACY || 'public'
  }
};
