(function () {
  'use strict';
  var CFG = window.LB_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G_PER_LOAD = 300;

  window.dataLayer = window.dataLayer || [];
  function track(event, data) { var o = { event: event }; for (var k in data) o[k] = data[k]; window.dataLayer.push(o); }

  /* ---------- formatação ---------- */
  var nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  var nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  var nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var brl = function (x) { return 'R$ ' + nf2.format(x); };
  var brl0 = function (x) { return 'R$ ' + nf0.format(Math.round(x)); };

  function parseBR(s, integer) {
    s = String(s || '').trim().replace(/\s|R\$/g, '');
    if (!s) return null;
    if (integer) { s = s.replace(/[.,](?=\d{3}(\D|$))/g, ''); return /^\d+$/.test(s) ? Number(s) : NaN; }
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }

  /* ---------- grade de fundo ---------- */
  $$('.sec[data-label]').forEach(function (sec) {
    var gl = document.createElement('div'); gl.className = 'gl'; gl.setAttribute('aria-hidden', 'true');
    var html = '<div class="gl-in">';
    for (var k = 0; k <= 4; k++) html += '<span class="x" style="left:calc(var(--g) + (100% - 2 * var(--g)) * ' + (k / 4) + ')"></span>';
    html += '<span class="lbl">' + sec.getAttribute('data-label') + '</span></div>';
    gl.innerHTML = html;
    sec.insertBefore(gl, sec.firstChild);
  });

  /* ---------- relógio ---------- */
  var clock = $('#clock');
  function tick() { try { clock.textContent = 'BRT ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }); } catch (e) {} }
  if (clock) { tick(); setInterval(tick, 30000); }

  /* ---------- cursor com qualidades ---------- */
  var cur = $('.cursor'), curLabel = $('.cursor-label');
  if (cur && window.matchMedia('(pointer: fine)').matches && !reduce) {
    var mx = -100, my = -100, cx = -100, cy = -100;
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      var t = e.target.closest && e.target.closest('[data-cursor]');
      var interactive = e.target.closest && e.target.closest('input, button, a, label, select, textarea, .calc');
      if (t && !interactive) { curLabel.textContent = t.getAttribute('data-cursor'); cur.classList.add('has-label'); }
      else cur.classList.remove('has-label');
      cur.style.opacity = interactive && interactive.closest('.calc') ? '0' : '1';
    }, { passive: true });
    document.addEventListener('mouseleave', function () { mx = my = -100; });
    (function loop() { cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22; cur.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)'; requestAnimationFrame(loop); })();
  }

  /* ---------- menu lateral ---------- */
  var rail = $('.rail');
  var navLinks = $$('[data-nav]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        navLinks.forEach(function (a) { var on = a.getAttribute('data-nav') === id; a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) { var s = document.getElementById(a.getAttribute('data-nav')); if (s) io.observe(s); });
  }
  $$('[data-focus-calc]').forEach(function (a) {
    a.addEventListener('click', function () { setTimeout(function () { var f = $('#f1'); if (f && !f.hidden) $('#in-p').focus({ preventScroll: true }); }, reduce ? 0 : 600); });
  });

  /* ---------- calculadora ---------- */
  var f1 = $('#f1'), f2 = $('#f2'), f3 = $('#f3');
  var inP = $('#in-p'), inV = $('#in-V'), hook = $('#hook');
  var state = { p: null, V: null, leadId: null, result: null };
  var started = false;

  function setErr(form, field, msg) {
    var box = form.querySelector('[data-field="' + field + '"]'); if (!box) return;
    box.classList.toggle('bad', !!msg);
    var e = box.querySelector('.error'); if (e) e.textContent = msg || '';
    var inp = box.querySelector('input'); if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function show(step) {
    [f1, f2, f3].forEach(function (s) { s.hidden = s !== step; });
    step.classList.remove('enter'); void step.offsetWidth; step.classList.add('enter');
    var bars = $$('.calc-progress i');
    bars[0].classList.add('on'); bars[1].classList.toggle('on', step !== f1);
  }

  function updateHook() {
    var p = parseBR(inP.value), V = parseBR(inV.value, true);
    if (p > 0 && V > 0) {
      var month = p * G_PER_LOAD / 1000 * V;
      hook.classList.add('live');
      hook.innerHTML = '<span>Hoje, cerca de <b>' + brl0(month) + ' por mês</b> viram filme descartado.</span>';
    } else {
      hook.classList.remove('live');
      hook.innerHTML = '<span>Considerando cerca de 300 g de filme por carga.</span>';
    }
  }
  [inP, inV].forEach(function (el) {
    el.addEventListener('input', function () {
      if (!started) { started = true; track('calc_start', {}); }
      setErr(f1, el.name, '');
      updateHook();
    });
  });
  inV.addEventListener('blur', function () { var v = parseBR(inV.value, true); if (v > 0) inV.value = nf0.format(v); });
  inP.addEventListener('blur', function () { var v = parseBR(inP.value); if (v > 0) inP.value = nf2.format(v); });

  f1.addEventListener('submit', function (e) {
    e.preventDefault();
    var p = parseBR(inP.value), V = parseBR(inV.value, true), ok = true;
    if (!(p > 0) || p > 1000) { setErr(f1, 'p', p === null ? 'Informe o preço do kg do stretch.' : 'Use um valor como 18,00.'); ok = false; }
    if (!(V > 0) || V > 1e7) { setErr(f1, 'V', V === null ? 'Informe quantas cargas por mês.' : 'Use um número inteiro, como 1.000.'); ok = false; }
    if (!ok) { var bad = f1.querySelector('.bad input'); if (bad) bad.focus(); return; }
    state.p = p; state.V = V;
    track('calc_step1_submit', { cargas_faixa: V < 200 ? '<200' : V < 1000 ? '200-999' : V < 5000 ? '1000-4999' : '5000+' });
    if (state.result) { // já cadastrado: recalcula sem pedir o formulário de novo
      sendLead(true); return;
    }
    show(f2); $('#f2-title').focus();
  });
  $('#back1').addEventListener('click', function () { show(f1); inP.focus(); });
  $('#redo').addEventListener('click', function () { show(f1); inP.focus(); });

  var tel = $('#in-tel');
  tel.addEventListener('input', function () {
    var d = tel.value.replace(/\D/g, '').slice(0, 11), o = d;
    if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 6) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length === 11 ? 7 : 6) + '-' + d.slice(d.length === 11 ? 7 : 6);
    tel.value = o; setErr(f2, 'tel', '');
  });
  ['nome', 'email'].forEach(function (n) { $('#in-' + n).addEventListener('input', function () { setErr(f2, n, ''); }); });

  function contact() {
    return {
      nome: $('#in-nome').value.trim(),
      email: $('#in-email').value.trim(),
      telefone: tel.value.replace(/\D/g, ''),
      empresa: $('#in-empresa').value.trim(),
      optinMarketing: $('#in-optin').checked
    };
  }
  function validContact(c) {
    var ok = true;
    if (c.nome.length < 2) { setErr(f2, 'nome', 'Informe seu nome.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) { setErr(f2, 'email', c.email ? 'Confira o formato do e-mail.' : 'Informe seu e-mail.'); ok = false; }
    if (!(c.telefone.length === 10 || c.telefone.length === 11)) { setErr(f2, 'tel', 'Informe um telefone com DDD.'); ok = false; }
    return ok;
  }
  function acquisition() {
    var q = new URLSearchParams(location.search), a = { page: location.pathname, referrer: document.referrer ? new URL(document.referrer).hostname : '' };
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) a[k] = q.get(k); });
    return a;
  }
  function uid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'lb-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10); }

  function localEstimate() {
    return new Promise(function (resolve, reject) {
      function go() { resolve(window.LBCalc.estimate({ p: state.p, V: state.V })); }
      if (window.LBCalc) return go();
      var s = document.createElement('script'); s.src = 'api/_calc.js'; s.onload = go; s.onerror = reject; document.head.appendChild(s);
    });
  }
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';

  function sendLead(recalc) {
    var alertBox = $('#f2-alert'), btn = $('#btn-lead');
    alertBox.classList.remove('on');
    var c = recalc ? state.contact : contact();
    if (!recalc && !validContact(c)) { var bad = f2.querySelector('.bad input'); if (bad) bad.focus(); return; }
    state.contact = c;
    state.leadId = state.leadId || uid();
    btn.disabled = true; btn.querySelector('span').textContent = 'Calculando…';
    if (!recalc) track('lead_submit', {});
    var body = JSON.stringify({ leadId: recalc ? uid() : state.leadId, contact: c, inputs: { p: state.p, V: state.V }, website: $('#in-website').value, acquisition: acquisition() });

    fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (r.ok && j && j.ok && j.result) return j.result;
          if (isLocal && (!j || r.status === 404 || r.status === 501)) return localEstimate(); // prévia local sem API
          var err = new Error('lead'); err.fields = j && j.fields; throw err;
        });
      }, function () { if (isLocal) return localEstimate(); throw new Error('network'); })
      .then(function (res) {
        btn.disabled = false; btn.querySelector('span').textContent = 'Liberar meu resultado';
        if (!res || !res.ok) throw new Error('calc');
        state.result = res;
        if (!recalc) track('lead_success', {});
        renderResult(res);
        show(f3); $('#f3-title').focus();
      })
      .catch(function (err) {
        btn.disabled = false; btn.querySelector('span').textContent = 'Liberar meu resultado';
        if (err.fields) { for (var k in err.fields) setErr(err.fields.p || err.fields.V ? f1 : f2, k, err.fields[k]); if (err.fields.p || err.fields.V) show(f1); }
        if (recalc) show(f2);
        alertBox.textContent = 'Não conseguimos enviar agora. Confira sua conexão e tente de novo.';
        alertBox.classList.add('on');
      });
  }
  f2.addEventListener('submit', function (e) { e.preventDefault(); sendLead(false); });

  /* ---------- resultado ---------- */
  var ICON = function (id) { return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  function tile(icon, big, label, cls) { return '<div class="tile ' + (cls || '') + '"><div class="ic">' + ICON(icon) + '</div><div class="tx"><b>' + big + '</b><span>' + label + '</span></div></div>'; }

  function renderResult(r) {
    var sec = $('#resultado'); sec.hidden = false;
    var y = r.year, positive = y.outcome === 'positive';
    var stretchYear = y.stretchTotal, bandYear = y.bandTotal;

    if (positive) {
      $('#r-big').textContent = nf0.format(Math.round(y.savingsTotal));
      $('#r-big-label').textContent = 'de economia em 12 meses trocando o filme por ' + nf0.format(r.straps) + ' cintas LogistikBand.';
      $('#f3-value').textContent = brl0(y.savingsTotal);
    } else {
      $('#r-big').textContent = nf0.format(Math.round(stretchYear));
      $('#r-big-label').textContent = 'é o gasto anual estimado com filme. Com esses números, as cintas não se pagam em 12 meses; fale com a equipe para avaliar sua operação.';
      $('#f3-value').textContent = brl0(stretchYear) + '/ano';
      $('#f3-title').textContent = 'Gasto anual com filme';
    }
    $('#r-a').textContent = brl0(stretchYear);
    $('#r-b').textContent = brl0(bandYear);
    var max = Math.max(stretchYear, bandYear) || 1;
    requestAnimationFrame(function () {
      $('#bar-a').style.width = (stretchYear / max * 100) + '%';
      $('#bar-b').style.width = (bandYear / max * 100) + '%';
    });
    $('#r-bars-note').textContent = 'Custo em 12 meses. ' + (y.purchasesPerSet > 1 ? 'Inclui ' + y.purchasesPerSet + ' compras por conjunto.' : 'As cintas são compradas uma vez.');

    var pay;
    if (!r.paysWithinLife) pay = tile('i-cycle', 'Não se paga', 'dentro da vida útil, com esses números', 'muted');
    else if (r.paybackDays != null && r.paybackDays < 60) pay = tile('i-cycle', nf0.format(Math.max(1, Math.ceil(r.paybackDays))) + ' dias', 'para as cintas se pagarem (' + r.paybackFirstUse + 'º uso)');
    else pay = tile('i-cycle', nf1.format(r.paybackMonths) + ' meses', 'para as cintas se pagarem (' + r.paybackFirstUse + 'º uso)');

    $('#tiles').innerHTML = [
      positive ? tile('i-up', nf0.format(Math.floor(y.savingsPct)) + '%', 'de economia em 12 meses') : tile('i-up', '—', 'sem economia em 12 meses', 'muted'),
      r.life.costMultiple > 1 ? tile('i-times', nf0.format(Math.floor(r.life.costMultiple)) + 'x', 'mais barato que o filme na vida útil (750 usos)') : tile('i-times', nf1.format(r.life.costMultiple) + 'x', 'custo do filme ÷ cintas na vida útil', 'muted'),
      pay,
      tile('i-strap', nf0.format(r.straps) + ' cintas', nf0.format(r.sets) + ' conjuntos de 2 para ' + nf0.format(state.V) + ' cargas/mês', 'alt'),
      tile('i-coin', brl(r.pricePerStrap), 'por cinta · investimento de ' + brl0(r.investTotal), 'alt'),
      tile('i-leaf', nf0.format(r.filmKgYear) + ' kg', 'de filme a menos por ano', 'alt')
    ].join('');

    var a = r.assumptions;
    $('#r-assume').innerHTML = '<ul>' +
      '<li>Você informou: ' + brl(state.p) + ' por kg de stretch e ' + nf0.format(state.V) + ' cargas por mês.</li>' +
      '<li>Filme por carga: ' + a.g + ' g (estimativa). Custo de filme por carga: ' + brl(r.stretchPerUse) + '.</li>' +
      '<li>Cintas: ' + a.q + ' por carga, ' + brl(a.u) + ' cada (referência para compras acima de 300 un.).</li>' +
      '<li>Cada conjunto volta para uma nova carga a cada dia útil (' + a.usesPerMonth + ' por mês), por isso ' + nf0.format(r.sets) + ' conjuntos.</li>' +
      '<li>Vida útil: ' + nf0.format(a.L) + ' usos por conjunto (cerca de ' + nf0.format(Math.round(r.lifeMonths)) + ' meses neste ritmo).</li>' +
      '<li>Estimativa só de materiais. Mão de obra, frete, impostos e logística de retorno não entram.</li></ul>';

    track('result_view', { outcome: y.outcome });
  }

  $('#btn-sales').addEventListener('click', function (e) {
    track('sales_click', {});
    if (CFG.salesUrl) { this.href = CFG.salesUrl; this.target = '_blank'; this.rel = 'noopener'; return; }
    e.preventDefault(); $('#sales-ok').hidden = false;
  });
  $$('[data-privacy]').forEach(function (a) { if (CFG.privacyUrl) { a.href = CFG.privacyUrl; a.target = '_blank'; a.rel = 'noopener'; } });

  /* ---------- scroll: vantagens, camadas, clientes, menu móvel ---------- */
  var adv = $('.adv-track'), advItems = $$('.adv-item'), advImgs = $$('.adv-media img'), advDots = $$('.adv-dots li');
  var advCount = $('#adv-count'), arcPath = $('#arc-path'), arcA = $('#arc-a'), arcB = $('#arc-b'), pill = $('#arc-pill');
  var ARC = [{ f: .98, t: '−98%' }, { f: 1, t: '750x' }, { f: 1, t: '0 kg' }, { f: .02, t: '15º' }];
  var advIdx = -1, arcCur = 0, arcFrom = 0, arcTo = 0, arcT0 = 0;
  var CX = 200, CY = 260, R = 150;
  function pt(f) { var a = -Math.PI / 2 + f * Math.PI * 2; return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; }
  function drawArc(f) {
    f = Math.max(0.001, Math.min(0.9999, f));
    var s = pt(0), e = pt(f);
    arcPath.setAttribute('d', 'M' + s[0] + ' ' + s[1] + ' A' + R + ' ' + R + ' 0 ' + (f > .5 ? 1 : 0) + ' 1 ' + e[0] + ' ' + e[1]);
    arcA.setAttribute('cx', s[0]); arcA.setAttribute('cy', s[1]);
    arcB.setAttribute('cx', e[0]); arcB.setAttribute('cy', e[1]);
    pill.style.left = (e[0] / 400 * 100) + '%'; pill.style.top = (e[1] / 520 * 100) + '%';
  }
  function animArc(now) {
    var k = Math.min(1, (now - arcT0) / 900), ease = 1 - Math.pow(1 - k, 3);
    arcCur = arcFrom + (arcTo - arcFrom) * ease; drawArc(arcCur);
    if (k < 1) requestAnimationFrame(animArc);
  }
  function setAdv(i) {
    if (i === advIdx) return; advIdx = i;
    advItems.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    advImgs.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    advDots.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    advCount.textContent = '0' + (i + 1) + ' / 0' + advItems.length;
    pill.textContent = ARC[i].t;
    arcFrom = arcCur; arcTo = ARC[i].f; arcT0 = performance.now();
    if (reduce) drawArc(arcTo); else requestAnimationFrame(animArc);
  }
  setAdv(0);

  var panels = $$('.panel'), buildTrack = $('.build-track');
  var scatter = $('.scatter'), clients = $('.clients'), hero = $('.hero');
  var smooth = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function onScroll() {
    var vh = window.innerHeight;
    if (adv) {
      var r = adv.getBoundingClientRect(), prog = -r.top / (r.height - vh);
      setAdv(Math.max(0, Math.min(advItems.length - 1, Math.floor(prog * advItems.length))));
    }
    if (buildTrack && window.innerWidth > 767) {
      var b = buildTrack.getBoundingClientRect(), p = smooth(0.05, 0.75, -b.top / (b.height - vh));
      var spread = Math.min(230, window.innerWidth * 0.17), n = panels.length;
      panels.forEach(function (el, i) {
        var c = i - (n - 1) / 2;
        var x = c * (14 + (spread - 14) * p);
        var z = -i * (8 + 50 * p);
        var ry = -8 - 30 * p;
        var y = (1 - p) * i * 6;
        el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) rotateY(' + ry + 'deg)';
        el.style.zIndex = n - i;
      });
    }
    if (scatter && clients) {
      var cr = clients.getBoundingClientRect();
      scatter.style.setProperty('--py', (-cr.top * 0.35).toFixed(1));
    }
    if (rail && hero) rail.classList.toggle('show', hero.getBoundingClientRect().bottom < vh * 0.4);
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
