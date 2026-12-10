# YT AUTOMATION — Discord-controlled Daily YouTube Shorts Manager

A Node.js Discord bot for one YouTube channel. This project is YouTube-only. Each morning it DMs the owner at **09:00 Bangladesh time (Asia/Dhaka)** asking for the day's Short. The owner submits a video with `/addvideo`, supplies a brief topic and an individual upload time. The bot generates a title, description and hashtags with OpenAI, then automatically schedules the video for that time.

## What is included

- Discord slash-command control; only `OWNER_USER_ID` can operate the bot.
- Daily 09:00 Asia/Dhaka reminder DM.
- `/addvideo` accepts a video attachment, topic and a per-video upload time (`YYYY-MM-DD HH:mm`, Bangladesh time).
- Automatic AI title, description and hashtags generation, followed by scheduling.
- SQLite queue and persistent upload storage.
- YouTube upload adapter.
- `/views id:<queue-id>` shows a published video's views, likes and comments.
- `/stats` shows channel subscribers, total channel views and video count.
- `/queue`, `/schedule`, `/pause`, `/resume`, `/status`, `/logs`, `/removevideo`.

## Important publishing notes

- YouTube OAuth must be configured for the channel owner. The refresh token should include both `https://www.googleapis.com/auth/youtube.upload` and `https://www.googleapis.com/auth/youtube.readonly` scopes for publishing and channel/video statistics.
- The default privacy is `public`, so a video is publicly published automatically at the time you choose. Set `YT_DEFAULT_PRIVACY=private` if you want uploads to remain private while testing. YouTube API project audit or quota restrictions may apply. YouTube may apply API project audit or quota restrictions.
- YouTube Data API statistics are not instant realtime analytics; values update according to YouTube's API reporting availability.
- This project uploads a video as a YouTube video. YouTube classifies it as a Short based on its current format/eligibility rules; the bot does not force Shorts classification.
- The AI uses the topic text you provide. It does not watch or listen to the video, so provide an accurate description of the clip.
- A failed AI generation leaves the uploaded file as a draft. Use `/generate` and `/schedule` to recover.
- Keep the cloud host running with persistent storage for `data/` and `uploads/`.

## Requirements

- Node.js 20+
- Discord application and bot token
- OpenAI API key
- Google Cloud project with YouTube Data API v3 enabled
- YouTube OAuth refresh token with upload + readonly scopes
- Cloud hosting with a persistent disk/volume

## Install

1. Copy `.env.example` to `.env` and fill in the Discord, OpenAI and YouTube values.
2. Install dependencies: `npm install`
3. Register slash commands: `npm run register`
4. Start the bot: `npm start`
5. Deploy on a cloud host with a persistent volume. Keep one bot process running 24/7 (do not run multiple replicas against the same SQLite database).

Set `DISCORD_GUILD_ID` during development for quick guild command updates. Leave it blank for global commands.

## Discord setup

Create an application in the Discord Developer Portal, add a Bot, copy its token, and invite it with `bot` and `applications.commands` scopes. Grant only required permissions. Put your Discord numeric user ID in `OWNER_USER_ID`; all other users are denied.

## YouTube OAuth setup

1. Create a Google Cloud project and enable YouTube Data API v3.
2. Configure the OAuth consent screen and create OAuth client credentials.
3. Generate a refresh token for the channel owner with both scopes:
   - `https://www.googleapis.com/auth/youtube.upload`
   - `https://www.googleapis.com/auth/youtube.readonly`
4. Set `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REDIRECT_URI`, and `YT_REFRESH_TOKEN` in `.env`.
5. The default is `YT_DEFAULT_PRIVACY=public`. Verify the connected YouTube channel and test with `private` first if you do not want test videos to appear publicly.

Never send OAuth refresh tokens, API keys or bot tokens in Discord messages. Store them as cloud-host secrets.

## Commands

- `/panel` — overview and daily reminder setting
- `/addvideo video:<attachment> topic:<accurate clip summary> when:<YYYY-MM-DD HH:mm>` — upload a clip, generate metadata and schedule automatically
- `/generate id:<id>` — regenerate metadata for a draft
- `/schedule id:<id> when:<YYYY-MM-DD HH:mm>` — change a video's upload time
- `/queue` — show pending videos
- `/publish id:<id>` — publish immediately
- `/views id:<id>` — views, likes and comments for a successfully published video
- `/stats` — channel subscribers, total views and video count
- `/reminder` — show daily reminder settings
- `/pause` and `/resume` — pause/resume scheduled publishing
- `/status`, `/logs`, `/settings`, `/removevideo`, `/help`

Example: `/addvideo video:clip.mp4 topic:A funny Minecraft clutch when:2026-12-12 18:30`

## Operational notes

- Daily reminder DM is sent at 09:00 in `Asia/Dhaka`; the owner must allow DMs from the bot/server.
- The bot schedules videos in the future and checks the queue every minute.
- Use a single always-on cloud instance with persistent disk. Back up `data/bot.sqlite` and `uploads/`.
- Discord's attachment upload limits can be lower than `MAX_UPLOAD_MB`.
- The AI output is generated from your topic summary, so check it periodically for accuracy. The bot will automatically schedule without an approval step, as configured.
