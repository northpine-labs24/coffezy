#!/usr/bin/env python3
"""Coffezy – сървър за поръчки, плащане през Revolut и админ панел.

Само стандартна библиотека на Python 3.10+ (без инсталации).

Пускане:
  python3 admin/server.py create-admin <потребител>   # задава парола (скрита)
  python3 admin/server.py                              # стартира на порт 8080

Важни променливи на средата:
  COFFEZY_SITE          адрес на магазина (напр. https://coffezy.com)
  COFFEZY_CORS          разрешени сайтове за поръчки, със запетая
  REVOLUT_SECRET_KEY    тайният Merchant API ключ от Revolut Business (никога в сайта)
  REVOLUT_API_BASE      https://sandbox-merchant.revolut.com (тест) или https://merchant.revolut.com
  COOKIE_SECURE         1 зад HTTPS (по подразбиране), 0 за локален тест
  PORT, COFFEZY_DB      порт и път до базата данни
"""
import getpass
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DB_PATH = Path(os.environ.get("COFFEZY_DB", HERE / "data" / "shop.sqlite"))
SITE = os.environ.get("COFFEZY_SITE", "https://coffezy.com").rstrip("/")
CORS_ALLOWED = set(filter(None, os.environ.get("COFFEZY_CORS", f"{SITE},http://localhost:8080").split(",")))
REVOLUT_KEY = os.environ.get("REVOLUT_SECRET_KEY", "")
REVOLUT_API = os.environ.get("REVOLUT_API_BASE", "https://sandbox-merchant.revolut.com").rstrip("/")
REVOLUT_VERSION = os.environ.get("REVOLUT_API_VERSION", "2024-09-01")
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "1") == "1"
TZ = ZoneInfo("Europe/Sofia")
SESSION_HOURS = 12
PAYMENTS = {"cod": "Наложен платеж", "transfer": "Банков превод", "card": "Карта (Revolut)"}
STATUSES = ["new", "confirmed", "shipped", "delivered", "returned", "cancelled"]
STATUS_LABELS = {"new": "Нова", "confirmed": "Потвърдена", "shipped": "Изпратена",
                 "delivered": "Доставена", "returned": "Върната", "cancelled": "Отказана"}

_lock = threading.Lock()


# ---------- База данни ----------

def connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


SCHEMA = """
CREATE TABLE IF NOT EXISTS products(
  slug TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT, pack TEXT,
  price_retail REAL, stock INTEGER, low_at INTEGER NOT NULL DEFAULT 10,
  active INTEGER NOT NULL DEFAULT 1, updated_at TEXT);
CREATE TABLE IF NOT EXISTS orders(
  id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL,
  payment TEXT NOT NULL, payment_status TEXT NOT NULL, payment_ref TEXT,
  total REAL, customer TEXT NOT NULL, delivery TEXT NOT NULL,
  items TEXT NOT NULL, note TEXT, checkout_url TEXT);
CREATE TABLE IF NOT EXISTS admins(username TEXT PRIMARY KEY, salt TEXT NOT NULL, pw TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, username TEXT NOT NULL, expires REAL NOT NULL);
"""


def init_db():
    with connect() as c:
        c.executescript(SCHEMA)
        count = c.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if count == 0:
            # Първоначално зареждане от каталога на сайта. Наличността е празна (NULL),
            # докато не я въведете в админ панела.
            data = json.loads((ROOT / "data" / "produkti.json").read_text(encoding="utf-8"))
            for p in data:
                c.execute(
                    "INSERT INTO products(slug,name,category,pack,price_retail,stock,low_at,active,updated_at)"
                    " VALUES(?,?,?,?,?,NULL,10,1,?)",
                    (p["slug"], p["name"], p.get("category") or "", p.get("pack") or "",
                     p.get("price"), now_iso()))


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    return salt, hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 200_000).hex()


def create_admin(username):
    username = username.strip().lower()
    if not re.fullmatch(r"[a-z0-9_.-]{3,40}", username):
        sys.exit("Потребителското име трябва да е 3–40 символа: букви, цифри, . _ -")
    pw = getpass.getpass("Нова парола (поне 10 символа): ")
    if len(pw) < 10:
        sys.exit("Паролата е твърде кратка.")
    if getpass.getpass("Повторете паролата: ") != pw:
        sys.exit("Паролите не съвпадат.")
    salt, h = hash_pw(pw)
    init_db()
    with connect() as c:
        c.execute("INSERT OR REPLACE INTO admins(username,salt,pw) VALUES(?,?,?)", (username, salt, h))
    print(f"Администраторът „{username}“ е създаден.")


