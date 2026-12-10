const {SlashCommandBuilder}=require('discord.js');
module.exports=[
 new SlashCommandBuilder().setName('panel').setDescription('Open YT AUTOMATION control panel'),
 new SlashCommandBuilder().setName('addvideo').setDescription('Submit today’s Short; AI generates metadata and schedules it').addAttachmentOption(o=>o.setName('video').setDescription('Short video file').setRequired(true)).addStringOption(o=>o.setName('topic').setDescription('Briefly describe the clip for accurate AI metadata').setRequired(true)).addStringOption(o=>o.setName('when').setDescription('Bangladesh time, e.g. 2026-12-12 18:30').setRequired(true)),
 new SlashCommandBuilder().setName('generate').setDescription('Regenerate AI title, description and hashtags').addIntegerOption(o=>o.setName('id').setDescription('Video queue ID').setRequired(true)),
 new SlashCommandBuilder().setName('schedule').setDescription('Change a video’s scheduled upload time').addIntegerOption(o=>o.setName('id').setDescription('Video queue ID').setRequired(true)).addStringOption(o=>o.setName('when').setDescription('Bangladesh time, e.g. 2026-12-12 18:30').setRequired(true)),
 new SlashCommandBuilder().setName('queue').setDescription('Show pending videos'),
 new SlashCommandBuilder().setName('publish').setDescription('Publish a video now').addIntegerOption(o=>o.setName('id').setDescription('Video queue ID').setRequired(true)),
 new SlashCommandBuilder().setName('views').setDescription('Show views, likes and comments for a published video').addIntegerOption(o=>o.setName('id').setDescription('Queue ID of the published video').setRequired(true)),
 new SlashCommandBuilder().setName('stats').setDescription('Show YouTube channel statistics'),
 new SlashCommandBuilder().setName('reminder').setDescription('Show daily 09:00 Bangladesh-time reminder settings'),
 new SlashCommandBuilder().setName('pause').setDescription('Pause scheduled publishing'),
 new SlashCommandBuilder().setName('resume').setDescription('Resume scheduled publishing'),
 new SlashCommandBuilder().setName('status').setDescription('Show bot and scheduler status'),
 new SlashCommandBuilder().setName('logs').setDescription('Show recent automation logs'),
 new SlashCommandBuilder().setName('removevideo').setDescription('Remove a video from queue').addIntegerOption(o=>o.setName('id').setDescription('Video queue ID').setRequired(true)),
 new SlashCommandBuilder().setName('settings').setDescription('Show configuration and connected platform readiness'),
 new SlashCommandBuilder().setName('help').setDescription('Show available commands')
].map(x=>x.toJSON());
