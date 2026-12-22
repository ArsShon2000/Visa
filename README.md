# OPEN VISA

React, Vite, SCSS и Express. Для запуска используйте Node.js 22.12+ или 24 LTS.

## Локальный запуск в PowerShell

```powershell
Set-Location D:\WebApp\Visa
npm.cmd install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev
```

Откройте http://localhost:3000. Express обслуживает клиент и POST /api/leads на одном порту.

## SMTP

В локальном .env укажите SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM и MAIL_TO. Для порта 465 используется TLS при подключении, для 587 нужен STARTTLS. MAIL_FROM должен быть разрешён почтовым провайдером. MAIL_TO принимает адрес получателя. После изменений перезапустите сервер. Не добавляйте пароль в клиентский код или репозиторий.

Без настроек отправки сервер вернёт 503. Успех означает, что SMTP-сервер принял письмо. Все формы используют один обработчик. При размещении за одним доверенным обратным прокси, который перезаписывает X-Forwarded-For, задайте TRUST_PROXY_HOPS=1.

## Публикация

Установите зависимости вместе с devDependencies, выполните npm run build и npm start. Сервер отдаёт dist и принимает заявки. Публикуйте через HTTPS. Для изменения порта задайте PORT.

## Содержимое

- src/data.js — телефон, адрес, карта, ссылки socials, цены, программы, вакансии и отзывы. Перед публикацией подтвердите тарифы и способы оплаты, замените примеры отзывов и отметку в Reviews в src/main.jsx.
- src/Catalog.jsx — калькулятор, фильтр и карточки стран. Индексы фото 0–5 соответствуют ячейкам public/cities.jpg слева направо по рядам.
- src/main.jsx — разделы сайта и компоненты Vacancy, Program, Brand.
- public/open-visa.svg — векторная версия знака. Название и слоган набраны отдельно в Brand.
- src/LeadDialog.jsx — общая форма. server.js — валидация, ограничение частоты заявок и почтовый транспорт.
