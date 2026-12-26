import React from 'react'
import {Stamp,ShieldCheck,Plane,Truck,FileCheck,Handshake,BadgePercent,FileSearch,Files,Timer,Users,ClipboardCheck,Wallet,ArrowRight} from 'lucide-react'
import {home,business,services,trust,complex} from './data'

export default function Blocks({type,open}) {
  const [name,items,icons,intro,action] = {
    services:['Наши услуги',services,[Stamp,ShieldCheck,Plane,Truck]],
    business:['Бизнес-клиентам',business,[FileCheck,Handshake,BadgePercent],home.business,'Подать заявку'],
    complex:['Визы любой сложности',complex,[FileSearch,Files,Timer],null,'Получить разбор кейса'],
    trust:['Почему нам доверяют',trust,[Users,ClipboardCheck,Wallet],home.trust]
  }[type]
  if (!items.length) return null
  return <div className={'features '+type}><section id={type} className="container section">
    <h2>{name}</h2>
    {intro && <p>{intro}</p>}
    <div className="featureGrid">{items.map(({title,text},i)=>{
      const Icon=icons[i%icons.length]
      const Tag=type==='services'?'button':'article'
      return <Tag key={i} onClick={Tag==='button'?()=>open({topic:title}):undefined}>
        <span><Icon size={30}/></span><h3>{title}</h3><p>{text}</p>
        {Tag==='button' && <ArrowRight size={19}/>}
      </Tag>
    })}</div>
    {action && <button className={'btn '+(type==='complex'?'gold':'')} onClick={()=>open({topic:type==='business'?'Заявка для бизнеса':'Разбор визового кейса'})}>{action}<ArrowRight/></button>}
  </section></div>
}