# ---------- Поръчки ----------

class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


def money(v):
    return None if v is None else round(float(v), 2)


def validate_order(body):
    customer = body.get("customer") or {}
    delivery = body.get("delivery") or {}
    name = str(customer.get("name", "")).strip()
    phone = str(customer.get("phone", "")).strip()
    email = str(customer.get("email", "")).strip()
    if len(name) < 3:
        raise ApiError(400, "Въведете име и фамилия.")
    if len(re.sub(r"\D", "", phone)) < 7:
        raise ApiError(400, "Въведете валиден телефон.")
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]{2,}", email):
        raise ApiError(400, "Въведете валиден имейл.")
    city = str(delivery.get("city", "")).strip()
    address = str(delivery.get("address", "")).strip()
    if len(city) < 2 or len(address) < 5:
        raise ApiError(400, "Въведете град и адрес.")
    method = delivery.get("method") if delivery.get("method") in ("courier", "office") else "courier"
    payment = body.get("payment")
    if payment not in PAYMENTS:
        raise ApiError(400, "Изберете начин на плащане.")
    items = body.get("items") or []
    if not isinstance(items, list) or not items:
        raise ApiError(400, "Количката е празна.")
    return {
        "customer": {"name": name, "phone": phone, "email": email},
        "delivery": {"method": method, "city": city, "address": address},
        "payment": payment,
        "note": str(body.get("note", "") or "").strip()[:500],
        "items": items,
    }


def revolut_create_order(order_id, total, email):
    """Създава поръчка в Revolut и връща (id, checkout_url). Сървърът държи тайния ключ."""
    if not REVOLUT_KEY:
        raise ApiError(503, "Плащането с карта още не е свързано.")
    payload = {
        "amount": int(round(total * 100)),
        "currency": "EUR",
        "merchant_order_data": {"reference": order_id},
        "customer": {"email": email},
        "description": f"Coffezy поръчка {order_id}",
        "redirect_url": f"{SITE}/poruchka/blagodarim/?order={order_id}",
    }
    req = urllib.request.Request(
        f"{REVOLUT_API}/api/orders", data=json.dumps(payload).encode(), method="POST",
        headers={"Authorization": f"Bearer {REVOLUT_KEY}", "Revolut-Api-Version": REVOLUT_VERSION,
                 "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            data = json.loads(r.read().decode("utf-8"))
    except (urllib.error.URLError, urllib.error.HTTPError, ValueError) as e:
        raise ApiError(502, f"Revolut не отговори: {e}")
    return data["id"], data.get("checkout_url")


def revolut_fetch_order(revolut_id):
    req = urllib.request.Request(
        f"{REVOLUT_API}/api/orders/{revolut_id}", method="GET",
        headers={"Authorization": f"Bearer {REVOLUT_KEY}", "Revolut-Api-Version": REVOLUT_VERSION})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode("utf-8"))


def create_order(body):
    data = validate_order(body)
    with _lock, connect() as c:
        lines = []
        total = 0.0
        priced = True
        for it in data["items"]:
            slug = str(it.get("slug", ""))
            qty = int(it.get("qty", 0) or 0)
            if not 1 <= qty <= 99:
                raise ApiError(400, "Грешно количество.")
            p = c.execute("SELECT * FROM products WHERE slug=? AND active=1", (slug,)).fetchone()
            if not p:
                raise ApiError(400, "Продуктът вече не е наличен. Обновете количката.")
            if p["stock"] is not None and qty > p["stock"]:
                raise ApiError(400, f"Няма достатъчно наличност за „{p['name']}“.")
            if p["price_retail"] is None:
                priced = False
            else:
                total += p["price_retail"] * qty
            lines.append({"slug": slug, "name": p["name"], "pack": p["pack"], "qty": qty,
                          "price": p["price_retail"]})
        total = round(total, 2) if priced else None
        if data["payment"] == "card" and total is None:
            raise ApiError(400, "Плащането с карта е възможно, когато всички цени са въведени.")

        order_id = "CF" + secrets.token_hex(3).upper()
        payment_ref = None
        checkout_url = None
        payment_status = {"cod": "cod", "transfer": "transfer", "card": "pending"}[data["payment"]]
        if data["payment"] == "card":
            payment_ref, checkout_url = revolut_create_order(order_id, total, data["customer"]["email"])

        c.execute(
            "INSERT INTO orders(id,created_at,status,payment,payment_status,payment_ref,total,"
            "customer,delivery,items,note,checkout_url) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            (order_id, now_iso(), "new", data["payment"], payment_status, payment_ref, total,
             json.dumps(data["customer"], ensure_ascii=False), json.dumps(data["delivery"], ensure_ascii=False),
             json.dumps(lines, ensure_ascii=False), data["note"], checkout_url))
        for ln in lines:
            c.execute("UPDATE products SET stock=stock-? WHERE slug=? AND stock IS NOT NULL",
                      (ln["qty"], ln["slug"]))
    return {"id": order_id, "checkoutUrl": checkout_url}


