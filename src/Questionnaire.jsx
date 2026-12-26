import React, { useState } from 'react'
import { Printer, FileText } from 'lucide-react'

export const sections = [
  ['Поездка', 'Страна назначения', 'Количество дней', 'Дата въезда', 'Дата выезда', 'Цель поездки', ['Запрашиваемый въезд','Однократный','Двукратный','Многократный']],
  ['Личные данные', 'Фамилия, имя и отчество', 'Предыдущая фамилия, если менялась', 'Номер заграничного паспорта', 'Место рождения по свидетельству', ['Семейное положение','Холост / не замужем','Женат / замужем','Разведён(а)','Вдовец / вдова']],
  ['Контакты и адрес', 'Адрес регистрации с индексом', 'Адрес проживания с индексом, если отличается', 'Мобильный телефон', 'Электронная почта'],
  ['Работа или учёба', 'Полное название организации или учебного заведения', 'Должность или род занятий', 'Адрес работы или учёбы с индексом', 'Рабочий телефон', 'Электронная почта организации'],
  ['Финансы', ['Кто оплачивает поездку?', 'Сам заявитель', 'Спонсор'], 'ФИО спонсора и степень родства, если есть', ['Средства в поездке', 'Наличные', 'Банковские карты', 'Дорожные чеки', 'Иное'], 'Другие средства, если есть'],
  ['Визовая история', ['Шенгенские визы за последние 5 лет', 'Нет', 'Да'], 'Количество виз, если были'],
  ['Принимающая сторона', 'Название отеля или имя приглашающего лица', 'Адрес принимающей стороны', 'Телефон принимающей стороны', 'Электронная почта принимающей стороны'],
  ['Подтверждение данных', 'ФИО заявителя', 'Дата заполнения']
]

function Field({ item }) {
  const [label,...options] = Array.isArray(item) ? item : [item]
  const [value,set] = useState('')
  const count = label.startsWith('Количество')
  const type = count ? 'number' : label.startsWith('Дата') ? 'date' : label.includes('почта') ? 'email' : /телефон/i.test(label) ? 'tel' : 'text'
  if (label === 'Средства в поездке') return <fieldset><legend>{label}</legend>
    {options.map(option => <label key={option}><input type="checkbox"/>{option}</label>)}
  </fieldset>
  return <label>{label}
    {options.length ? <select value={value} onChange={e=>set(e.target.value)}>
      <option value="">Выберите вариант</option>{options.map(o=><option key={o}>{o}</option>)}
    </select> : <input type={type} min={count ? 1 : undefined} value={value} onChange={e=>set(e.target.value)}/>}
    <span className="paper">{value || '____________________'}</span>
  </label>
}

export default function Questionnaire() {
  return <section className="container" id="questionnaire">
    <div className="terms">
      <h2>Опросник на шенгенскую визу</h2>
      <p>Заполните опросник и выберите «Сохранить как PDF» в окне печати. Ответы остаются на вашем устройстве и исчезнут при обновлении страницы.</p>
      <details className="survey">
        <summary><FileText size={20}/> Заполнить опросник</summary>
        <div className="sheet">
          <h2 className="paper">Опросник на шенгенскую визу</h2>
          {sections.map(([title,...fields],i)=><section key={title}>
            <h3>{i+1}. {title}</h3>
            {i===5 && <p>Если визы были, приложите копии визовых наклеек к готовому опроснику.</p>}
            {i===7 && <p>Подтверждаю, что все указанные сведения полны и достоверны.</p>}
            <div className="fields">{fields.map(item=><Field key={Array.isArray(item)?item[0]:item} item={item}/>)}</div>
          </section>)}
          <p className="paper">Подпись ___________________________</p>
          <button className="btn" onClick={()=>window.print()}>Сохранить PDF или распечатать <Printer size={19}/></button>
        </div>
      </details>
    </div>
  </section>
}
