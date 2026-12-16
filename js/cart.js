/* Количка Coffezy: пази артикулите в браузъра на клиента (localStorage).
   API:
     Cart.add({slug, name, pack, img, price}, qty)  – добавя или увеличава
     Cart.setQty(slug, qty)                         – задава количество (0 = премахва)
     Cart.remove(slug)
     Cart.items()                                   – масив от артикули
     Cart.count()                                   – общ брой опаковки
     Cart.total()                                   – сума, или null ако има артикул без цена
     Cart.clear()
   Събитие "cart:change" на window при всяка промяна. */
(function () {
  var KEY = 'coffezy.cart.v1';

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* няма достъп до хранилището */ }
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

  window.Cart = { add: add, setQty: setQty, remove: remove, clear: clear,
                  items: read, count: count, total: total };

  window.addEventListener('storage', function (e) { if (e.key === KEY) { paint(); window.dispatchEvent(new CustomEvent('cart:change')); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
  else paint();
})();
