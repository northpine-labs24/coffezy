/* Количка Coffezy: пази артикулите в браузъра на клиента (localStorage).
   API:
     Cart.add({slug, name, pack, img, price}, qty)  – добавя или увеличава
     Cart.setQty(slug, qty)                         – задава количество (0 = премахва)
     Cart.remove(slug)
     Cart.items()                                   – масив от артикули
     Cart.count()                                   – общ брой опаковки
     Cart.total()                                   – сума, или null ако има артикул без цена
     Cart.clear()
     Cart.feedback(srcImg, msg)                     – анимация към количката + банер
   Събитие "cart:change" на window при всяка промяна. */
(function () {
  var KEY = 'coffezy.cart.v1';

  // Първо localStorage (запазва се между сесиите), после sessionStorage, ако браузърът блокира първото.
  var stores = [];
  try { stores.push(window.localStorage); } catch (e) { /* блокирано */ }
  try { stores.push(window.sessionStorage); } catch (e) { /* блокирано */ }
  var memory = null;

  function read() {
    if (memory) return memory;
    for (var i = 0; i < stores.length; i++) {
      try {
        var raw = stores[i].getItem(KEY);
        if (raw != null) {
          var list = JSON.parse(raw);
          return Array.isArray(list) ? list : [];
        }
      } catch (e) { /* пропускаме това хранилище */ }
    }
    return [];
  }

  function write(list) {
    var saved = false;
    var raw = JSON.stringify(list);
    for (var i = 0; i < stores.length; i++) {
      try { stores[i].setItem(KEY, raw); saved = true; break; } catch (e) { /* пълно или блокирано */ }
    }
    if (!saved) memory = list; // крайно решение: в паметта на страницата
    paint();
    window.dispatchEvent(new CustomEvent('cart:change'));
  }

  function count() {
    return read().reduce(function (s, i) { return s + i.qty; }, 0);
  }

  function total() {
    var list = read();
    if (!list.length) return 0;
    var sum = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].price == null) return null;
      sum += Number(list[i].price) * list[i].qty;
    }
    return sum;
  }

  function add(item, qty) {
    qty = Math.max(1, parseInt(qty, 10) || 1);
    var list = read();
    var hit = list.find(function (i) { return i.slug === item.slug; });
    if (hit) {
      hit.qty = Math.min(99, hit.qty + qty);
      hit.pack = item.pack || hit.pack;
    } else {
      list.push({ slug: item.slug, name: item.name, pack: item.pack || '', img: item.img || '',
                  price: item.price == null ? null : Number(item.price), qty: Math.min(99, qty) });
    }
    write(list);
  }

  function setQty(slug, qty) {
    qty = parseInt(qty, 10) || 0;
    var list = read().map(function (i) {
      if (i.slug === slug) i.qty = Math.min(99, qty);
      return i;
    }).filter(function (i) { return i.qty > 0; });
    write(list);
  }

  function remove(slug) {
    write(read().filter(function (i) { return i.slug !== slug; }));
  }

  function clear() { write([]); }

  // Брояч в хедъра на всяка страница.
  function paint() {
    var n = count();
    document.querySelectorAll('.cart-badge').forEach(function (b) {
      b.textContent = String(n);
      b.style.display = n ? 'grid' : 'none';
    });
    document.querySelectorAll('[data-cart-link]').forEach(function (a) {
      a.setAttribute('aria-label', 'Количка, ' + n + (n === 1 ? ' опаковка' : ' опаковки'));
    });
  }

  // Обратна връзка при добавяне: летящ образ към количката, подскачане на иконата и банер.
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function bump() {
    var icon = document.querySelector('[data-cart-link]');
    var badge = document.querySelector('.cart-badge');
    if (icon && icon.animate && !reduceMotion) {
      icon.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
                   { duration: 420, easing: 'ease-out' });
    }
    if (badge && badge.animate && !reduceMotion) {
      badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }],
                    { duration: 480, easing: 'ease-out' });
    }
  }

  function fly(src) {
    var icon = document.querySelector('[data-cart-link]');
    if (!src || !icon || reduceMotion || !src.getBoundingClientRect || !src.animate) { bump(); return; }
    var s = src.getBoundingClientRect();
    var t = icon.getBoundingClientRect();
    if (!s.width || !t.width) { bump(); return; }
    var ghost = src.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.style.cssText = 'position:fixed;z-index:10000;pointer-events:none;margin:0;' +
      'left:' + s.left + 'px;top:' + s.top + 'px;width:' + s.width + 'px;height:' + s.height + 'px;' +
      'object-fit:contain;border-radius:16px;';
    document.body.appendChild(ghost);
    var dx = (t.left + t.width / 2) - (s.left + s.width / 2);
    var dy = (t.top + t.height / 2) - (s.top + s.height / 2);
    var anim = ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 120) + 'px) scale(0.55)', opacity: 0.95, offset: 0.55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.12)', opacity: 0.15 }
    ], { duration: 720, easing: 'cubic-bezier(.4,.0,.2,1)' });
    anim.onfinish = function () { ghost.remove(); bump(); };
  }

  var toastTimer = null;
  function toast(text) {
    var el = document.getElementById('cart-toast');
    if (!el) {
      el = document.createElement('a');
      el.id = 'cart-toast';
      el.href = '/kolichka/';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;z-index:10001;transform:translate(-50%,140%);' +
        'display:flex;align-items:center;gap:12px;background:#38180F;color:#FFFFFF;border-radius:999px;' +
        'padding:14px 22px;font:600 15px Commissioner,system-ui,sans-serif;box-shadow:0 18px 40px rgba(56,24,15,.3);' +
        'white-space:nowrap;transition:transform .45s cubic-bezier(.2,.8,.2,1);';
      document.body.appendChild(el);
    }
    el.innerHTML = '';
    var dot = document.createElement('span');
    dot.textContent = '✓';
    dot.style.cssText = 'display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#2F6B3C;font-size:14px;';
    var label = document.createElement('span');
    label.textContent = text;
    var link = document.createElement('span');
    link.textContent = 'Виж количката →';
    link.style.cssText = 'color:#E3A877;margin-left:4px;';
    el.appendChild(dot); el.appendChild(label); el.appendChild(link);
    requestAnimationFrame(function () { el.style.transform = 'translate(-50%,0)'; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.transform = 'translate(-50%,140%)'; }, 2800);
  }

  // Вика се след Cart.add: src = снимката на продукта, msg = текст на банера.
  function feedback(src, msg) {
    fly(src);
    toast(msg || 'Добавено в количката');
  }

  window.Cart = { add: add, setQty: setQty, remove: remove, clear: clear,
                  items: read, count: count, total: total, feedback: feedback };

  window.addEventListener('storage', function (e) { if (e.key === KEY) { paint(); window.dispatchEvent(new CustomEvent('cart:change')); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
  else paint();
})();
