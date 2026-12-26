import React,{useState as state,useEffect} from 'react'
import {defaults} from './data'
import {CityPhoto} from './Catalog'
import './admin.scss'

const tabs={inbox:'Заявки',home:'Главная',contacts:'Контакты',socials:'Соцсети',countries:'Страны и цены',checklist:'Пакет документов',services:'Услуги',business:'Бизнес',complex:'Сложные визы',trust:'Доверие',programs:'Программы',jobs:'Вакансии',documents:'Документы',reviews:'Отзывы',faq:'Вопросы',settings:'Почта и вход'}
const labels={name:'Название',price:'Цена с валютой',title:'Заголовок',phone:'Телефон',address:'Адрес',mapUrl:'Карта',intro:'Описание',promise:'Гарантия',terms:'Сроки',russia:'Визы для россиян',business:'Для бизнеса',trust:'Почему нам доверяют',reviewNote:'Примечание к отзывам',text:'Текст',note:'Особенности подачи и сроки',checklist:'Документы страны (пусто — общий пакет)',city:'Город',pay:'Оплата',summary:'Описание',details:'Условия',action:'Текст кнопки WhatsApp',message:'Сообщение WhatsApp (пусто — форма сайта)',included:'Состав пакета',label:'Соцсеть',href:'Ссылка HTTPS'}
const statuses=['Новая','В работе','Завершена','Отказ']
const fields=form=>Object.fromEntries(new FormData(form))
const date=s=>new Date(s).toLocaleString('ru-RU')
async function api(action,body){
  const res=await fetch('/api/leads?action='+action,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  const result=await res.json().catch(()=>({}))
  if(!res.ok) throw Object.assign(new Error(result.error||(res.status===429?'Слишком много запросов. Попробуйте через 15 минут.':'Сервер недоступен.')),{status:res.status})
  return result
}
function csv(rows){
  const table=[['Дата','Имя','Телефон','Тема','Детали','Статус','Заметка','Почта'],...rows.map(r=>[date(r.created),r.name,r.phone,r.topic,r.details,r.status,r.note,r.mail])]
  const text=table.map(row=>row.map(s=>'"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"').join(';')).join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}))
  link.download='open-visa.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function Inbox({rows,run,refresh}){
  const [filter,set]=state(''),[q,search]=state('')
  const list=rows.filter(r=>(!filter||r.status===filter)&&[r.name,r.topic,r.phone,r.details,r.note].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return <>
    <div className="tools">{['',...statuses].map(s=><button key={s} aria-pressed={s===filter} onClick={()=>set(s)}>{s||'Все'} · {rows.filter(r=>!s||r.status===s).length}</button>)}</div>
    <div className="tools"><input type="search" placeholder="Имя, телефон или тема" value={q} onChange={e=>search(e.target.value)}/><button onClick={refresh}>Обновить</button><button onClick={()=>csv(list)}>Скачать CSV</button></div>
    {!list.length&&<p>Заявок нет</p>}
    {list.map(r=><article key={r.id}>
      <small>{date(r.created)} · Почта — {r.mail}</small><h3>{r.topic}</h3>
      <b>{r.name} <a href={'tel:'+r.phone}>{r.phone}</a></b><p>{r.details}</p>
      <form onSubmit={e=>{e.preventDefault();run('update',{id:r.id,...fields(e.currentTarget)})}}>
        <label>Заметка<textarea name="note" defaultValue={r.note} maxLength={3000}/></label>
        <div className="tools"><select name="status" defaultValue={r.status}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
          <button className="primary">Сохранить</button>
          <button type="button" onClick={()=>{if(confirm('Отправить уведомление на почту?'))run('retry',{id:r.id})}}>Отправить на почту</button>
          <button type="button" className="danger" onClick={()=>{if(confirm('Удалить заявку безвозвратно?'))run('delete',{id:r.id})}}>Удалить</button></div>
      </form>
    </article>)}
  </>
}
function Field({id,value,label,change}){
  if(id==='popular')return <label><input type="checkbox" checked={value} onChange={e=>change(e.target.checked)}/> Популярная страна</label>
  if(id==='photo')return <label>Фото<div className="pic"><CityPhoto photo={value}/></div><select value={value} onChange={e=>change(+e.target.value)}>{defaults.countries.map(c=><option key={c.photo} value={c.photo}>{c.name}</option>)}</select></label>
  if(id==='region')return <label>Регион<select value={value} onChange={e=>change(e.target.value)}>{['Азия','Европа','Америка','Другие'].map(r=><option key={r}>{r}</option>)}</select></label>
  const lines=Array.isArray(value)
  return <label>{label||labels[id]||'Текст'}{lines?' · по одному пункту на строку':''}
    <textarea rows={lines?5:2} value={lines?value.join('\n'):value} onChange={e=>change(lines?e.target.value.split('\n'):e.target.value)}/></label>
}
function Editor({tab,items,set}){
  const [q,search]=state(''),[active,select]=state(0)
  const sample=defaults[tab][0],single=['home','contacts'].includes(tab)
  const blank=v=>Array.isArray(v)?[]:typeof v==='string'?'':typeof v==='boolean'?false:0
  const empty=typeof sample==='string'?'':Array.isArray(sample)?sample.map(blank):Object.fromEntries(Object.entries(sample).map(([k,v])=>[k,k==='region'?'Европа':blank(v)]))
  const row=items[active]
  const edit=next=>set(items.map((r,i)=>i===active?next:r))
  function move(index){const a=items.slice();a.splice(index,0,...a.splice(active,1));set(a);select(index)}
  return <div className={single?'':'editor'}>
    {!single&&<div><input type="search" placeholder="Поиск" value={q} onChange={e=>search(e.target.value)}/>
      <button className="primary" onClick={()=>{search('');select(items.length);set([...items,empty])}}>+ Добавить</button>
      <div className="picker">{items.map((r,i)=>{
        const label=typeof r==='string'?r:r.name||r.title||r.label||r[0]||''
        return label.toLowerCase().includes(q.toLowerCase())&&<button key={i} aria-pressed={i===active} onClick={()=>select(i)}>{label||'Новая запись'}</button>
      })}</div>
    </div>}
    {row!==undefined&&<article>
      {!single&&<div className="tools"><button disabled={!active} onClick={()=>move(active-1)}>↑ Выше</button><button disabled={active===items.length-1} onClick={()=>move(active+1)}>↓ Ниже</button>
        <button className="danger" onClick={()=>{if(confirm('Убрать запись?')){set(items.filter((_,i)=>i!==active));select(0)}}}>Удалить</button></div>}
      {typeof row==='string'?<Field value={row} change={edit}/>:Array.isArray(row)?row.map((v,i)=><Field key={i} label={(tab==='reviews'?['Имя','Страна','Отзыв']:['Вопрос','Ответ'])[i]} value={v} change={s=>edit(row.map((x,j)=>j===i?s:x))}/>):Object.keys(sample).map(k=><Field id={k} key={k} value={row[k]??empty[k]} change={s=>edit({...row,[k]:s})}/>)}
    </article>}
  </div>
}
function Settings({data,run}){
  return <>
    <article><h3>Gmail · {data.configured?'Настроено':'Не подключено'}</h3>
      <p>Заявки сохраняются независимо от почты. Включите двухэтапную аутентификацию и создайте <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">пароль приложения Google</a>.</p>
      <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;run('smtp',fields(form)).then(ok=>{if(ok)form.elements.pass.value=''})}}>
        <label>Отправитель<input name="user" required type="email" defaultValue={data.user}/></label>
        <label>Получатель<input name="to" required type="email" defaultValue={data.to}/></label>
        <label>Пароль приложения<input required name="pass" type="password" autoComplete="new-password"/></label>
        <button className="primary">Проверить и сохранить</button>
      </form>
    </article>
    <article><h3>Сменить пароль администратора</h3>
      <form onSubmit={e=>{e.preventDefault();run('password',fields(e.currentTarget))}}>
        <label>Текущий пароль<input type="password" name="current" required/></label>
        <label>Новый пароль · от 12 символов<input type="password" name="password" minLength={12} maxLength={256} required autoComplete="new-password"/></label>
        <button className="primary">Сменить пароль и выйти</button>
      </form>
    </article>
  </>
}
export default function Admin(){
  const [data,set]=state(null),[busy,wait]=state(true),[msg,say]=state(''),[dirty,mark]=state(false),[tab,go]=state('inbox')
  useEffect(()=>{run('dashboard');document.title='OPEN VISA · Управление'},[])
  useEffect(()=>{
    const warn=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty])
  async function run(action,body){
    wait(true);say('')
    try{
      const result=await api(action,body)
      if(action==='login'||action==='dashboard'){
        const next=action==='login'?await api('dashboard'):result
        set(dirty&&data?{...data,locked:false,rows:next.rows}:next)
      }else if(action==='logout'||action==='password'){mark(false);set(null);go('inbox')}
      else if(action==='publish'){mark(false);set({...data,content:body.content,version:result.version});say('Изменения опубликованы')}
      else if(action==='smtp'){set({...data,configured:true,user:body.user,to:body.to});say('Подключение проверено')}
      else {set({...data,rows:result.rows});say(result.mail||'Сохранено')}
      return true
    }catch(e){
      if(e.status===401){if(data&&dirty) set({...data,locked:true});else set(null)}
      say(action==='dashboard'&&e.status===401?'':e.message)
    }finally{wait(false)}
  }
  function publish(){
    const content=structuredClone(data.content)
    for(const group of ['countries','programs','jobs'])for(const row of content[group])for(const key of ['details','included','checklist'])if(row[key])row[key]=row[key].map(s=>s.trim()).filter(Boolean)
    run('publish',{content,version:data.version})
  }
  const login=!data||data.locked
  return <main className="admin"><fieldset disabled={busy}>
    {login?<article className="signin"><a href="/">OPEN VISA</a><h2>Вход в админку</h2>
      <form onSubmit={e=>{e.preventDefault();run('login',fields(e.currentTarget))}}>
        <label>Пароль<input type="password" name="password" required autoComplete="current-password"/></label><button className="primary">Войти</button>
      </form>
      <label>Или выберите локальный файл доступа (.env.local)
        <input type="file" onChange={async e=>{
          const file=e.target.files[0];if(!file)return
          const s=await file.text(),key=k=>s.split(/\r?\n/).find(l=>l.startsWith(k+'='))?.slice(k.length+1)
          if(key('ADMIN_PASSWORD'))run('login',{password:key('ADMIN_PASSWORD'),user:key('SMTP_USER'),to:key('MAIL_TO')})
          else say('Файл не содержит ADMIN_PASSWORD')
        }}/></label>
    </article>:<>
      <div className="tools bar"><a href="/" target="_blank">OPEN VISA ↗</a>
        <button disabled={!dirty} className="primary" onClick={publish}>Опубликовать{dirty?' *':''}</button>
        <button onClick={()=>{if(!dirty||confirm('Выйти без публикации?'))run('logout',{})}}>Выйти</button>
      </div>
      <div className="layout"><aside>{Object.entries(tabs).map(([k,v])=><button key={k} aria-pressed={tab===k} onClick={()=>{go(k);say('')}}>{v}</button>)}</aside>
        <div><h2>{tabs[tab]}</h2>
          {tab==='inbox'?<Inbox rows={data.rows} run={run} refresh={()=>run('dashboard')}/>:tab==='settings'?<Settings data={data} run={run}/>:<Editor key={tab} tab={tab} items={data.content[tab]} set={rows=>{mark(true);say('');set({...data,content:{...data.content,[tab]:rows}})}}/>}
        </div>
      </div>
    </>}
    {(msg||busy)&&<div className="notice" role="status">{busy?'Загрузка…':msg}</div>}
  </fieldset></main>
}