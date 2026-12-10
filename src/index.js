const fs=require('node:fs');
const path=require('node:path');
const {Client,GatewayIntentBits,Events,EmbedBuilder}=require('discord.js');
const cron=require('node-cron');
const config=require('./config');
const {db,log}=require('./db');
const {generateMetadata}=require('./ai');
const {publishVideo}=require('./publisher');
const youtube=require('./providers/youtube');
const client=new Client({intents:[GatewayIntentBits.Guilds]});
let paused=db.prepare("SELECT value FROM settings WHERE key='paused'").get()?.value==='true';
const ownerOnly=i=>i.user.id===config.ownerId;
const niceDate=s=>s?new Date(s).toLocaleString('en-GB',{timeZone:config.timezone}):'Not scheduled';
function parseDhakaDate(input){
  const m=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(input.trim());
  if(!m) throw new Error('সময় দিন YYYY-MM-DD HH:mm ফরম্যাটে, যেমন 2026-12-12 18:30 (Bangladesh time)।');
  const [,y,mo,d,h,mi]=m.map(Number);
  if(mo<1||mo>12||d<1||d>31||h<0||h>23||mi<0||mi>59) throw new Error('তারিখ বা সময় সঠিক নয়।');
  const localAsUtc=new Date(Date.UTC(y,mo-1,d,h,mi));
  if(localAsUtc.getUTCFullYear()!==y||localAsUtc.getUTCMonth()!==mo-1||localAsUtc.getUTCDate()!==d) throw new Error('তারিখটি সঠিক নয়।');
  const date=new Date(localAsUtc.getTime()-6*60*60*1000);
  if(date<=new Date()) throw new Error('ভবিষ্যতের একটি সময় দিন।');
  return date;
}
async function reply(i,content){if(i.deferred||i.replied)return i.followUp({content,ephemeral:true});return i.reply({content,ephemeral:true});}
async function dmReminder(){
  try{
    const user=await client.users.fetch(config.ownerId);
    await user.send('☀️ সুপ্রভাত! আজকের YouTube Shorts ভিডিওটি Discord-এ `/addvideo` দিয়ে জমা দিন। আমি AI দিয়ে title, description ও hashtags তৈরি করে আপনার দেওয়া সময়ে schedule করব। ♡');
    log('info','Daily 09:00 reminder sent to owner.');
  }catch(e){log('error',`Daily reminder DM failed: ${e.message}`);}
}
client.once(Events.ClientReady,async c=>{
 console.log(`Logged in as ${c.user.tag}`);log('info',`Bot online as ${c.user.tag}`);
});
client.on(Events.InteractionCreate,async i=>{
 if(!i.isChatInputCommand())return;
 if(!ownerOnly(i))return reply(i,'⛔ এই bot শুধু অনুমোদিত owner ব্যবহার করতে পারবেন।');
 try{
  const cmd=i.commandName;
  if(cmd==='help') return reply(i,'**YT AUTOMATION commands**\n/panel /addvideo /generate /schedule /queue /publish /views /stats /reminder /pause /resume /status /logs /removevideo /settings');
  if(cmd==='panel'){
   const count=db.prepare("SELECT COUNT(*) n FROM videos WHERE status IN ('draft','scheduled')").get().n;
   const embed=new EmbedBuilder().setColor(0xE78BC1).setTitle('♡ YT AUTOMATION').setDescription('Daily YouTube Shorts Control Center').addFields({name:'Queue',value:String(count),inline:true},{name:'Scheduler',value:paused?'Paused':'Running',inline:true},{name:'Daily reminder',value:'09:00 Asia/Dhaka',inline:true},{name:'Timezone',value:config.timezone,inline:true}).setFooter({text:'Cloud-hosted · YouTube only'});
   return i.reply({embeds:[embed],ephemeral:true});
  }
  if(cmd==='addvideo'){
   await i.deferReply({ephemeral:true});
   const a=i.options.getAttachment('video'),topic=i.options.getString('topic'),when=i.options.getString('when');
   if(!a.contentType?.startsWith('video/'))return reply(i,'একটি video attachment দিন।');
   if(a.size>config.maxUploadMb*1024*1024)return reply(i,`File too large. Limit: ${config.maxUploadMb} MB.`);
   const date=parseDhakaDate(when);
   const ext=path.extname(new URL(a.url).pathname)||'.mp4';const filename=`${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;const dest=path.join(config.uploadDir,filename);
   const res=await fetch(a.url);if(!res.ok)throw new Error('Could not download Discord attachment.');
   fs.writeFileSync(dest,Buffer.from(await res.arrayBuffer()));
   const r=db.prepare("INSERT INTO videos(filename,original_name,topic,platforms,created_by) VALUES(?,?,?,?,?)").run(dest,a.name,topic,'youtube',i.user.id);
   const id=Number(r.lastInsertRowid);
   try{
    const meta=await generateMetadata(topic,'YouTube Shorts');
    db.prepare("UPDATE videos SET title=?,description=?,hashtags=?,scheduled_at=?,status='scheduled' WHERE id=?").run(meta.title,meta.description,JSON.stringify(meta.hashtags),date.toISOString(),id);
    log('info',`Video #${id} AI metadata generated and scheduled for ${date.toISOString()}`,id);
    return reply(i,`♡ **Video #${id} added and scheduled!**\n**AI Title:** ${meta.title}\n**Description:** ${meta.description}\n**Hashtags:** ${meta.hashtags.map(x=>'#'+x).join(' ')}\n**Upload time:** ${niceDate(date.toISOString())} (Bangladesh)\n\nAI automatically generated the metadata and added the video to the scheduler.`);
   }catch(e){db.prepare("UPDATE videos SET status='draft' WHERE id=?").run(id);log('error',`AI/scheduling setup failed for video #${id}: ${e.message}`,id);return reply(i,`ভিডিও #${id} সংরক্ষিত হয়েছে, কিন্তু AI scheduling হয়নি: ${e.message}\nপরে /generate id:${id} দিয়ে আবার চেষ্টা করুন।`);}
  }
  if(cmd==='generate'){
   await i.deferReply({ephemeral:true});const id=i.options.getInteger('id'),v=db.prepare('SELECT * FROM videos WHERE id=?').get(id);if(!v)return reply(i,'Video not found.');
   const meta=await generateMetadata(v.topic || v.original_name,'YouTube Shorts');
   db.prepare('UPDATE videos SET title=?,description=?,hashtags=? WHERE id=?').run(meta.title,meta.description,JSON.stringify(meta.hashtags),id);
   log('info',`AI metadata generated for #${id}`,id);
   return reply(i,`**Video #${id} — AI preview**\n**Title:** ${meta.title}\n**Description:** ${meta.description}\n**Hashtags:** ${meta.hashtags.map(x=>'#'+x).join(' ')}\n\nUse /schedule to set its upload time.`);
  }
  if(cmd==='schedule'){
   const id=i.options.getInteger('id'),date=parseDhakaDate(i.options.getString('when'));
   const v=db.prepare('SELECT * FROM videos WHERE id=?').get(id);if(!v)return reply(i,'Video not found.');if(!v.title||!v.description)return reply(i,'Run /generate first.');
   db.prepare("UPDATE videos SET scheduled_at=?,status='scheduled' WHERE id=?").run(date.toISOString(),id);log('info',`Video #${id} scheduled for ${date.toISOString()}`,id);return reply(i,`♡ Video #${id} scheduled for ${niceDate(date.toISOString())} Bangladesh time.`);
  }
  if(cmd==='queue'){
   const rows=db.prepare("SELECT * FROM videos WHERE status NOT IN ('published','removed') ORDER BY COALESCE(scheduled_at,'9999') LIMIT 15").all();if(!rows.length)return reply(i,'Queue is empty.');
   return reply(i,rows.map(v=>`**#${v.id}** ${v.original_name}\nStatus: ${v.status}\nTime: ${niceDate(v.scheduled_at)}\nTitle: ${v.title||'Not generated'}`).join('\n\n'));
  }
  if(cmd==='publish'){
   await i.deferReply({ephemeral:true});const id=i.options.getInteger('id');const v=db.prepare('SELECT * FROM videos WHERE id=?').get(id);if(!v)return reply(i,'Video not found.');
   const result=await publishVideo(id);return reply(i,result.map(x=>`${x.ok?'✅':'❌'} ${x.platform}: ${x.ok?(x.url||'Published'):x.error}`).join('\n'));
  }
  if(cmd==='views'){
   await i.deferReply({ephemeral:true});const id=i.options.getInteger('id');const v=db.prepare('SELECT * FROM videos WHERE id=?').get(id);if(!v)return reply(i,'Video not found.');
   const result=JSON.parse(v.result||'[]').find(x=>x.platform==='youtube'&&x.ok&&x.videoId);if(!result)return reply(i,'এই ভিডিওটির YouTube publish result পাওয়া যায়নি। আগে সফলভাবে publish হতে হবে।');
   const s=await youtube.getVideoStats(result.videoId);return reply(i,`📊 **${s.title}**\n👁️ Views: **${s.views.toLocaleString('en-US')}**\n👍 Likes: **${s.likes.toLocaleString('en-US')}**\n💬 Comments: **${s.comments.toLocaleString('en-US')}**\n🔒 Privacy: ${s.privacy}\n${s.url}`);
  }
  if(cmd==='stats'){
   await i.deferReply({ephemeral:true});const s=await youtube.getChannelStats();return reply(i,`📺 **${s.title}**\n👥 Subscribers: **${s.subscribers.toLocaleString('en-US')}**\n👁️ Total views: **${s.views.toLocaleString('en-US')}**\n🎬 Videos: **${s.videos.toLocaleString('en-US')}**\n${s.url}`);
  }
  if(cmd==='reminder')return reply(i,'☀️ Daily reminder is scheduled for **09:00 AM Bangladesh time (Asia/Dhaka)**. The bot will DM you every day. Keep DMs open for this server.');
  if(cmd==='pause'||cmd==='resume'){
   paused=cmd==='pause';db.prepare("INSERT INTO settings(key,value) VALUES('paused',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(paused));log('info',`Scheduler ${paused?'paused':'resumed'}`);return reply(i,`Scheduler ${paused?'paused':'resumed'} ♡`);
  }
  if(cmd==='status')return reply(i,`**System:** Online\n**Scheduler:** ${paused?'Paused':'Running'}\n**Daily reminder:** 09:00 Asia/Dhaka\n**Timezone:** ${config.timezone}\n**YouTube:** ${config.youtube.refreshToken?'OAuth configured':'Not connected'}\n**AI:** ${config.openaiKey?'Configured':'Not configured'}`);
  if(cmd==='logs'){
   const rows=db.prepare('SELECT * FROM logs ORDER BY id DESC LIMIT 10').all();return reply(i,rows.map(x=>`[${x.level}] ${x.created_at} — ${x.message}`).join('\n')||'No logs yet.');
  }
  if(cmd==='removevideo'){
   const id=i.options.getInteger('id');const v=db.prepare("SELECT * FROM videos WHERE id=? AND status IN ('draft','scheduled')").get(id);if(!v)return reply(i,'Draft/scheduled video not found.');
   db.prepare("UPDATE videos SET status='removed' WHERE id=?").run(id);try{fs.unlinkSync(v.filename)}catch{}log('info',`Video #${id} removed`,id);return reply(i,`Video #${id} removed.`);
  }
  if(cmd==='settings')return reply(i,`**Settings**\nPlatform: YouTube Shorts only\nTimezone: ${config.timezone}\nDaily DM reminder: 09:00\nUpload time: Set separately for every video\nAI metadata: Automatic\nAuto scheduling: Enabled after AI generation\nYouTube privacy: ${config.youtube.privacy}\nMax attachment: ${config.maxUploadMb} MB`);
 }catch(e){console.error(e);log('error',e.stack||e.message);return reply(i,`❌ Error: ${e.message}`)}
});
// Send a daily reminder at 09:00 in Bangladesh time.
cron.schedule('0 9 * * *',dmReminder,{timezone:config.timezone});
// Check scheduled videos every minute. Only claim each row once to prevent duplicate publishing.
cron.schedule('* * * * *',async()=>{
 if(paused)return;
 const due=db.prepare("SELECT id FROM videos WHERE status='scheduled' AND scheduled_at<=? ORDER BY scheduled_at LIMIT 3").all(new Date().toISOString());
 for(const row of due){
  const claim=db.prepare("UPDATE videos SET status='publishing' WHERE id=? AND status='scheduled'").run(row.id);
  if(!claim.changes)continue;
  try{await publishVideo(row.id)}catch(e){db.prepare("UPDATE videos SET status='failed' WHERE id=?").run(row.id);log('error',`Scheduled publish failed for #${row.id}: ${e.message}`,row.id)}
 }
},{timezone:config.timezone});
client.login(config.token);
