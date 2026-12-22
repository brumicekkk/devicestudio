// One atomic command per request. No sessions are held in a serverless instance.
import {createHash,createHmac,randomBytes} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const valid=x=>typeof x==='string'&&/^[a-f0-9]{48}$/.test(x);
const script=`
local k=KEYS[1]
local op,token,invite,model,stamp,after,mid,packet=unpack(ARGV)
local now=tonumber(stamp)
if op=='create' then
 if redis.call('exists',k)==1 then return {'collision'} end
 redis.call('hset',k,'host',token,'invite',invite,'n','0','expires',now+86400000)
 redis.call('expire',k,86400)
end
local host=redis.call('hget',k,'host')
if not host then return {'expired'} end
local guest=redis.call('hget',k,'guest')
local who='a'
local other='b'
if token~=host then
 if op=='join' and not guest and invite~='' and redis.call('hget',k,'invite')==invite then
  guest=token
  redis.call('hset',k,'guest',token)
  redis.call('hdel',k,'invite')
 end
 if not guest or guest~=token then return {'denied'} end
 who='b'
 other='a'
end
if op=='close' then redis.call('del',k) return {'closed'} end
local count=tonumber(redis.call('hget',k,'n'))
local last=tonumber(redis.call('hget',k,who..'time') or '0')
if now-last>=4000 or op=='join' or op=='create' or op=='post' or op=='model' then
 redis.call('hset',k,who..'time',stamp)
end
if op=='create' or op=='join' or op=='model' then redis.call('hset',k,who..'model',model) end
if op=='post' and not redis.call('hget',k,who..mid) then
 local prev=tonumber(redis.call('hget',k,who..'post') or '0')
 if now-prev<100 then return {'slow'} end
 count=redis.call('hincrby',k,'n',1)
 local ref=who..mid
 redis.call('hset',k,ref,'1',who..'post',stamp,'r'..count,ref,'m'..count,who..stamp..packet)
 if count>100 then
  local drop=count-100
  local old=redis.call('hget',k,'r'..drop)
  if old then redis.call('hdel',k,old,'r'..drop,'m'..drop) end
 end
end
local since=math.max(count-100,tonumber(after))
local result={'ok',who,redis.call('hget',k,other..'model') or '-',redis.call('hget',k,other..'time') or '0',tostring(count),redis.call('hget',k,'expires'),redis.call('hget',k,who..'model')}
if count>since then
 local fields={}
 for i=since+1,count do table.insert(fields,'m'..i) end
 local rows=redis.call('hmget',k,unpack(fields))
 for i=1,#rows do table.insert(result,rows[i]) end
end
return result`;
const limit=`local n=redis.call('incr',KEYS[1]) if n==1 then redis.call('expire',KEYS[1],60) end return n`;
async function redis(args){
 const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL;
 const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
 if(!url||!token)throw Error('setup');
 const r=await fetch(url.replace(/\/$/,''),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error('redis');
 const data=await r.json();if(data.error)throw Error('redis');return data.result;
}
function ice(){
 const list=[{urls:process.env.STUN_URL||'stun:stun.l.google.com:19302'}];
 if(process.env.TURN_URL&&process.env.TURN_SECRET){
  const username=Math.floor(Date.now()/1000+3600)+':'+randomBytes(8).toString('hex');
  list.push({urls:process.env.TURN_URL.split(',').map(s=>s.trim()),username,credential:createHmac('sha1',process.env.TURN_SECRET).update(username).digest('base64')});
 }
 return list
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const send=(status,code,data={})=>res.status(status).json({code,...data});
 if(req.method!=='POST')return send(405,'method');
 if(!/^application\/json\b/i.test(req.headers['content-type']||'')||req.headers['sec-fetch-site']==='cross-site')return send(403,'origin');
 if(Number(req.headers['content-length'])>29000)return send(413,'size');
 try{
  const {op,room,token,invite,model=0,since=0,mid='',packet=''}=req.body||{};
  if(!['create','join','sync','post','close','model','ice'].includes(op)||!valid(room)||!valid(token)||!Number.isInteger(model)||model<0||model>4||!Number.isSafeInteger(since)||since<0)return send(400,'bad');
  if(['join','create'].includes(op)&&!valid(invite))return send(400,'bad');
  if(op==='post'&&(!valid(mid)||typeof packet!=='string'||!/^[A-Za-z0-9+/=]{40,24576}$/.test(packet)))return send(400,'bad');
  const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'local').split(',')[0];
  const bucket=op==='create'||op==='join'?'start':'normal';
  const [hits,result]=await (async()=>{
   const hits=await redis(['EVAL',limit,'1','ds8:rate:'+bucket+':'+hash(ip).slice(0,24)]);
   if(hits>(bucket==='start'?15:250))return [hits,['slow']];
   return [hits,await redis(['EVAL',script,'1','ds8:room:'+room,op,hash(token),valid(invite)?hash(invite):'',String(model),String(Date.now()),String(since),op==='post'?mid:'',op==='post'?packet:''])];
  })();
  if(!Array.isArray(result))throw Error('redis');
  const [code,seat,peer,seen,count,expires,own,...rows]=result;
  if(code!=='ok')return send(({closed:200,denied:403,slow:429,expired:410,collision:409})[code]||500,code);
  return send(200,'ok',{seat,model:+own,peer:peer==='-'?null:+peer,online:Date.now()-Number(seen)<22000,expires:+expires,now:Date.now(),count:+count,rows,...(op==='ice'?{ice:ice()}:{})});
 }catch(e){return send(503,e.message==='setup'?'setup':'service')}
}
