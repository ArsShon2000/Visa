import dotenv from 'dotenv'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import nodemailer from 'nodemailer'
import { get, put } from '@vercel/blob'
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { defaults } from '../src/data.js'

const env=process.env
if(!env.VERCEL) dotenv.config({path:['.env.local','.env'],quiet:true})
const app=express()
app.disable('x-powered-by')
if (env.VERCEL) app.set('trust proxy',1)
else if(env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(env.TRUST_PROXY_HOPS))
const sha=s=>createHash('sha256').update(s).digest('hex')
const secret=()=>randomBytes(32).toString('base64url')
const local=env.VISA_DATA_DIR || join(homedir(),'.open-visa')
const initial='39ff8da65f55978f45093faf9f027cb849fbc9c9fb1a1f546d6fabb4978cdeee'
const pathFor=key=>'visa-'+(env.VERCEL_ENV || 'local')+'-'+key+'.json'
function fail(status,message){throw Object.assign(new Error(message),{publicStatus:status})}
function disk(key) {
  try {
    const raw=readFileSync(join(local,pathFor(key)),'utf8')
    return {data:JSON.parse(raw),etag:sha(raw)}
  } catch(e){if(e.code!=='ENOENT') throw e;return {data:null,etag:null}}
}
async function read(key){
  if(!env.VERCEL) return disk(key)
  const result=await get(pathFor(key),{access:'private',useCache:false})
  if(!result) return {data:null,etag:null}
  return {data:await new Response(result.stream).json(),etag:result.blob.etag}
}
async function save(key,data,etag) {
  const raw=JSON.stringify(data)
  if(!env.VERCEL){
    mkdirSync(local,{recursive:true,mode:0o700})
    if(disk(key).etag!==etag) fail(409,'Данные изменились. Обновите страницу.')
    const path=join(local,pathFor(key))
    writeFileSync(path+'.tmp',raw,{mode:0o600})
    renameSync(path+'.tmp',path)
    return sha(raw)
  }
  try {
    const saved=await put(pathFor(key),raw,{access:'private',contentType:'application/json',addRandomSuffix:false,
      ...(etag?{ifMatch:etag,allowOverwrite:true}:{allowOverwrite:false})})
    return saved.etag
  } catch(e){
    if(/Precondition|already exists|condition failed/i.test(e.name+' '+e.message)) fail(409,'Данные изменились. Обновите страницу.')
    throw e
  }
}
async function inbox(change){
  for(let i=0;i<5;i++){
    const {data=[],etag}=await read('leads')
    const rows=data||[]
    change(rows)
    try {await save('leads',rows,etag);return rows}
    catch(e){if(e.publicStatus!==409||i===4)throw e}
  }
}
const email=s=>typeof s==='string' && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(s) && s.length<180
function transport({user,pass}){
  const port=Number(env.SMTP_PORT||465)
  return nodemailer.createTransport({host:env.SMTP_HOST||'smtp.gmail.com',port,secure:port===465,requireTLS:true,
    auth:{user,pass},connectionTimeout:6500,greetingTimeout:6500,socketTimeout:10000})
}
function mailSettings(auth){
  return {user:auth?.user||env.SMTP_USER,to:auth?.to||env.MAIL_TO,pass:auth?.pass||env.SMTP_PASS}
}
async function notify(row,config){
  const {user,pass,to}=config
  if(!user||!pass||!to)return 'Не настроена'
  try{
    const result=await transport(config).sendMail({
      from:env.MAIL_FROM||user,to,subject:'OPEN VISA — '+row.topic,
      text:[row.topic,'Телефон: '+row.phone,'Имя: '+(row.name||'—'),row.details].join('\n')
    })
    return result.accepted.length?'Отправлено':'Ошибка'
  }catch{return 'Ошибка'}
}
const loginLimit=rateLimit({windowMs:900000,limit:8})
const formLimit=rateLimit({windowMs:900000,limit:8})
app.use('/api/leads',(req,res,next)=>{
  res.set('Cache-Control','private, no-store')
  if(req.method==='POST'){
    if(!req.is('application/json') || req.get('sec-fetch-site')==='cross-site')return res.sendStatus(403)
    if(!req.query.action)return formLimit(req,res,next)
    if(req.query.action==='login')return loginLimit(req,res,next)
  }
  next()
},express.json({limit:'450kb'}))

app.post('/api/leads',async(req,res,next)=>{
  if(req.query.action)return next()
  const {phone,name='',topic,details='',consent,website}=req.body||{}
  if(website||consent!==true||typeof phone!=='string'||!/^\+?[\d ()-]{7,30}$/.test(phone)||
     !/^\d{7,15}$/.test(phone.replace(/\D/g,''))||
     typeof topic!=='string'||!topic.trim()||topic.length>130||/[\r\n]/.test(topic)||
     typeof name!=='string'||name.length>80||/[\r\n]/.test(name)||
     typeof details!=='string'||details.length>1500)return res.sendStatus(400)
  const row={id:randomUUID(),created:new Date().toISOString(),phone,name,topic,details,consent,status:'Новая',note:'',mail:'Ожидает'}
  await inbox(rows=>rows.unshift(row))
  try{
    const mail=await notify(row,mailSettings((await read('auth')).data))
    await inbox(rows=>{const found=rows.find(r=>r.id===row.id);if(found)found.mail=mail})
  }catch{ /* The original request is already in the inbox. */ }
  res.json({ok:true})
})

