import React, { useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, MapPin, Search, BriefcaseBusiness } from 'lucide-react'
import { countries } from './data'

export function CityPhoto({ photo }) {
  const original = photo < 6
  const index = original ? photo : (photo - 6) % 9
  const sheet = original ? 'cities' : 'destinations-' + Math.floor((photo - 6) / 9)
  const positions = [0.5, 50, 99.5]
  const x = positions[index % 3]
  const y = original ? (index < 3 ? 1 : 99) : positions[Math.floor(index / 3)]
  return <div className="city" aria-hidden="true" style={{
    backgroundImage: 'url(/' + sheet + '.jpg)',
    aspectRatio: original ? '1.34' : '1.5',
    backgroundSize: original ? '302% 202%' : '303% 303%',
    backgroundPosition: x + '% ' + y + '%'
  }}/>
}

function Choice({ icon: Icon, label, children }) {
  return <label className="choice"><Icon/><span>{label}</span><ChevronDown size={17}/>{children}</label>
}

export function Calculator({ open }) {
  const [country, setCountry] = useState('')
  const selected = countries.find(c => c.name === country)
  function calculate(event) {
    event.preventDefault()
    const { goal, when } = Object.fromEntries(new FormData(event.currentTarget))
    open({country:selected, topic: 'Виза · ' + country, price: selected.price, details: goal + ' · ' + when})
  }
  return <form className="container calculator" onSubmit={calculate}>
    <Choice icon={MapPin} label="Страна назначения">
      <select required value={country} onChange={e => setCountry(e.target.value)}>
        <option value="" disabled>Выберите страну</option>
        {[...countries].sort((a,b) => a.name.localeCompare(b.name,'ru')).map(c => <option key={c.name}>{c.name}</option>)}
      </select>
    </Choice>
    <Choice icon={BriefcaseBusiness} label="Цель поездки">
      <select name="goal">{['Туризм','Гостевая поездка','Учёба','Работа','Бизнес','Лечение'].map(s => <option key={s}>{s}</option>)}</select>
    </Choice>
    <Choice icon={CalendarDays} label="Когда нужна виза">
      <select name="when">{['В течение месяца','В течение недели','Через 1–3 месяца','Позже','Пока не знаю'].map(s => <option key={s}>{s}</option>)}</select>
    </Choice>
    <button className="btn">Узнать стоимость <ArrowRight/></button>
  </form>
}

function CountryCard({ country, open }) {
  const {name, price, photo} = country
  return <button className="country picture"
      onClick={() => open({country, topic: 'Виза · ' + name, price})}>
    <CityPhoto photo={photo}/>
    <span><strong>{name}</strong>{price}</span><i><ArrowUpRight/></i>
  </button>
}

export function Catalog({ open }) {
  const [region, setRegion] = useState('Популярные')
  const [query, setQuery] = useState('')
  const term = query.toLowerCase().trim()
  const list = countries.filter(c => term
    ? (c.name + (c.name === 'Великобритания' ? ' Англия' : c.name === 'США' ? ' Америка' : '')).toLowerCase().includes(term)
    : region === 'Все страны' || (region === 'Популярные' ? c.popular : c.region === region))
  return <section className="container section" id="prices">
    <div className="between"><h2>Страны и цены</h2>
      <label className="search"><Search size={19}/><input type="search" aria-label="Поиск страны" placeholder="Найти страну" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <div className="tabs">{['Популярные','Европа','Америка','Азия','Другие','Все страны'].map(item =>
      <button key={item} aria-pressed={!term && region === item} onClick={()=>{setRegion(item); setQuery('')}}>{item}</button>)}</div>
    <div className="grid">{list.map(c => <CountryCard key={c.name} country={c} open={open}/>)}</div>
    {!list.length && <button className="link" onClick={()=>open({topic:'Другая страна'})}>Не нашли страну? Уточнить у специалиста <ArrowRight/></button>}
    <p className="note">Указана стоимость визового сопровождения. Консульский и сервисный сборы, страховка и услуги переводчика оплачиваются отдельно.</p>
  </section>
}
