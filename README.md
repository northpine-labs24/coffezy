# Coffezy

Статичен макет на началната страница на Coffezy – онлайн магазин за кафе за дома и за бизнеса.

## Адреси и файлове

| Адрес | Файл | Какво е |
|---|---|---|
| `coffezy.com/` | `index.html` | Начална страница (подрежда се сама за телефон) |
| `coffezy.com/za-biznesa/` | `za-biznesa/index.html` | Кафе на едро и заявка за оферта (отделен дизайн за компютър и телефон) |
| `coffezy.com/produkti/kapsuli-lungo/` | `produkti/kapsuli-lungo/index.html` | Страница на продукт, с превключвател „За дома“ / „За бизнеса“ |

Котви: `#produkti`, `#kategorii`, `#marki`, `#kontakti` (начало) и `#za-kogo`, `#produkti`, `#zayavka`, `#vaprosi` (за бизнеса).

Правила за нови страници: всяка страница е папка с `index.html` вътре, имената са на латиница по официалната транслитерация (`ъ`→`a`, `щ`→`sht`, `ж`→`zh`, `ц`→`ts`, `ч`→`ch`, `ш`→`sh`, `ю`→`yu`, `я`→`ya`, `й`→`y`, `х`→`h`), малки букви, думите се делят с тире. Продуктите са под `/produkti/<име>/`. Картинки и скриптове се пишат от корена: `/assets/...`, `/js/...`. Всяка нова страница се добавя и в `sitemap.xml`.

Други файлове: `js/dc-lite.js` показва страниците от шаблоните им; `assets/` – лога, снимки, видео; `CNAME` – домейнът (не го трийте); `sitemap.xml` и `robots.txt` – за търсачките; `wholesale.html`, `product.html`, `mobile.html` – само пренасочват старите адреси към новите.

## Как да го видите

Пътищата са от корена на сайта (`/assets/...`), затова локално го пуснете със сървър, например в терминала на PyCharm: `python -m http.server`, после отворете http://localhost:8000/.

## Нужни файлове в `assets/`

- `coffezy-logo.png`, `coffezy-logo-light.png`
- `coffee-pour.mp4`, `coffee-pour-poster.jpg`
- `category-beans.jpg`, `category-ground.jpg`, `category-capsules.jpg`, `category-accessories.jpg`
- `logo-lavazza.png`, `logo-dolce-gusto.png`, `logo-davidoff.png`
- `promo-lavazza.jpg`, `wholesale-lavazza.jpg`

## Още за попълване

Текстовете в квадратни скоби (`[цена]`, `[Марка]`, `[телефон]`, `[имейл]`, `[адрес]`, `[брой]`, `[срок]`, `[% отстъпка]`) са временни. Формата за заявка в `za-biznesa/index.html` засега само показва потвърждение – още не изпраща данните никъде.

## Как се редактират „За бизнеса“ и страницата на продукт

Съдържанието им е в `<template>` в самия файл. Текстовете се сменят направо в HTML-а. Повтарящите се неща (продукти, въпроси, стъпки) са в `renderVals()` в `<script type="text/x-dc">` под шаблона. `za-biznesa/index.html` има два шаблона: `desktop` и `mobile`.