function validContent(content){
  const matches=(v,t)=>Array.isArray(t)? Array.isArray(v)&&v.length<=100&&
    (t.length?v.length===t.length&&t.every((item,i)=>matches(v[i],item)):v.every(s=>matches(s,''))) :
    typeof t==='string'?typeof v==='string'&&v.length<=4000:
    typeof t==='number'?Number.isInteger(v)&&v>=0&&v<=39:typeof v==='boolean'
  if(!content||typeof content!=='object'||Object.keys(content).length!==Object.keys(defaults).length)return false
  for(const [key,samples] of Object.entries(defaults)){
    const rows=content[key], sample=samples[0]
    if(!Array.isArray(rows)||rows.length>300||(['home','contacts'].includes(key)&&rows.length!==1))return false
    if(!rows.every(row=>{
      if(typeof sample==='string'||Array.isArray(sample))return matches(row,sample)
      if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!Object.hasOwn(sample,k)))return false
      return Object.entries(sample).every(([k,v])=>{
        if(key==='programs'&&['message','action','included'].includes(k)&&row[k]===undefined)return true
        if(['mapUrl','href'].includes(k)&&!/^https:\/\/[^\s]+$/i.test(row[k]))return false
        if(k==='phone'&&!/^\+?[\d ()-]{7,30}$/.test(row[k]))return false
        if(['title','name'].includes(k)&&(!row[k]?.trim()||row[k].length>110||/[\r\n]/.test(row[k])))return false
        return matches(row[k],k==='details'||k==='included'?[]:v)
      })
    }))return false
  }
  return new Set(content.countries.map(c=>c.name)).size===content.countries.length
}
const ttl=8*60*60*1000
const derive=(password,salt)=>scryptSync(password,salt,32).toString('hex')
const equal=(a,b)=>timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))
function check(auth,password){
  if(typeof password!=='string'||password.length>256)return false
  if(auth.hash)return equal(derive(password,auth.salt),auth.hash)
  const hash=env.ADMIN_PASSWORD?sha(env.ADMIN_PASSWORD):env.VERCEL_ENV==='production'?initial:null
  return hash && equal(sha(password),hash)
}
app.all('/api/leads',async(req,res)=>{
  const action=req.query.action,b=req.body||{}
  if(req.method==='GET'&&action==='content')return res.json((await read('content')).data||{})
  if(req.method!=='POST'&&!(req.method==='GET'&&action==='dashboard'))return res.sendStatus(405)
  const {data,etag}=await read('auth'),auth=data||{}
  const cookie={httpOnly:true,secure:!!env.VERCEL||req.secure,sameSite:'strict',path:'/api/leads'}
  if(action==='login'){
    if(!check(auth,b.password))fail(401,'Проверьте пароль.')
    const token=secret()
    auth.session=sha(token)
    auth.until=Date.now()+ttl
    if(!auth.user&&email(b.user)&&email(b.to)){auth.user=b.user;auth.to=b.to}
    await save('auth',auth,etag)
    res.cookie('visa_session',token,{...cookie,maxAge:ttl})
    return res.json({ok:true})
  }
  const token=req.get('cookie')?.match(/(?:^|; *)visa_session=([\w-]+)/)?.[1]
  if(!token||!auth.session||!equal(sha(token),auth.session)||auth.until<=Date.now())fail(401,'Войдите снова.')
  if(action==='dashboard'){
    const [content,leads]=await Promise.all([read('content'),read('leads')])
    const {user,to,pass}=mailSettings(auth)
    return res.json({content:content.data||defaults,version:content.etag,rows:leads.data||[],user,to,configured:!!(user&&to&&pass)})
  }
  if(action==='publish'){
    if(!validContent(b.content))fail(400,'Проверьте поля, названия стран, телефон и HTTPS-ссылки.')
    return res.json({version:await save('content',b.content,b.version)})
  }
  if(['update','delete','retry'].includes(action)){
    let mail
    if(action==='retry'){
      const row=(await read('leads')).data?.find(r=>r.id===b.id)
      if(!row)fail(404,'Заявка не найдена.')
      mail=await notify(row,mailSettings(auth))
    }
    const rows=await inbox(list=>{
      const i=list.findIndex(r=>r.id===b.id)
      if(i<0)fail(404,'Заявка не найдена.')
      if(action==='delete')list.splice(i,1)
      else if(action==='retry')list[i].mail=mail
      else {
        if(!['Новая','В работе','Завершена','Отказ'].includes(b.status)||typeof b.note!=='string'||b.note.length>3000)fail(400,'Проверьте статус и заметку.')
        Object.assign(list[i],{status:b.status,note:b.note})
      }
    })
    return res.json({rows,mail})
  }
  if(action==='smtp'){
    const pass=b.pass?.replace(/\s/g,'')
    if(!email(b.user)||!email(b.to)||!pass||pass.length!==16)fail(400,'Укажите адреса и 16-значный пароль приложения Gmail.')
    try{await transport({user:b.user,pass}).verify()}catch{fail(400,'Нет соединения с Gmail или неверный пароль приложения. Настройки не изменены.')}
    Object.assign(auth,{user:b.user,pass,to:b.to})
  }else if(action==='logout'||action==='password'){
    if(action==='password'){
      if(!check(auth,b.current)||typeof b.password!=='string'||b.password.length<12||b.password.length>256)fail(400,'Проверьте текущий пароль и длину нового пароля.')
      auth.salt=secret()
      auth.hash=derive(b.password,auth.salt)
    }
    delete auth.session
    res.clearCookie('visa_session',cookie)
  }else return res.sendStatus(404)
  await save('auth',auth,etag)
  res.json({ok:true})
})
app.use('/api',(_req,res)=>res.sendStatus(404))
app.use('/api',(err,req,res,next)=>{
  if(!err.publicStatus)console.error('API',err.name,err.code)
  res.status(err.publicStatus||err.status||503).json({error:err.publicStatus?err.message:'Ошибка сервера. Повторите попытку.'})
})
export default app
