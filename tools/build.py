"""
Генерира продуктовите страници на Coffezy от data/produkti.json.

Пускане (от папката на сайта, например в терминала на PyCharm):
    python tools/build.py

Какво прави:
  1. За всеки продукт създава produkti/<slug>/index.html от tools/product-template.html
  2. Обновява картите на продуктите на началната страница (между маркерите ПРОДУКТИ:START/END в index.html)
  3. Обновява sitemap.xml

Снимките на всеки продукт са в assets/produkti/<slug>/: <файл>.webp (1200x1200),
<файл>-mini.webp (400x400) и og.jpg (1200x1200, за споделяне във Facebook/Viber).
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://coffezy.com"
STATIC_PAGES = ["/", "/za-biznesa/", "/kontakti/", "/dostavka-i-plashtane/", "/vrashtane/", "/obshti-usloviya/", "/poveritelnost/"]
START, END = "<!-- ПРОДУКТИ:START -->", "<!-- ПРОДУКТИ:END -->"

CART_ICON = ('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
             'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"></circle>'
             '<circle cx="18" cy="20" r="1.5"></circle><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21.5 8H6"></path></svg>')
HEART_BTN = ('<button class="c4" aria-label="Добави в любими"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" '
             'stroke="#2B1A17" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 '
             '7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"></path></svg></button>')


def path(*parts):
    return os.path.join(ROOT, *parts)


def money(v):
    return "€ [цена]" if v is None else "€ " + f"{float(v):.2f}".replace(".", ",")


def short_text(text, limit=155):
    t = " ".join(text.split())
    if len(t) <= limit:
        return t
    cut = t[:limit].rsplit(" ", 1)[0]
    return cut.rstrip(",.;:–-") + "…"


def check(p, problems):
    need = ["slug", "brand", "name", "short", "category", "type", "pack", "description", "images"]
    for k in need:
        if not p.get(k):
            problems.append(f"{p.get('slug', '?')}: липсва поле „{k}“")
    if p.get("slug") and not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", p["slug"]):
        problems.append(f"{p['slug']}: адресът трябва да е с малки латински букви, цифри и тирета")
    for im in p.get("images", []):
        for suffix in (".webp", "-mini.webp"):
            f = path("assets", "produkti", p["slug"], im["file"] + suffix)
            if not os.path.exists(f):
                problems.append(f"{p['slug']}: липсва снимка {os.path.relpath(f, ROOT)}")
    if not os.path.exists(path("assets", "produkti", p.get("slug", ""), "og.jpg")):
        problems.append(f"{p.get('slug')}: липсва og.jpg (снимка за споделяне)")


def img_url(p, file, mini=False):
    return f"/assets/produkti/{p['slug']}/{file}{'-mini' if mini else ''}.webp"


def page_data(p, products):
    others = [o for o in products if o["slug"] != p["slug"]][:6]
    return {
        "slug": p["slug"], "img": img_url(p, p["images"][0]["file"], mini=True),
        "name": p["name"], "short": p["short"], "category": p["category"],
        "brandUpper": p["brand"].upper(), "typeUpper": p["type"].upper(),
        "badge": p.get("badge") or "", "pack": nbsp(p["pack"]), "price": p.get("price"),
        "inStock": bool(p.get("inStock")), "intensity": p.get("intensity") or 0,
        "roast": p.get("roast") or "", "compatibility": p.get("compatibility") or "",
        "notes": p.get("notes") or [], "hasNotes": bool(p.get("notes")), "blend": p.get("blend") or "",
        "single": bool(p.get("single")), "unitNote": p.get("unitNote") or "",
        "galleryBg": p.get("photoBg") or "#F1EDE8", "galleryPad": "0px" if p.get("photoBg") else "20px",
        "galleryBlend": "normal" if p.get("photoBg") else "multiply",
        "description": nbsp(p["description"]),
        "preparation": nbsp(p.get("preparation") or ""),
        "images": [{"src": img_url(p, im["file"]), "alt": im["alt"]} for im in p["images"]],
        "related": [{"name": o["name"], "url": f"/produkti/{o['slug']}/", "price": o.get("price"), "bg": o.get("photoBg") or "#F1EDE8", "blendMode": "normal" if o.get("photoBg") else "multiply",
                     "fit": "cover" if o.get("photoBg") else "contain", "pad": "0px" if o.get("photoBg") else "8px",
                     "img": img_url(o, next((im["file"] for im in o["images"] if im["file"] == o.get("cardImage")), o["images"][0]["file"]), mini=True)} for o in others],
    }


def nbsp(text):
    """Число и мерна единица да не се разделят на два реда (800 g, 10 капсули)."""
    return re.sub(r"(\d) (g|kg|ml|мл|г|кг|капсули|бр\.)", "\\1\u00a0\\2", text or "")


def json_for_script(obj):
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def build_page(p, products, template):
    url = f"{SITE}/produkti/{p['slug']}/"
    title = f"{p['name']} – Coffezy"
    desc = short_text(p["description"])
    ld = {
        "@context": "https://schema.org", "@type": "Product",
        "name": p["name"], "brand": {"@type": "Brand", "name": p["brand"]},
        "category": p["category"], "description": " ".join(p["description"].split()),
        "image": [SITE + img_url(p, im["file"]) for im in p["images"]], "url": url,
    }
    if p.get("price") is not None:
        ld["offers"] = {"@type": "Offer", "price": f"{float(p['price']):.2f}", "priceCurrency": "EUR", "url": url,
                        "availability": "https://schema.org/" + ("InStock" if p.get("inStock") else "OutOfStock")}
    out = (template
           .replace("%%TITLE%%", html.escape(title))
           .replace("%%DESCRIPTION%%", html.escape(desc))
           .replace("%%CANONICAL%%", url)
           .replace("%%OG_IMAGE%%", f"{SITE}/assets/produkti/{p['slug']}/og.jpg")
           .replace("%%JSONLD%%", json_for_script(ld))
           .replace("%%PRODUCT_JSON%%", json_for_script(page_data(p, products))))
    assert "%%" not in out
    os.makedirs(path("produkti", p["slug"]), exist_ok=True)
    with open(path("produkti", p["slug"], "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(out)


def card(p):
    u = f"/produkti/{p['slug']}/"
    name = html.escape(p["name"])
    badge = f'<span class="c3">{html.escape(p["badge"])}</span>' if p.get("badge") else ""
    # снимка за картата на началната страница: "cardImage" (име на файл) или първата снимка
    cimg = next((im for im in p["images"] if im["file"] == p.get("cardImage")), p["images"][0])
    bg = f" background: {p['photoBg']};" if p.get("photoBg") else ""
    size = "width: 100%; height: 100%; object-fit: cover" if p.get("photoBg") else "width: 84%; height: 92%; object-fit: contain"
    return (f'<article class="c2 card"><div class="c28" style="overflow: hidden;{bg}">'
            f'<a href="{u}" aria-label="{name}" style="position: absolute; inset: 0; display: grid; place-items: center">'
            f'<img src="{img_url(p, cimg["file"])}" alt="{html.escape(cimg["alt"])}" loading="lazy" '
            f'width="1200" height="1200" style="{size}; mix-blend-mode: {"normal" if p.get("photoBg") else "multiply"}"></a>'
            f'{badge}{HEART_BTN}</div>'
            f'<div class="c5"><span class="c6">{html.escape(p["brand"])} · {html.escape(p["type"])}</span>'
            f'<h3 class="c7"><a href="{u}">{name}</a></h3><div class="c8"><span class="c9">{money(p.get("price"))}</span>'
            f'<a class="c10 btn" href="{u}">{CART_ICON}Купи</a></div></div></article>')


def update_home(products):
    f = path("index.html")
    s = open(f, encoding="utf-8").read()
    if START not in s or END not in s:
        sys.exit("index.html: не намирам маркерите ПРОДУКТИ:START / ПРОДУКТИ:END")
    a, b = s.index(START) + len(START), s.index(END)
    cards = "".join(card(p) for p in products)
    s = s[:a] + cards + s[b:]
    with open(f, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(s)


def update_sitemap(products):
    urls = STATIC_PAGES + [f"/produkti/{p['slug']}/" for p in products]
    body = "\n".join(f"  <url><loc>{SITE}{u}</loc></url>" for u in urls)
    with open(path("sitemap.xml"), "w", encoding="utf-8", newline="\n") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "\n</urlset>\n")


def main():
    products = json.load(open(path("data", "produkti.json"), encoding="utf-8"))
    problems = []
    for p in products:
        check(p, problems)
    slugs = [p["slug"] for p in products]
    for s in set(slugs):
        if slugs.count(s) > 1:
            problems.append(f"{s}: адресът се повтаря")
    if problems:
        print("Има проблеми, нищо не е променено:\n  - " + "\n  - ".join(problems))
        sys.exit(1)
    # Скритите продукти (hidden: true) не се публикуват: без страница, без карта на началната и в sitemap.
    # Махнете hidden, когато цената и наличността са въведени.
    shown = [p for p in products if not p.get("hidden")]
    template = open(path("tools", "product-template.html"), encoding="utf-8").read()
    for p in shown:
        build_page(p, shown, template)
        print(f"  страница: /produkti/{p['slug']}/")
    update_home(shown)
    update_sitemap(shown)
    print(f"Готово: {len(shown)} публикуван(и) продукт(а) от {len(products)}, начална страница и sitemap.xml са обновени.")


if __name__ == "__main__":
    main()
