const {db,log}=require('./db');
const youtube=require('./providers/youtube');

async function publishVideo(videoId) {
 const video=db.prepare('SELECT * FROM videos WHERE id=?').get(videoId);
 if(!video) throw new Error('Video not found.');
 if(!video.title || !video.description) throw new Error('AI metadata is missing; the video cannot be published.');
 try {
  const result=await youtube.publish(video,{title:video.title,description:video.description,hashtags:JSON.parse(video.hashtags||'[]')});
  const results=[{platform:'youtube',ok:true,...result}];
  log('success',`YouTube published: ${JSON.stringify(result)}`,video.id);
  db.prepare('UPDATE videos SET status=?,published_at=?,result=? WHERE id=?').run('published',new Date().toISOString(),JSON.stringify(results),video.id);
  return results;
 } catch(e) {
  const results=[{platform:'youtube',ok:false,error:e.message}];
  db.prepare('UPDATE videos SET status=?,result=? WHERE id=?').run('failed',JSON.stringify(results),video.id);
  log('error',`YouTube publish failed: ${e.message}`,video.id);
  throw e;
 }
}
module.exports={publishVideo};