def order_out(row):
    d = dict(row)
    d["customer"] = json.loads(d["customer"])
    d["delivery"] = json.loads(d["delivery"])
    d["items"] = json.loads(d["items"])
    d["status_label"] = STATUS_LABELS.get(d["status"], d["status"])
    d["payment_label"] = PAYMENTS.get(d["payment"], d["payment"])
    d.pop("checkout_url", None)
    return d


def mark_revolut_paid(revolut_id):
    """Проверява при Revolut – не се доверяваме на входящото съобщение."""
    data = revolut_fetch_order(revolut_id)
    if data.get("state") != "completed":
        return None
    order_id = (data.get("merchant_order_data") or {}).get("reference")
    if not order_id:
        return None
    with connect() as c:
        c.execute("UPDATE orders SET payment_status='paid' WHERE id=? AND payment='card'", (order_id,))
    return order_id


def summary():
    tz_now = datetime.now(TZ)
    start_local = tz_now.replace(hour=0, minute=0, second=0, microsecond=0)
    start_utc = start_local.astimezone(timezone.utc).isoformat(timespec="seconds")
    month_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat(timespec="seconds")
    with connect() as c:
        today = c.execute("SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM orders"
                          " WHERE created_at>=? AND status!='cancelled'", (start_utc,)).fetchone()
        avg = c.execute("SELECT AVG(total) a FROM orders WHERE created_at>=? AND status!='cancelled'",
                        (month_ago,)).fetchone()
        to_ship = c.execute("SELECT COUNT(*) FROM orders WHERE status IN ('new','confirmed')").fetchone()[0]
        low = [dict(r) for r in c.execute(
            "SELECT slug,name,stock,low_at FROM products WHERE active=1 AND stock IS NOT NULL AND stock<=low_at"
            " ORDER BY stock")]
        recent = [order_out(r) for r in c.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 6")]
    return {"salesToday": round(today["s"] or 0, 2), "ordersToday": today["n"],
            "avgOrder": round(avg["a"], 2) if avg["a"] else None, "toShip": to_ship,
            "lowStock": low, "recent": recent}


# ---------- Сесии ----------

def session_user(token):
    if not token:
        return None
    with connect() as c:
        row = c.execute("SELECT username,expires FROM sessions WHERE token=?", (token,)).fetchone()
        if not row or row["expires"] < time.time():
            return None
        return row["username"]


# ---------- HTTP ----------

class Handler(BaseHTTPRequestHandler):
    server_version = "CoffezyAdmin/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (self.command, self.path.split("?")[0]))

    # --- помощници ---
    def send_json(self, status, obj, extra_headers=None):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra_headers or []):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def send_html(self, path):
        body = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                         "font-src https://fonts.gstatic.com; img-src 'self' data:; script-src 'self' 'unsafe-inline'")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > 200_000:
            raise ApiError(413, "Заявката е твърде голяма.")
        raw = self.rfile.read(length) if length else b"{}"
        try:
            return json.loads(raw.decode("utf-8") or "{}")
        except ValueError:
            raise ApiError(400, "Невалидни данни.")

    def cors_headers(self):
        origin = self.headers.get("Origin", "")
        if origin in CORS_ALLOWED:
            return [("Access-Control-Allow-Origin", origin), ("Vary", "Origin"),
                    ("Access-Control-Allow-Methods", "POST, OPTIONS"),
                    ("Access-Control-Allow-Headers", "Content-Type")]
        return []

    def current_user(self):
        jar = cookies.SimpleCookie(self.headers.get("Cookie", ""))
        token = jar["cf_admin"].value if "cf_admin" in jar else None
        return session_user(token)

    def require_admin(self):
        user = self.current_user()
        if not user:
            raise ApiError(401, "Влезте в админ панела.")
        return user

    # --- маршрути ---
    def do_OPTIONS(self):
        self.send_response(204)
        for k, v in self.cors_headers():
            self.send_header(k, v)
        self.end_headers()

    def do_GET(self):
        try:
            self.route("GET")
        except ApiError as e:
            self.send_json(e.status, {"error": e.message})
        except Exception:
            self.log_error_safely()
            self.send_json(500, {"error": "Вътрешна грешка."})

    def do_POST(self):
        try:
            self.route("POST")
        except ApiError as e:
            self.send_json(e.status, {"error": e.message}, self.cors_headers())
        except Exception:
            self.log_error_safely()
            self.send_json(500, {"error": "Вътрешна грешка."}, self.cors_headers())

    def do_PATCH(self):
        try:
            self.route("PATCH")
        except ApiError as e:
            self.send_json(e.status, {"error": e.message})
        except Exception:
            self.log_error_safely()
            self.send_json(500, {"error": "Вътрешна грешка."})

    def log_error_safely(self):
        import traceback
        sys.stderr.write("Грешка: " + traceback.format_exc().splitlines()[-1] + "\n")

    def route(self, method):
        url = urlparse(self.path)
        path = url.path.rstrip("/") or "/"

        # Публични
        if method == "POST" and path == "/api/orders":
            body = self.read_json()
            return self.send_json(201, create_order(body), self.cors_headers())
        if method == "POST" and path == "/api/revolut/webhook":
            body = self.read_json()
            revolut_id = (body.get("data") or {}).get("id")
            if not REVOLUT_KEY or body.get("event") != "ORDER_COMPLETED" or not revolut_id:
                return self.send_json(200, {"ok": True, "ignored": True})
            # При мрежова грешка връщаме 500, за да пробва Revolut пак.
            mark_revolut_paid(revolut_id)
            return self.send_json(200, {"ok": True})
        if method == "GET" and path == "/api/payments/status":
            order_id = parse_qs(url.query).get("order", [""])[0]
            with connect() as c:
                row = c.execute("SELECT id,status,payment_status FROM orders WHERE id=?", (order_id,)).fetchone()
            if not row:
                raise ApiError(404, "Няма такава поръчка.")
            return self.send_json(200, dict(row))
        if method == "POST" and path == "/api/login":
            body = self.read_json()
            return self.login(body)
        if method == "POST" and path == "/api/logout":
            jar = cookies.SimpleCookie(self.headers.get("Cookie", ""))
            if "cf_admin" in jar:
                with connect() as c:
                    c.execute("DELETE FROM sessions WHERE token=?", (jar["cf_admin"].value,))
            return self.send_json(200, {"ok": True}, [("Set-Cookie", self.cookie("", 0))])
        if method == "GET" and path == "/api/me":
            user = self.current_user()
            return self.send_json(200 if user else 401, {"user": user})

        if path == "/" or path == "/index.html":
            return self.send_html(HERE / "index.html")

        # Само за администратори
        if path.startswith("/api/"):
            self.require_admin()
            return self.admin_route(method, path, url)
        raise ApiError(404, "Няма такава страница.")

    def admin_route(self, method, path, url):
        if method == "GET" and path == "/api/summary":
            return self.send_json(200, summary())
        if method == "GET" and path == "/api/orders":
            status = parse_qs(url.query).get("status", [""])[0]
            with connect() as c:
                if status in STATUSES:
                    rows = c.execute("SELECT * FROM orders WHERE status=? ORDER BY created_at DESC", (status,))
                elif status == "ship":
                    rows = c.execute("SELECT * FROM orders WHERE status IN ('new','confirmed')"
                                     " ORDER BY created_at DESC")
                else:
                    rows = c.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 300")
                out = [order_out(r) for r in rows.fetchall()]
            return self.send_json(200, out)
        m = re.fullmatch(r"/api/orders/([A-Z0-9]{4,20})", path)
        if m and method == "PATCH":
            body = self.read_json()
            status = body.get("status")
            if status not in STATUSES:
                raise ApiError(400, "Невалиден статус.")
            with connect() as c:
                cur = c.execute("UPDATE orders SET status=? WHERE id=?", (status, m.group(1)))
                if cur.rowcount == 0:
                    raise ApiError(404, "Няма такава поръчка.")
                if status == "cancelled":
                    # връщаме наличността
                    for ln in json.loads(c.execute("SELECT items FROM orders WHERE id=?",
                                                   (m.group(1),)).fetchone()["items"]):
                        c.execute("UPDATE products SET stock=stock+? WHERE slug=? AND stock IS NOT NULL",
                                  (ln["qty"], ln["slug"]))
                row = c.execute("SELECT * FROM orders WHERE id=?", (m.group(1),)).fetchone()
            return self.send_json(200, order_out(row))
        if method == "GET" and path == "/api/products":
            with connect() as c:
                rows = [dict(r) for r in c.execute("SELECT * FROM products ORDER BY name")]
            return self.send_json(200, rows)
        if method == "POST" and path == "/api/products":
            body = self.read_json()
            return self.send_json(201, self.product_create(body))
        m = re.fullmatch(r"/api/products/([a-z0-9-]{3,120})", path)
        if m and method == "PATCH":
            return self.send_json(200, self.product_update(m.group(1), self.read_json()))
        raise ApiError(404, "Няма такъв адрес.")

    def product_create(self, body):
        slug = str(body.get("slug", "")).strip()
        name = str(body.get("name", "")).strip()
        if not re.fullmatch(r"[a-z0-9-]{3,120}", slug):
            raise ApiError(400, "Адресът (slug) трябва да е латиница, цифри и тирета.")
        if len(name) < 3:
            raise ApiError(400, "Въведете име.")
        with connect() as c:
            try:
                c.execute("INSERT INTO products(slug,name,category,pack,price_retail,stock,low_at,active,updated_at)"
                          " VALUES(?,?,?,?,?,?,?,1,?)",
                          (slug, name, str(body.get("category", "")), str(body.get("pack", "")),
                           money(body.get("price_retail")), body.get("stock"), int(body.get("low_at") or 10),
                           now_iso()))
            except sqlite3.IntegrityError:
                raise ApiError(409, "Вече има продукт с този адрес.")
            return dict(c.execute("SELECT * FROM products WHERE slug=?", (slug,)).fetchone())

    def product_update(self, slug, body):
        fields = {}
        if "price_retail" in body:
            fields["price_retail"] = money(body["price_retail"]) if body["price_retail"] not in ("", None) else None
        if "stock" in body:
            v = body["stock"]
            if v in ("", None):
                fields["stock"] = None
            else:
                try:
                    fields["stock"] = max(0, int(v))
                except (TypeError, ValueError):
                    raise ApiError(400, "Наличността трябва да е число.")
        if "low_at" in body:
            fields["low_at"] = max(0, int(body["low_at"] or 0))
        if "active" in body:
            fields["active"] = 1 if body["active"] else 0
        if not fields:
            raise ApiError(400, "Няма промени.")
        fields["updated_at"] = now_iso()
        sets = ", ".join(f"{k}=?" for k in fields)
        with connect() as c:
            cur = c.execute(f"UPDATE products SET {sets} WHERE slug=?", (*fields.values(), slug))
            if cur.rowcount == 0:
                raise ApiError(404, "Няма такъв продукт.")
            return dict(c.execute("SELECT * FROM products WHERE slug=?", (slug,)).fetchone())

    def login(self, body):
        username = str(body.get("username", "")).strip().lower()
        pw = str(body.get("password", ""))
        with connect() as c:
            row = c.execute("SELECT salt,pw FROM admins WHERE username=?", (username,)).fetchone()
            ok = False
            if row:
                _, h = hash_pw(pw, row["salt"])
                ok = hmac.compare_digest(h, row["pw"])
            else:
                hash_pw(pw, "x" * 32)  # еднакво време, без подсказка за името
            if not ok:
                raise ApiError(401, "Грешно потребителско име или парола.")
            token = secrets.token_urlsafe(32)
            c.execute("DELETE FROM sessions WHERE expires<?", (time.time(),))
            c.execute("INSERT INTO sessions(token,username,expires) VALUES(?,?,?)",
                      (token, username, time.time() + SESSION_HOURS * 3600))
        return self.send_json(200, {"user": username}, [("Set-Cookie", self.cookie(token, SESSION_HOURS * 3600))])

    def cookie(self, value, max_age):
        parts = [f"cf_admin={value}", "Path=/", "HttpOnly", "SameSite=Strict", f"Max-Age={max_age}"]
        if COOKIE_SECURE:
            parts.append("Secure")
        return "; ".join(parts)


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "create-admin":
        return create_admin(sys.argv[2])
    init_db()
    port = int(os.environ.get("PORT", "8080"))
    host = os.environ.get("HOST", "127.0.0.1")
    srv = ThreadingHTTPServer((host, port), Handler)
    print(f"Coffezy сървър на http://{host}:{port}  (магазин: {SITE}, база: {DB_PATH})")
    srv.serve_forever()


if __name__ == "__main__":
    main()
