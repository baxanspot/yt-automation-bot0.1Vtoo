const OpenAI = require('openai');
const config = require('./config');
async function generateMetadata(topic, platformList='YouTube Shorts, Instagram Reels, TikTok') {
  if (!config.openaiKey) throw new Error('OPENAI_API_KEY is not configured.');
  const ai = new OpenAI({apiKey:config.openaiKey});
  const response = await ai.chat.completions.create({
    model:config.openaiModel,
    response_format:{type:'json_object'},
    messages:[
      {role:'system',content:'You are a short-form video social media copywriter. Return JSON only with keys title, description, hashtags. Be truthful to the supplied topic; do not invent claims. Make platform-safe concise copy.'},
      {role:'user',content:`Create metadata for this short video topic: ${topic}\nPlatforms: ${platformList}\nReturn title (max 100 chars), description (2-4 short sentences), hashtags (array of 4-8 strings).`}
    ], temperature:0.7
  });
  const data = JSON.parse(response.choices[0].message.content);
  if (!data.title || !data.description) throw new Error('AI returned incomplete metadata.');
  return {title:String(data.title).slice(0,100), description:String(data.description), hashtags:Array.isArray(data.hashtags)?data.hashtags.map(x=>String(x).replace(/^#/,'')).slice(0,8):[]};
}
module.exports={generateMetadata};
