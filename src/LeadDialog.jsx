import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, CircleCheck, X } from 'lucide-react'
import { sections } from './Questionnaire'
import { tel, phone, checklist } from './data'

export default function LeadDialog({ lead, close }) {
  const dialog = useRef(null)
  const [status, setStatus] = useState('')
  const busy = status === 'sending'
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  async function send(event) {
    event.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (!/^\d{7,15}$/.test(fields.phone.replace(/\D/g, ''))) {
      setStatus('Проверьте номер телефона.')
      return
    }
    setStatus('sending')
    try {
      const res = await fetch('/api/leads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...fields, topic: lead.topic, consent: fields.consent === 'on',
          details: [lead.details, lead.price, fields.history, fields.comment].filter(Boolean).join('\n')
        })
      })
      if (res.ok) setStatus('done')
      else if (res.status === 429) setStatus('Слишком много заявок. Попробуйте через 15 минут.')
      else setStatus('Не удалось отправить заявку. Попробуйте позже или позвоните нам.')
    } catch {
      setStatus('Не удалось подтвердить отправку. Проверьте подключение к интернету.')
    }
  }

  return <dialog className={lead.country && status!=='done'?'countryDialog':''} ref={dialog} aria-labelledby="dialog-title" onCancel={e => busy ? e.preventDefault() : close()}
    onClick={e => { if (e.target === dialog.current && !busy) close() }}>
    <div className="modal">
      <button className="close" aria-label="Закрыть" disabled={busy} onClick={close}><X/></button>
      {status === 'done' ? <>
        <CircleCheck size={48} color="#1262cf"/>
        <h2 id="dialog-title">Заявка отправлена</h2>
        <p>Мы свяжемся с вами по указанному номеру.</p>
        <button className="btn" onClick={close}>Готово</button>
      </> : <>
        <div>
        <h2 id="dialog-title">{lead.topic}</h2>
        {lead.details && <p>{lead.details}</p>}
        {lead.price && <p><b>Сопровождение — {lead.price}</b><br/>Сборы и услуги переводчика оплачиваются отдельно.</p>}
        {lead.country && <p>{lead.country.note} Получите индивидуальный список документов и рекомендации по подаче.</p>}
        <form onSubmit={send}>
          <input name="website" type="hidden"/>
          <label>Имя<input name="name" autoComplete="given-name" maxLength="80" placeholder="Как к вам обращаться?"/></label>
          <label>Телефон<input type="tel" autoComplete="tel" name="phone" required maxLength="30"
            pattern={String.raw`[+]?[0-9 \(\)\-]+`} placeholder="+7 (___) ___ __ __"/></label>
          {lead.details && <label>Были визы за последние три года?
            <select name="history"><option value="">Не указано</option><option value="Визы за 3 года: да">Да</option><option value="Визы за 3 года: нет">Нет</option></select>
          </label>}
          <label>{lead.job ? 'Опыт работы и желаемая страна' : 'Комментарий'}
            <textarea name="comment" rows="2" maxLength="1000" placeholder={lead.job ? 'Стаж, навыки, когда готовы начать' : 'Что хотите уточнить?'}/>
          </label>
          <label className="consent"><input type="checkbox" required name="consent"/>Согласен на обработку указанных данных визовым центром для ответа на заявку.</label>
          {status && !busy && <div role="alert">{status} <a href={tel}>{phone}</a></div>}
          <button className="btn" disabled={busy}>{busy ? 'Отправляем…' : lead.country ? 'Получить информацию' : 'Отправить заявку'}<ArrowRight/></button>
        </form></div>
        {lead.country && <aside>
          <h3>Стандартный пакет документов</h3>
          <p>Консульский сбор оплачивается отдельно.</p>
          <ul>
            <li><CircleCheck/><div>Опросный лист · <Download name="Опросный лист" text={sections.map(([title,...list])=>title+'\n'+list.map(item=>(Array.isArray(item)?item[0]:item)+': ___________________').join('\n')).join('\n\n')}>Скачать</Download></div></li>
            <li><CircleCheck/><div>Справка с места работы · <Download name="Пример справки" text={'[Наименование, адрес и телефон организации]\nСправка № ___ от ___\nНастоящим подтверждаем, что [ФИО] работает в [организация] с [дата] в должности [должность]. Среднемесячный доход составляет [сумма, валюта]. На период с ___ по ___ предоставляется отпуск с сохранением рабочего места.\nРуководитель [ФИО, подпись]'}>Скачать пример</Download></div></li>
            {(lead.country.checklist.length ? lead.country.checklist : checklist).map((s,i)=><li key={i}><CircleCheck/>{s}</li>)}
          </ul>
          <small>Точный перечень зависит от гражданства, цели поездки и требований консульства. Срок визы определяет консульство.</small>
        </aside>}
      </>}
    </div>
  </dialog>
}

function Download({name,text,children}) {
  return <a download={name+'.txt'} href={'data:text/plain;charset=utf-8,'+encodeURIComponent('\uFEFF'+text)}>{children}</a>
}
