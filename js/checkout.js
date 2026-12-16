/* Страница "Поръчка": валидация, обобщение и изпращане.
   Поръчката се изпраща с POST (JSON) към адреса в ORDER_ENDPOINT.
   Ако адресът е празен, сайтът НЕ приема поръчката и показва съобщение – иначе
   клиентът би видял потвърждение, което никой не получава.
   Адресът се задава в poruchka/index.html (window.COFFEZY_ORDER_ENDPOINT). */
(function () {
  var form = document.getElementById('checkout-form');
  if (!form) return;

  var ENDPOINT = window.COFFEZY_ORDER_ENDPOINT || '';
  var itemsBox = document.getElementById('items');
  var sumBox = document.getElementById('sum');
  var submit = document.getElementById('submit');
  var banner = document.getElementById('banner');
  var EUR = function (v) { return '€ ' + Number(v).toFixed(2).replace('.', ','); };

  function items() { return Cart.items(); }

  function renderSummary() {
    var list = items();
    itemsBox.innerHTML = '';
    if (!list.length) {
      var p = document.createElement('p');
      p.textContent = 'Количката е празна.';
      p.style.color = '#6A5D54';
      itemsBox.appendChild(p);
      submit.disabled = true;
      sumBox.textContent = '—';
      return;
    }
    submit.disabled = false;
    list.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'it';
      var a = document.createElement('span');
      a.textContent = it.name + ' × ' + it.qty;
      var b = document.createElement('span');
      b.textContent = it.price == null ? 'при потвърждение' : EUR(it.price * it.qty);
      row.appendChild(a); row.appendChild(b);
      itemsBox.appendChild(row);
    });
    var t = Cart.total();
    sumBox.textContent = t == null ? 'при потвърждение' : EUR(t);
  }

  // Валидация: връща true, ако всичко е наред, и показва грешките до полетата.
  var RULES = {
    name: function (v) { return v.trim().length >= 3 ? '' : 'Въведете име и фамилия.'; },
    phone: function (v) { return /^[+0-9 ()-]{7,20}$/.test(v.trim()) && (v.replace(/\D/g, '').length >= 7) ? '' : 'Въведете валиден телефон.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Въведете валиден имейл.'; },
    city: function (v) { return v.trim().length >= 2 ? '' : 'Въведете град.'; },
    address: function (v) { return v.trim().length >= 5 ? '' : 'Въведете адрес.'; }
  };

  function validate() {
    var ok = true;
    var first = null;
    Object.keys(RULES).forEach(function (name) {
      var input = form.elements[name];
      var wrap = input.closest('.field');
      var msg = RULES[name](input.value || '');
      wrap.classList.toggle('bad', !!msg);
      wrap.querySelector('.err').textContent = msg;
      if (msg) { ok = false; if (!first) first = input; }
    });
    if (first) first.focus();
    return ok;
  }

  function showBanner(text) {
    banner.textContent = text;
    banner.classList.toggle('on', !!text);
  }

  // Адресът на полето за адрес се сменя според избрания начин на доставка.
  form.elements.delivery.forEach(function (r) {
    r.addEventListener('change', function () {
      document.getElementById('addr-label').textContent =
        form.elements.delivery.value === 'office'
          ? 'Офис на куриера (град и адрес на офиса)'
          : 'Адрес (улица, номер, вход, етаж, апартамент)';
    });
  });

  function buildOrder() {
    var v = function (n) { return (form.elements[n].value || '').trim(); };
    var id = 'CF' + Date.now().toString(36).toUpperCase().slice(-6);
    var list = items();
    var total = Cart.total();
    return {
      id: id,
      createdAt: new Date().toISOString(),
      customer: { name: v('name'), phone: v('phone'), email: v('email') },
      delivery: {
        method: form.elements.delivery.value,
        city: v('city'),
        address: v('address')
      },
      payment: form.elements.payment.value,
      note: v('note'),
      items: list.map(function (it) {
        return { slug: it.slug, name: it.name, pack: it.pack, qty: it.qty, price: it.price };
      }),
      total: total
    };
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    showBanner('');
    if (!items().length) { showBanner('Количката е празна.'); return; }
    if (!validate()) return;

    if (!ENDPOINT) {
      showBanner('Поръчките още не могат да се изпращат от сайта. Моля, свържете се с нас по телефон или имейл, за да я направим.');
      return;
    }

    var order = buildOrder();
    submit.disabled = true;
    submit.textContent = 'Изпращане…';
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
        return d;
      });
    }).then(function (d) {
      var id = d.id || order.id;
      try { sessionStorage.setItem('coffezy.lastOrder', id); } catch (err) { /* без потвърждение с номер */ }
      Cart.clear();
      // Картово плащане: клиентът отива на защитената страница на Revolut и се връща на потвърждението.
      window.location.href = d.checkoutUrl || ('/poruchka/blagodarim/?order=' + encodeURIComponent(id));
    }).catch(function (err) {
      submit.disabled = false;
      submit.textContent = 'Изпрати поръчката';
      showBanner(err.message && err.message.indexOf('HTTP') !== 0
        ? err.message
        : 'Не успяхме да изпратим поръчката. Количката ви е запазена – опитайте отново.');
    });
  });

  window.addEventListener('cart:change', renderSummary);
  renderSummary();
})();
