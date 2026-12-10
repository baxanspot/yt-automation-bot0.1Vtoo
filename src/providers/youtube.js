const fs = require('node:fs');
const {google} = require('googleapis');
const config = require('../config');
function getClient(){
  const c=config.youtube;
  if (!c.clientId || !c.clientSecret || !c.refreshToken) throw new Error('YouTube OAuth is not configured. Add YT_CLIENT_ID, YT_CLIENT_SECRET and YT_REFRESH_TOKEN.');
  const auth=new google.auth.OAuth2(c.clientId,c.clientSecret,c.redirectUri);
  auth.setCredentials({refresh_token:c.refreshToken});
  return google.youtube({version:'v3',auth});
}
async function publish(video, metadata) {
  const youtube=getClient();
  const hashtags=(metadata.hashtags||[]).map(x=>'#'+x.replace(/^#/,'')).join(' ');
  const description=[metadata.description,hashtags].filter(Boolean).join('\n\n');
  const result=await youtube.videos.insert({
    part:['snippet','status'],
    requestBody:{snippet:{title:metadata.title,description,categoryId:'22'},status:{privacyStatus:config.youtube.privacy,selfDeclaredMadeForKids:false}},
    media:{body:fs.createReadStream(video.filename)}
  });
  return {platform:'youtube',videoId:result.data.id,url:`https://www.youtube.com/watch?v=${result.data.id}`};
}
async function getVideoStats(videoId){
  const youtube=getClient();
  const r=await youtube.videos.list({part:['snippet','statistics','status'],id:[videoId]});
  const v=r.data.items?.[0];
  if(!v) throw new Error('Video stats unavailable. It may be private, deleted, or not indexed yet.');
  return {id:v.id,title:v.snippet?.title||'Untitled',views:Number(v.statistics?.viewCount||0),likes:Number(v.statistics?.likeCount||0),comments:Number(v.statistics?.commentCount||0),privacy:v.status?.privacyStatus||'unknown',url:`https://www.youtube.com/watch?v=${v.id}`};
}
async function getChannelStats(){
  const youtube=getClient();
  const r=await youtube.channels.list({part:['snippet','statistics'],mine:true});
  const c=r.data.items?.[0];
  if(!c) throw new Error('No YouTube channel found for this OAuth account.');
  return {title:c.snippet?.title||'YouTube channel',subscribers:Number(c.statistics?.subscriberCount||0),views:Number(c.statistics?.viewCount||0),videos:Number(c.statistics?.videoCount||0),url:`https://www.youtube.com/channel/${c.id}`};
}
module.exports={publish,getVideoStats,getChannelStats};
