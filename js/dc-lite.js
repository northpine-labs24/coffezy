/*
 * dc-lite.js – малък рендерер за страниците на Coffezy, изнесени от дизайна.
 *
 * Всяка страница съдържа един или повече <template data-dc="..."> (HTML с
 * {{ полета }}, <sc-for> и <sc-if>) и до него <script type="text/x-dc">
 * с class Component extends DCLogic { renderVals() { ... } }.
 * Ако шаблоните са няколко, data-media избира кой да се покаже
 * (например настолен дизайн на компютър и мобилен на телефон).
 *
 * Как да редактирате: сменяйте текстовете директно в <template>.
 * Списъците (продукти, въпроси и т.н.) са в renderVals() в <script>.
 */
(function () {
  "use strict";

  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var ANY = /\{\{\s*([^}]+?)\s*\}\}/g;
  var EVENTS = ["click", "input", "change", "keydown", "keyup", "focusin", "focusout", "ended", "play", "pause", "submit", "scroll"];

  function lookup(scope, path) {
    path = String(path).trim();
    if (path === "true") return true;
    if (path === "false") return false;
    if (path === "null") return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    return path.split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, scope);
  }

  function interp(str, scope) {
    return str.replace(ANY, function (_, p) {
      var v = lookup(scope, p);
      return v == null || v === false ? "" : String(v);
    });
  }

  // ---- DCLogic: базовият клас, който страниците наследяват -----------------
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var upd = typeof patch === "function" ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, upd);
    if (this.__mount) this.__mount.schedule();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__mount) this.__mount.schedule(); };
  window.DCLogic = DCLogic;

  // ---- шаблон -> DOM -------------------------------------------------------
  function build(node, scope, out, refs) {
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      out.appendChild(document.createTextNode(t.indexOf("{{") < 0 ? t : interp(t, scope)));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;

    if (tag === "sc-for") {
      var lm = (node.getAttribute("list") || "").match(WHOLE);
      var list = (lm && lookup(scope, lm[1])) || [];
      var as = node.getAttribute("as") || "item";
      for (var i = 0; i < list.length; i++) {
        var s = Object.create(scope);
        s[as] = list[i];
        s.$index = i;
        node.childNodes.forEach(function (c) { build(c, s, out, refs); });
      }
      return;
    }
    if (tag === "sc-if") {
      var vm = (node.getAttribute("value") || "").match(WHOLE);
      if (vm && lookup(scope, vm[1])) node.childNodes.forEach(function (c) { build(c, scope, out, refs); });
      return;
    }

    var el = node.namespaceURI && node.namespaceURI !== "http://www.w3.org/1999/xhtml"
      ? document.createElementNS(node.namespaceURI, node.localName)
      : document.createElement(node.localName);

    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a], name = at.name, val = at.value;
      if (name.indexOf("hint-") === 0) continue;
      var m = val.match(WHOLE);
      if (m) {
        var v = lookup(scope, m[1]);
        if (name === "ref") { if (typeof v === "function") refs.push([v, el]); continue; }
        if (name.length > 2 && name.indexOf("on") === 0) {
          if (typeof v === "function") { el.__dc = el.__dc || {}; el.__dc[name.slice(2)] = v; }
          continue;
        }
        if (v === false || v == null) continue;
        el.setAttribute(name, v === true ? "" : String(v));
      } else if (val.indexOf("{{") >= 0) {
        el.setAttribute(name, interp(val, scope));
      } else {
        el.setAttribute(name, val);
      }
    }
    var kids = node.localName === "template" ? node.content.childNodes : node.childNodes;
    kids.forEach(function (c) { build(c, scope, el, refs); });
    out.appendChild(el);
  }

  // ---- промяна на страницата без пълно презареждане -------------------------
  function sameKind(x, y) {
    return x && x.nodeType === y.nodeType && (x.nodeType !== 1 || x.localName === y.localName);
  }
  function morph(a, b) {
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    var i, at;
    for (i = a.attributes.length - 1; i >= 0; i--) {
      at = a.attributes[i];
      if (at.name === "open" && a.localName === "details") continue; // отворените въпроси остават отворени
      if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    }
    for (i = 0; i < b.attributes.length; i++) {
      at = b.attributes[i];
      if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
    a.__dc = b.__dc;
    var ac = Array.prototype.slice.call(a.childNodes), bc = Array.prototype.slice.call(b.childNodes);
    for (i = 0; i < bc.length; i++) {
      if (sameKind(ac[i], bc[i])) morph(ac[i], bc[i]);
      else if (ac[i]) a.replaceChild(bc[i], ac[i]);
      else a.appendChild(bc[i]);
    }
    for (; i < ac.length; i++) a.removeChild(ac[i]);
  }

  // ---- монтиране -------------------------------------------------------------
  function Mount(root, tpl, code) {
    var defaults = {};
    try {
      var dp = JSON.parse(tpl.getAttribute("data-props") || "{}");
      Object.keys(dp).forEach(function (k) { if (k[0] !== "$" && "default" in dp[k]) defaults[k] = dp[k].default; });
    } catch (e) { /* без настройки */ }
    var Component = new Function("DCLogic", code + "\n;return Component;")(DCLogic);
    this.root = root;
    this.tpl = tpl;
    this.comp = new Component(defaults);
    this.comp.__mount = this;
    this.pending = false;
    this.first = true;
    this.render();
  }
  Mount.prototype.schedule = function () {
    var self = this;
    if (self.pending) return;
    self.pending = true;
    (window.requestAnimationFrame || setTimeout)(function () { self.pending = false; self.render(); });
  };
  Mount.prototype.render = function () {
    var vals;
    try { vals = this.comp.renderVals() || {}; } catch (e) { console.error("[dc-lite] renderVals", e); return; }
    var refs = [], fresh = document.createElement("div");
    this.tpl.content.childNodes.forEach(function (c) { build(c, vals, fresh, refs); });
    if (this.first) {
      while (this.root.firstChild) this.root.removeChild(this.root.firstChild);
      while (fresh.firstChild) this.root.appendChild(fresh.firstChild);
      refs.forEach(function (r) { r[0](r[1]); });
      this.first = false;
    } else {
      morph(this.root, fresh);
    }
  };

  function dispatch(root, e) {
    var stopped = false, el = e.target;
    var proxy = null;
    while (el && el !== root.parentNode && !stopped) {
      var h = el.__dc && el.__dc[e.type];
      if (h) {
        var cur = el;
        proxy = new Proxy(e, {
          get: function (t, k) {
            if (k === "currentTarget") return cur;
            if (k === "stopPropagation") return function () { stopped = true; t.stopPropagation(); };
            var v = t[k];
            return typeof v === "function" ? v.bind(t) : v;
          }
        });
        try { h(proxy); } catch (err) { console.error("[dc-lite] handler", err); }
      }
      el = el.parentNode;
    }
  }

  function start() {
    var root = document.getElementById("app");
    if (!root) return;
    var tpls = Array.prototype.slice.call(document.querySelectorAll("template[data-dc]"));
    if (!tpls.length) return;

    EVENTS.forEach(function (type) {
      root.addEventListener(type, function (e) {
        if (type === "submit") e.preventDefault(); // формите не презареждат страницата
        dispatch(root, e);
      }, true);
    });

    var current = null, mount = null;
    function pick() {
      for (var i = 0; i < tpls.length; i++) {
        var q = tpls[i].getAttribute("data-media");
        if (!q || window.matchMedia(q).matches) return tpls[i];
      }
      return tpls[tpls.length - 1];
    }
    function apply() {
      var tpl = pick();
      if (tpl === current) return;
      current = tpl;
      var code = document.querySelector('script[type="text/x-dc"][data-for="' + tpl.getAttribute("data-dc") + '"]');
      mount = new Mount(root, tpl, code ? code.textContent : "class Component extends DCLogic { renderVals() { return {}; } }");
    }
    apply();
    tpls.forEach(function (t) {
      var q = t.getAttribute("data-media");
      if (q && window.matchMedia(q).addEventListener) window.matchMedia(q).addEventListener("change", apply);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
