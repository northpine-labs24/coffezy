#!/usr/bin/env python3
"""Генерира информационните страници на Coffezy: доставка, връщане, условия, поверителност,
контакти и страницата 404. Запускане: python3 tools/build_pages.py (от корена на репото).

Правните текстове са ЧЕРНОВИ: нарочно са с noindex, докато не ги прегледа юрист.
Контактните данни са в [квадратни скоби] – попълват се в SITE dict по-долу."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Попълнете тук, когато имате данните.
SITE = {
    "phone": "[телефон]",
    "email": "[имейл]",
    "address": "[адрес]",
    "company": "[фирма ЕООД / ЕТ]",
    "eik": "[ЕИК]",
    "hours": "[работно време]",
}

HEAD = """<!doctype html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} – Coffezy</title>
<meta name="description" content="{desc}">
{robots}<link rel="canonical" href="https://coffezy.com{path}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#38180F">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Commissioner:wght@300;400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;background:#FFFFFF;color:#2B1A17;font-family:'Commissioner',system-ui,sans-serif;line-height:1.6}
a{color:#2B1A17}
.wrap{max-width:820px;margin:0 auto;padding:0 24px}
.hdr{display:flex;align-items:center;justify-content:space-between;margin:20px auto 0;max-width:1120px;padding:10px 10px 10px 14px;background:#FFFFFF;border:1px solid #EDE7E0;border-radius:999px;box-shadow:0 10px 30px rgba(62,30,22,.06)}
.hdr img{height:32px;display:block}
.cart-ico{position:relative;width:46px;height:46px;border-radius:50%;background:#F3EDE6;display:grid;place-items:center}
.cart-badge{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#A0522D;color:#FFFFFF;font-size:11px;font-weight:600;line-height:1;display:none;place-items:center;border:2px solid #FFFFFF}
.crumbs{font-size:14px;color:#8A7B70;margin:28px 0 0}
.crumbs a{color:#8A7B70}
h1{font-size:clamp(34px,4vw,48px);font-weight:600;letter-spacing:-.03em;line-height:1.05;margin:14px 0 10px}
h1 span{color:#A0522D}
h2{font-size:22px;font-weight:600;margin:36px 0 10px;letter-spacing:-.01em}
p,li{font-size:16px;color:#4A3B33}
ul{padding-left:20px}
.lead{font-size:18px;color:#6A5D54;margin:0 0 8px}
.note{background:#F3EDE6;border-radius:20px;padding:18px 22px;margin:24px 0;font-size:15px}
.draft{background:#FBEDEA;color:#8A2A1F;border-radius:16px;padding:14px 18px;margin:20px 0;font-size:14px}
.card{background:#FFFFFF;border:1px solid #EDE7E0;border-radius:24px;padding:24px;margin:16px 0}
table{width:100%;border-collapse:collapse;font-size:15px;margin:10px 0}
th,td{text-align:left;padding:12px 10px;border-bottom:1px solid #EDE7E0}
th{font-weight:600;color:#4A3B33}
.btn{display:inline-flex;align-items:center;height:52px;padding:0 26px;border-radius:999px;background:#2F6B3C;color:#FFFFFF;font-weight:600;text-decoration:none;margin-top:12px}
.ft{margin:64px auto 40px;max-width:820px;padding:24px;border-top:1px solid #EDE7E0;font-size:14px;color:#8A7B70;display:flex;flex-wrap:wrap;gap:12px 22px;justify-content:space-between}
.ft a{color:#6A5D54;text-decoration:none}
.ft a:hover{color:#2B1A17;text-decoration:underline}
</style>
</head>
<body>
<div class="wrap">
  <header class="hdr">
    <a href="/" aria-label="Начало"><img src="/assets/coffezy-logo.png" alt="Coffezy"></a>
    <a class="cart-ico" href="/kolichka/" data-cart-link aria-label="Количка">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2B1A17" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21.5 8H6"/></svg>
      <span class="cart-badge" aria-hidden="true">0</span>
    </a>
  </header>
  <p class="crumbs"><a href="/">Начало</a> / {title}</p>
"""

FOOT = """
</div>
<footer class="ft">
  <span>© 2026 Coffezy. Всички права запазени.</span>
  <span>
    <a href="/dostavka-i-plashtane/">Доставка и плащане</a> ·
    <a href="/vrashtane/">Връщане</a> ·
    <a href="/obshti-usloviya/">Общи условия</a> ·
    <a href="/poveritelnost/">Поверителност</a> ·
    <a href="/kontakti/">Контакти</a>
  </span>
</footer>
<script src="/js/cart.js"></script>
</body>
</html>
"""


def page(path, title, desc, body, robots=False):
    robots_tag = '<meta name="robots" content="noindex, follow">\n' if robots else ""
    html = HEAD_FILL(title, desc, robots_tag, path)
    html += body + FOOT
    out = ROOT / path.strip("/") / "index.html" if path != "/404.html" else ROOT / "404.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    print("написана:", out.relative_to(ROOT))


def HEAD_FILL(title, desc, robots_tag, path):
    return (HEAD.replace("{title}", title).replace("{desc}", desc)
            .replace("{robots}", robots_tag).replace("{path}", path))


DRAFT = ('<div class="draft"><strong>Чернова за преглед.</strong> Тази страница е скрита от търсачките, '
         'докато юрист не провери текста. Не публикувайте без проверка.</div>')

pages = []

pages.append(dict(
    path="/dostavka-i-plashtane/", title="Доставка и плащане",
    desc="Как доставяме поръчките от Coffezy и с какви начини на плащане.",
    body=f"""
  <h1>Доставка и <span>плащане</span></h1>
  <p class="lead">Доставяме кафе и капсули до адрес или до офис на куриер в цяла България.</p>

  <h2>Доставка</h2>
  <div class="card">
    <table>
      <tr><th>Начин</th><th>Срок</th><th>Цена</th></tr>
      <tr><td>До адрес (куриер)</td><td>[срок] работни дни</td><td>[цена], безплатна над [сума]</td></tr>
      <tr><td>До офис на куриер</td><td>[срок] работни дни</td><td>[цена], безплатна над [сума]</td></tr>
    </table>
  </div>
  <p>Пратката се изпраща след потвърждение на поръчката. Номерът за проследяване ще получите по имейл, когато пратката тръгне.</p>

  <h2>Плащане</h2>
  <ul>
    <li><strong>Карта онлайн (скоро)</strong> – защитено плащане през Revolut. Картовите данни се въвеждат на страницата на Revolut, не при нас.</li>
    <li><strong>Наложен платеж</strong> – плащате в брой или с карта при получаване на пратката. Може да се начисли такса от куриера: [такса].</li>
    <li><strong>Банков превод</strong> – данните за превода ще получите в потвърждението на поръчката.</li>
  </ul>

  <div class="note">Цените в сайта са с включено ДДС. Ако имате въпрос за поръчка, пишете ни на <strong>{SITE['email']}</strong> или се обадете на <strong>{SITE['phone']}</strong>.</div>
"""))

pages.append(dict(
    path="/vrashtane/", title="Връщане",
    desc="Условия за връщане на поръчка от Coffezy.",
    robots=True,
    body=f"""
  {DRAFT}
  <h1>Връщане на <span>стока</span></h1>
  <p class="lead">Ако поръчката не ви е подходяща, можете да я върнете в срок.</p>

  <h2>Право на отказ</h2>
  <p>При покупка от разстояние имате право да се откажете от поръчката в срок от <strong>14 дни</strong> от получаването ѝ, без да посочвате причина, съгласно Закона за защита на потребителите.</p>

  <h2>Как се връща</h2>
  <ul>
    <li>Пишете ни на <strong>{SITE['email']}</strong> с номера на поръчката.</li>
    <li>Изпращате пратката обратно в оригиналната ѝ опаковка, неповредена.</li>
    <li>Възстановяваме сумата след получаване на стоката, по същия начин на плащане, или по банков път.</li>
  </ul>

  <h2>Изключения</h2>
  <p>Запечатани стоки, които са отворени след доставката, и стоки, които не могат да бъдат върнати поради здравни или хигиенни причини, може да не подлежат на връщане. [Юрист: уточнете за отворени капсули и кафе.]</p>
"""))

pages.append(dict(
    path="/obshti-usloviya/", title="Общи условия",
    desc="Общите условия за поръчки в онлайн магазин Coffezy.",
    robots=True,
    body=f"""
  {DRAFT}
  <h1>Общи <span>условия</span></h1>
  <p class="lead">Условията, по които се извършват поръчките в coffezy.com.</p>

  <h2>1. Доставчик</h2>
  <p>{SITE['company']}, ЕИК {SITE['eik']}, адрес: {SITE['address']}, телефон: {SITE['phone']}, имейл: {SITE['email']}.</p>

  <h2>2. Поръчка</h2>
  <p>Поръчката се счита за приета, когато получите потвърждение от нас. Цената и наличността се проверяват към момента на поръчката.</p>

  <h2>3. Цени и плащане</h2>
  <p>Цените са в евро и включват ДДС. Начините на плащане са описани в страницата <a href="/dostavka-i-plashtane/">Доставка и плащане</a>.</p>

  <h2>4. Доставка</h2>
  <p>Доставката се извършва до посочения адрес или офис на куриер. Срокът и цената са описани в <a href="/dostavka-i-plashtane/">Доставка и плащане</a>.</p>

  <h2>5. Връщане</h2>
  <p>Правата при връщане са описани в <a href="/vrashtane/">Връщане</a>.</p>

  <h2>6. Лични данни</h2>
  <p>Личните данни се обработват съгласно <a href="/poveritelnost/">Политиката за поверителност</a>.</p>

  <h2>7. Спорове</h2>
  <p>[Юрист: алтернативно разрешаване на спорове и компетентен съд.]</p>
"""))

pages.append(dict(
    path="/poveritelnost/", title="Политика за поверителност",
    desc="Как Coffezy събира и използва личните ви данни.",
    robots=True,
    body=f"""
  {DRAFT}
  <h1>Политика за <span>поверителност</span></h1>
  <p class="lead">Какви лични данни събираме, защо и какви са правата ви.</p>

  <h2>Какви данни събираме</h2>
  <ul>
    <li>при поръчка: име, телефон, имейл, адрес за доставка и бележка;</li>
    <li>при бюлетин: имейл адрес;</li>
    <li>при фирмена заявка: име на фирма, ЕИК и данни за контакт.</li>
  </ul>

  <h2>Защо ги използваме</h2>
  <p>За изпълнение на поръчката и доставката, за фактуриране, за връзка с вас и – само със съгласие – за бюлетин.</p>

  <h2>Колко време ги пазим</h2>
  <p>Данните за поръчки се пазят толкова, колкото изисква законът за счетоводството. [Юрист: срок.]</p>

  <h2>Трети страни</h2>
  <p>Данните се предават на куриер за доставка и на платежния доставчик Revolut при плащане с карта. Картовите данни не се съхраняват при нас.</p>

  <h2>Вашите права</h2>
  <p>Имате право на достъп, поправка, изтриване и възражение. Пишете на <strong>{SITE['email']}</strong>. Имате право да подадете жалба до Комисията за защита на личните данни.</p>

  <h2>Бисквитки</h2>
  <p>Сайтът използва бисквитки само за работата на количката и за сигурност. [Юрист: проверете нуждата от съгласие за аналитика.]</p>
"""))

pages.append(dict(
    path="/kontakti/", title="Контакти",
    desc="Свържете се с Coffezy – телефон, имейл и адрес.",
    body=f"""
  <h1><span>Контакти</span></h1>
  <p class="lead">Отговаряме на въпроси за поръчки, доставка и оферти за бизнеса.</p>

  <div class="card">
    <p><strong>Телефон:</strong> {SITE['phone']}</p>
    <p><strong>Имейл:</strong> {SITE['email']}</p>
    <p><strong>Адрес:</strong> {SITE['address']}</p>
    <p><strong>Работно време:</strong> {SITE['hours']}</p>
  </div>

  <h2>За бизнеса</h2>
  <p>За цени на едро и персонална оферта използвайте <a href="/za-biznesa/#zayavka">заявката за бизнеса</a>.</p>

  <h2>Пишете ни</h2>
  <style>
    .cf{{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}}
    .cf-form{{background:#FFFFFF;border:1px solid #EDE7E0;border-radius:28px;padding:28px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;min-width:0}}
    .cf-form label{{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:500;color:#2B1A17;min-width:0}}
    .cf-form .full{{grid-column:1/-1}}
    .cf-form input,.cf-form select,.cf-form textarea{{width:100%;min-width:0;box-sizing:border-box;height:52px;border:1px solid #E5DDD3;border-radius:16px;padding:0 16px;background:#FFFFFF;font:inherit;font-size:16px;color:#2B1A17}}
    .cf-form textarea{{height:140px;padding:14px 16px;resize:vertical}}
    .cf-form input:focus,.cf-form select:focus,.cf-form textarea:focus{{outline:2px solid #2F6B3C;outline-offset:1px}}
    .cf-check{{flex-direction:row!important;align-items:flex-start;gap:10px!important;font-size:14px!important;font-weight:400!important;line-height:1.45;color:#6A5D54}}
    .cf-check input{{width:20px!important;height:20px!important}}
    .cf-check input{{width:20px;height:20px;margin:0;flex:none;accent-color:#2F6B3C}}
    .cf-btn{{height:56px;border:none;border-radius:999px;background:#2F6B3C;color:#FFFFFF;font:inherit;font-size:16px;font-weight:600;cursor:pointer}}
    .cf-note{{font-size:14px;color:#6A5D54;margin:0}}
    .cf-msg{{display:none;font-size:15px;color:#2F6B3C;font-weight:600;margin:0}}
    .cf-side p{{margin:0 0 14px;color:#6A5D54;line-height:1.55}}
    @media (max-width:760px){{.cf{{grid-template-columns:1fr}}.cf-form{{grid-template-columns:1fr;padding:20px}}}}
  </style>
  <div class="cf">
    <form class="cf-form" id="cf-form" novalidate>
      <label>Тема
        <select name="topic" required>
          <option value="">Изберете</option>
          <option>Въпрос за поръчка</option>
          <option>Доставка</option>
          <option>Връщане или замяна</option>
          <option>Оферта за бизнеса</option>
          <option>Друго</option>
        </select>
      </label>
      <label>Номер на поръчка <span style="font-weight:400;color:#9A8E85">(по желание)</span>
        <input type="text" name="order" placeholder="напр. CZ-1024">
      </label>
      <label>Име
        <input type="text" name="name" placeholder="Име и фамилия" required autocomplete="name">
      </label>
      <label>Имейл
        <input type="email" name="email" placeholder="you@example.bg" required autocomplete="email">
      </label>
      <label class="full">Телефон <span style="font-weight:400;color:#9A8E85">(по желание)</span>
        <input type="tel" name="phone" placeholder="+359" autocomplete="tel">
      </label>
      <label class="full">Съобщение
        <textarea name="message" placeholder="Напишете въпроса си" required></textarea>
      </label>
      <label class="full cf-check"><input type="checkbox" name="consent" required><span>Съгласен/на съм данните ми да бъдат използвани за отговор на запитването, съгласно <a href="/poveritelnost/" style="text-decoration:underline">Политиката за поверителност</a>.</span></label>
      <button class="cf-btn full" type="submit">Изпратете съобщение</button>
      <p class="cf-note full" id="cf-err" style="display:none;color:#A0522D"></p>
      <p class="cf-msg full" id="cf-ok" role="status">Благодарим! Получихме съобщението ви и ще се свържем скоро.</p>
    </form>
  </div>
  <script>
    (function(){{
      var f=document.getElementById('cf-form'); if(!f) return;
      f.addEventListener('submit',function(e){{
        e.preventDefault();
        var err=document.getElementById('cf-err'), ok=document.getElementById('cf-ok');
        err.style.display='none'; ok.style.display='none';
        if(!f.checkValidity()){{
          err.textContent='Моля, попълнете задължителните полета и отбележете съгласието.';
          err.style.display='block'; f.reportValidity(); return;
        }}
        // Изпращането още не е включено: при свързан сървър тук ще се прати формата.
        ok.style.display='block'; f.reset();
      }});
    }})();
  </script>
"""))

pages.append(dict(
    path="/404.html", title="Страницата не е намерена",
    desc="Тази страница не съществува.",
    robots=True,
    body="""
  <h1>Страницата <span>не е намерена</span></h1>
  <p class="lead">Адресът е грешен или страницата е преместена.</p>
  <a class="btn" href="/">Към магазина</a>
"""))

if __name__ == "__main__":
    for p in pages:
        page(p["path"], p["title"], p["desc"], p["body"], p.get("robots", False))
