import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, ArrowUpRight, Banknote, Building2, Check, CircleUserRound, CreditCard,
  MapPin, Menu, Phone, Plus, X } from 'lucide-react'
import '@fontsource-variable/manrope'
import './styles.scss'
import Blocks from './Blocks'
import { home, applyContent, navigation, address, mapUrl, tel, phone, socials, programs, jobs, documents, reviews, faq } from './data'
import { Calculator, Catalog, CityPhoto } from './Catalog'
import Questionnaire from './Questionnaire'
import LeadDialog from './LeadDialog'

function Brand() {
  return <a className="brand" href="#home">
    <img src="/open-visa.svg" alt="" width="75" height="54"/>
    <span><b>OPEN</b> VISA<small>VISA AGENCY • OPENING THE WORLD</small></span>
  </a>
}

function Header() {
  const [menu, setMenu] = useState(false)
  return <header id="home">
    <div className="container header">
      <Brand/>
      <nav className={menu ? 'visible' : ''}>{navigation.map(([id, label]) =>
        <a key={id} href={'#'+id} onClick={()=>{
          setMenu(false)
          if (id === 'questionnaire') document.querySelector('#questionnaire details').open = true
        }}>{label}</a>)}</nav>
      <a className="phone" href={tel}><Phone size={18} fill="currentColor"/>{phone}</a>
      <button className="menu" aria-expanded={menu} aria-label="Меню" onClick={()=>setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
    </div>
  </header>
}

function Hero({ open }) {
  return <>
    <div className="hero">
      <div className="container">
        <a href={mapUrl} className="location"><MapPin size={18}/>{address}</a>
        <h1>{home.title}</h1>
        <strong className="promise">{home.promise}<br/>{home.terms}</strong>
        <p>{home.intro}</p>
        <button className="btn gold" onClick={()=>open({topic:'Получить консультацию'})}>Получить консультацию <ArrowRight/></button>
      </div>
    </div>
    <Calculator open={open}/>
  </>
}

function Program({ program, open }) {
  return <article className="program">
    <CityPhoto photo={program.photo}/>
    <div><h3>{program.title}</h3><p>{program.text}</p>
      {program.included?.length > 0 && <>
        <strong>Что входит в пакет</strong>
        <ul>{program.included.map(item => <li key={item}><Check size={18}/>{item}</li>)}</ul>
      </>}
      <div className="between">
        {program.message
          ? <a className="btn" href={'https://wa.me/' + tel.replace(/\D/g,'') + '?text=' + encodeURIComponent(program.message)} target="_blank" rel="noreferrer">{program.action} <ArrowUpRight/></a>
          : <button className="link" onClick={()=>open({topic:program.title})}>Оставить заявку <ArrowRight/></button>}
      </div>
    </div>
  </article>
}

function Services({ open }) {
  return <div className="tint">
    <section className="container section">
      <h2>Гостевые и учебные визы</h2>
      <div className="pair">{programs.map(item => <Program key={item.title} program={item} open={open}/>)}</div>
      <article className="russia" id="russia">
        <div><h3>Визы для граждан РФ в Казахстане</h3>
          <p>{home.russia}</p></div>
        <a className="btn gold" href={'https://wa.me/' + tel.replace(/\D/g, '') + '?text=' + encodeURIComponent('Здравствуйте! Хочу оставить заявку на оформление визы для гражданина РФ в Казахстане.')} target="_blank" rel="noreferrer">Оставить заявку <ArrowRight/></a>
      </article>
    </section>
  </div>
}

function Documents({ open }) {
  return <section className="container section pair info">
    <div id="documents">
      <h2>Список документов</h2>
      <p>Базовый список зависит от гражданства, страны и цели поездки.</p>
      <ul>{documents.map(item=><li key={item}><Check size={19}/>{item}</li>)}</ul>
      <button className="link" onClick={()=>open({topic:'Индивидуальный список документов'})}>Получить свой список <ArrowRight/></button>
    </div>
    <div id="payment">
      <h2>Способы оплаты</h2>
      {[[Banknote,'Наличными','В офисе центра'],[CreditCard,'Банковской картой','В офисе или онлайн'],[Building2,'По счёту','Для юридических лиц']].map(([Icon,title,text]) =>
        <div className="pay" key={title}><Icon/><div><strong>{title}</strong>{text}</div></div>)}
      <p className="note">Услуги переводчика оплачиваются отдельно. Стоимость перевода уточним по языку и объёму документов.</p>
    </div>
  </section>
}

function Vacancy({ job }) {
  const { title, city, pay, summary, details } = job
  const message = 'Здравствуйте! Хочу откликнуться на вакансию «' + title + '» (' + city + '). Мой опыт: '
  return <article className="vacancy">
    <div><small>{city}</small><h3>{title}</h3></div>
    <div><strong>{pay}</strong><p>{summary}</p>
      <details><summary>Условия работы <Plus size={18}/></summary>
        {details.map(line => <p key={line}>{line}</p>)}
      </details>
    </div>
    <a className="link" href={'https://wa.me/' + tel.replace(/\D/g,'') + '?text=' + encodeURIComponent(message)} target="_blank" rel="noreferrer">Откликнуться <ArrowUpRight/></a>
  </article>
}

function Jobs() {
  return <div className="tint"><section id="jobs" className="container section">
    <h2>Работа за границей</h2>
    <p>Выберите вакансию и отправьте отклик в WhatsApp. Расскажите о своём опыте и укажите, когда сможете приступить к работе.</p>
    <div className="vacancies">{jobs.map(job => <Vacancy key={job.title + job.city} job={job}/>)}</div>
    <aside className="terms">
      <h3>Общие условия работы в Польше</h3>
      <p>Минимальный срок работы — 2 месяца. За досрочное увольнение предусмотрен штраф 500 zł. Смены назначает работодатель. Стоимость проживания и медосмотра удерживают из зарплаты.</p>
      <strong>Услуги центра — 100 000 ₸</strong>
      <p>Разрешение на работу стоит 400–500 zł. Консульский сбор и другие расходы оплачиваются отдельно.</p>
    </aside>
  </section></div>
}

function Reviews() {
  return <section className="container section" id="reviews">
    <h2>Отзывы клиентов</h2>
    <p className="note">{home.reviewNote}</p>
    <div className="grid">{reviews.map(([name,country,text]) =>
      <article className="review" key={name}><CircleUserRound size={36}/><div><strong>{name}</strong>{country}</div><p>{text}</p></article>)}</div>
  </section>
}

function Questions({ open }) {
  return <section className="container section questions">
    <div><h2>Частые вопросы</h2>
      <button className="link" onClick={()=>open({topic:'Вопрос специалисту'})}>Задать свой вопрос <ArrowRight/></button>
    </div>
    <div>{faq.map(([question,answer])=><details key={question}>
      <summary>{question}<Plus/></summary><p>{answer}</p>
    </details>)}</div>
  </section>
}

function Contacts({ open }) {
  return <footer id="contacts">
    <div className="container section">
      <div className="between">
        <div><h2>Контакты</h2>
          <a href={tel}><Phone/>{phone}</a>
          <a href={mapUrl} target="_blank" rel="noreferrer"><MapPin/>{address}<ArrowUpRight size={17}/></a>
          {socials.map(({label,href})=><a key={label} target="_blank" rel="noreferrer" href={href}>{label} <ArrowUpRight size={16}/></a>)}
        </div>
        <button className="btn gold" onClick={()=>open({topic:'Заказать звонок'})}>Заказать звонок <ArrowRight/></button>
      </div>
      <div className="between bottom"><Brand/><small>Частный центр визового сопровождения. Решение о выдаче визы принимает консульство.</small></div>
    </div>
  </footer>
}

function App() {
  const [lead, open] = useState(null)
  return <>
    <Header/>
    <main>
      <Hero open={open}/>
      <Blocks type="services" open={open}/>
      <Catalog open={open}/>
      <Blocks type="complex" open={open}/>
      <Blocks type="business" open={open}/>
      <Services open={open}/>
      <Documents open={open}/>
      <Questionnaire/>
      <Jobs/>
      <Blocks type="trust"/>
      <Reviews/>
      <Questions open={open}/>
    </main>
    <Contacts open={open}/>
    {lead && <LeadDialog lead={lead} close={()=>open(null)}/>}
  </>
}

const root = createRoot(document.getElementById('root'))
if (location.hash === '#admin') {
  import('./Admin').then(({default:Admin})=>root.render(<Admin/>))
} else {
  root.render(<App/>)
  fetch('/api/leads?action=content').then(r=>r.ok?r.json():null).then(data=>{
    if(data) { applyContent(data); root.render(<App/>) }
  }).catch(()=>{})
}

