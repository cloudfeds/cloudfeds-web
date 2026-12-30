(function () {
  'use strict';
  /* ---------- service calls ---------- */
  var C = window.CF_CONFIG || {}, dec = function (k) { try { return k ? atob(k.split('').reverse().join('')) : ''; } catch (e) { return ''; } };
  var OFFLINE = 'Online submissions are not available right now. Please email info@cloudfeds.com or call +1 (703) 592-6493.';
  function api(fn, data, token) {
    var url = dec(C.k); if (!url) return Promise.reject(new Error(OFFLINE));
    var ctl = window.AbortController ? new AbortController() : null, t = ctl && setTimeout(function () { ctl.abort(); }, 60000);
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, data: data || {}, token: token }), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .catch(function () { throw new Error('We could not reach the server. Please try again, or email info@cloudfeds.com.'); })
      .then(function (r) { clearTimeout(t); if (!r || !r.ok) { var e = new Error((r && r.error) || OFFLINE); e.code = r && r.code; throw e; } return r.data; });
  }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- forms: CF.form(form, fn, build, done) ---------- */
  function form(f, fn, build, done) {
    var st = f.querySelector('.st'), b = f.querySelector('button[type=submit]'), label = b.textContent; f.noValidate = true;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var first = null;
      [].forEach.call(f.elements, function (el) {
        if (!el.name || !el.id) return; var box = f.querySelector('#' + el.id + '-e'), ok = el.checkValidity(); if (!box) return;
        el.setAttribute('aria-invalid', !ok); el.setAttribute('aria-describedby', el.id + '-e');
        box.textContent = ok ? '' : el.validity.valueMissing ? (el.type === 'checkbox' ? 'Please tick this box to continue.' : 'This field is required.') : el.validity.typeMismatch ? 'Enter a valid ' + (el.type === 'email' ? 'email address.' : 'web address, starting with https://') : el.validationMessage;
        if (!ok && !first) first = el;
      });
      if (first) { st.className = 'st full bad'; st.textContent = 'Please correct the marked fields.'; first.focus(); return; }
      b.disabled = true; b.textContent = 'Sending…'; st.className = 'st full'; st.textContent = '';
      Promise.resolve().then(function () { return build(f); }).then(function (d) { d.page = location.pathname; return api(fn, d); })
        .then(function (r) { if (window.gtag) window.gtag('event', 'generate_lead', { form: fn }); done(r); }, function (err) { st.className = 'st full bad'; st.textContent = err.message; })
        .then(function () { b.disabled = false; b.textContent = label; });
    });
  }
  function done(title, r) {
    var b = document.getElementById('box'); b.innerHTML = '<div class="done" tabindex="-1"><h2>' + esc(title) + '</h2><p>' + esc(r.message) + '</p><p class="ref-n">Reference ' + esc(r.ref) + '</p></div>'; b.firstChild.focus(); b.scrollIntoView({ block: 'center' });
  }
  window.CF = { api: api, form: form, done: done };

  /* ---------- menu ---------- */
  function menu() {
    var top = document.querySelector('header.top'); if (!top) return;
    var items = [].slice.call(top.querySelectorAll('.nav .has')), bg = top.querySelector('.burger'), dr = document.getElementById('drawer');
    function shut(x) { items.forEach(function (li) { if (li !== x) { li.classList.remove('open'); li.querySelector('.tg').setAttribute('aria-expanded', 'false'); } }); }
    items.forEach(function (li) { var b = li.querySelector('.tg'); b.addEventListener('click', function () { var o = !li.classList.contains('open'); shut(li); li.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }); });
    function drawer(o) { dr.hidden = !o; bg.setAttribute('aria-expanded', o); bg.setAttribute('aria-label', o ? 'Close menu' : 'Menu'); document.documentElement.style.overflow = o ? 'hidden' : ''; }
    bg.addEventListener('click', function () { drawer(dr.hidden); });
    dr.addEventListener('click', function (e) { if (e.target.closest('a')) drawer(false); });
    if (window.matchMedia) matchMedia('(min-width:1141px)').addEventListener('change', function (e) { if (e.matches) drawer(false); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) drawer(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { shut(); if (!dr.hidden) { drawer(false); bg.focus(); } } });
    document.addEventListener('click', function (e) { if (!top.contains(e.target)) shut(); });
  }

  /* ---------- announcement ---------- */
  function banner(b) {
    if (!b || !b.text) return; var key = 'cf-banner-' + b.id; try { if (sessionStorage.getItem(key)) return; } catch (e) {}
    var d = document.createElement('div'); d.className = 'banner'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Announcement'); d.appendChild(document.createTextNode(b.text));
    if (/^(https?:\/\/|\/(?!\/))/.test(b.link || '')) { var a = document.createElement('a'); a.href = b.link; a.textContent = b.linkText || 'Learn more'; d.appendChild(a); }
    var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss announcement'); x.textContent = '×'; x.onclick = function () { d.remove(); try { sessionStorage.setItem(key, 1); } catch (e) {} }; d.appendChild(x);
    document.body.insertBefore(d, document.body.firstChild);
  }

  /* ---------- jobs page: follow the openings kept in the console ---------- */
  function jobs() {
    var box = document.getElementById('joblist'); if (!box) return;
    api('jobs').then(function (list) {
      var li = function (a) { return (a || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); };
      box.innerHTML = list.length ? list.map(function (j) {
        var m = [j.location].concat(j.meta && j.meta.length ? j.meta : [j.type]).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
        return '<article class="job" data-job="' + esc(j.id) + '"><div class="jh"><div><h2>' + esc(j.title) + '</h2><p class="jm">' + m + '</p></div><a class="b" href="/apply/?job=' + encodeURIComponent(j.id) + '">Apply<span class="vh"> for ' + esc(j.title) + '</span></a></div><p>' + esc(j.summary) + '</p><details><summary>Responsibilities and qualifications</summary><div class="jd"><div><h3>What you will do</h3><ul>' + li(j.responsibilities) + '</ul></div><div><h3>What you bring</h3><ul>' + li(j.qualifications) + '</ul></div></div></details></article>';
      }).join('') : '<p class="lead">No openings right now. Send a general application below and we will keep it on file.</p>';
    }, function () {});
  }

  /* ---------- demos: a reset in the middle of a run would mix two runs, so it waits ---------- */
  function demos() {
    document.querySelectorAll('.demo').forEach(function (d) {
      var run = d.querySelector('.run'), rst = d.querySelector('.rst'); if (!run || !rst) return;
      var set = function () { var on = /Running/.test(run.textContent); rst.disabled = on; run.setAttribute('aria-busy', on); d.querySelectorAll('.mode,.timeline button').forEach(function (b) { b.disabled = on; }); };
      new MutationObserver(set).observe(run, { childList: true, characterData: true, subtree: true });
    });
  }

  function init() {
    menu(); jobs(); demos();
    if (document.querySelector('.top .nav') && dec(C.k)) { var K = 'cf-pub', c = null; try { c = JSON.parse(sessionStorage.getItem(K)); } catch (e) {} if (c && Date.now() - c.t < 3e5) banner(c.b); else api('banner').then(function (b) { try { sessionStorage.setItem(K, JSON.stringify({ t: Date.now(), b: b })); } catch (e) {} banner(b); }, function () {}); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
