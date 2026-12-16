# Coffezy – сървър и админ панел

Един Python файл (`server.py`) без външни библиотеки. Той:
- приема поръчките от сайта (`POST /api/orders`), проверява цените и наличността на сървъра;
- създава картови плащания в **Revolut Business** (хостнат checkout) и проверява статуса при Revolut;
- пази поръчките и продуктите в SQLite (`admin/data/shop.sqlite`, не се качва в GitHub);
- показва админ панела (`/`): Табло, Поръчки, Продукти и цени, Наличност.

## Пускане

```bash
# 1. администратор (паролата се въвежда скрито)
python3 admin/server.py create-admin maria

# 2. сървър (зад HTTPS, например през nginx или Caddy)
export COFFEZY_SITE=https://coffezy.com
export COOKIE_SECURE=1
export REVOLUT_SECRET_KEY=...          # тайният Merchant API ключ – само на сървъра
export REVOLUT_API_BASE=https://merchant.revolut.com   # за тест: https://sandbox-merchant.revolut.com
python3 admin/server.py                 # слуша на 127.0.0.1:8080
```

## Свързване със сайта

В `poruchka/index.html` задайте адреса на сървъра:

```html
<script>window.COFFEZY_ORDER_ENDPOINT = 'https://api.coffezy.com/api/orders';</script>
```

Докато адресът е празен, сайтът не приема поръчки и показва съобщение.

## Revolut уебхук

В Revolut Business добавете уебхук към `https://api.coffezy.com/api/revolut/webhook` за събитие `ORDER_COMPLETED`.
Сървърът не вярва на съобщението: той взима поръчката директно от Revolut и маркира плащането като платено само ако е `completed`.

## Какво НЕ е направено още

- Не е тествано срещу реалния Revolut API (тестовата среда е без достъп до Revolut). Проверете с sandbox ключ първо.
- Публикуване на продуктите и цените към сайта (записът в `data/produkti.json` и публикуването през GitHub) не е автоматично.
- Екраните Клиенти, Промоции, Отчети, Заявки на едро и Настройки от дизайна още ги няма.
- Пълна защита от брутфорс при входа (сега има само забавяне на отговора при грешна парола).
