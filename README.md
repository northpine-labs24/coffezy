# Coffezy

Статичен макет на началната страница на Coffezy – онлайн магазин за кафе за дома и за бизнеса.

## Файлове

| Файл | Какво е |
|---|---|
| `index.html` | Начална страница (подрежда се сама за телефон) |
| `mobile.html` | Мобилният дизайн на началната страница (за справка) |
| `wholesale.html` | „За бизнеса“ – кафе на едро и заявка за оферта (отделен дизайн за компютър и за телефон) |
| `product.html` | Страница на продукт, с превключвател „За дома“ / „За бизнеса“ |
| `js/dc-lite.js` | Малък скрипт, който показва `wholesale.html` и `product.html` от шаблоните им |
| `assets/` | Лога, снимки и видео, които страниците зареждат |

## Как да го видите

Отворете `index.html` или `mobile.html` в браузър. Няма сървър, нито стъпка за компилиране.

## Нужни файлове в `assets/`

- `coffezy-logo.png`, `coffezy-logo-light.png`
- `coffee-pour.mp4`, `coffee-pour-poster.jpg`
- `category-beans.jpg`, `category-ground.jpg`, `category-capsules.jpg`, `category-accessories.jpg`
- `logo-lavazza.png`, `logo-dolce-gusto.png`, `logo-davidoff.png`
- `promo-lavazza.jpg`, `wholesale-lavazza.jpg`

## Още за попълване

Текстовете в квадратни скоби (`[цена]`, `[Марка]`, `[телефон]`, `[имейл]`, `[адрес]`, `[брой]`, `[срок]`, `[% отстъпка]`) са временни. Формата за заявка в `wholesale.html` засега само показва потвърждение – още не изпраща данните никъде.

## Как се редактират `wholesale.html` и `product.html`

Съдържанието им е в `<template>` в самия файл. Текстовете се сменят направо в HTML-а. Повтарящите се неща (продукти, въпроси, стъпки) са в `renderVals()` в `<script type="text/x-dc">` под шаблона. `wholesale.html` има два шаблона: `desktop` и `mobile`.
