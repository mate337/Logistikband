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
  /* 3.529.748 → { n: '3,5', u: 'milhões' }; 61.249 → { n: '61,2', u: 'mil' } */
  function abbr(x) {
    var a = Math.abs(x), v;
    if (a >= 1e6) { v = Math.round(x / 1e5) / 10; return { n: nf1.format(v), u: Math.abs(v) < 2 ? 'milhão' : 'milhões' }; }
    if (a >= 1e3) { v = x / 1e3; v = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10; return { n: nf1.format(v), u: 'mil' }; }
    return { n: nf0.format(Math.round(x)), u: '' };
  }
  function money(x) { var o = abbr(x); return 'R$ ' + o.n + (o.u ? ' ' + o.u : ''); }
  function kg(x) { if (Math.abs(x) < 1e4) return nf0.format(Math.round(x)) + ' kg'; var o = abbr(x); return o.n + ' ' + o.u + ' kg'; }

  function parseBR(s, integer) {
    s = String(s || '').trim().replace(/\s|R\$/g, '');
    if (!s) return null;
    if (integer) { s = s.replace(/[.,](?=\d{3}(\D|$))/g, ''); return /^\d+$/.test(s) ? Number(s) : NaN; }
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }

  /* ---------- grade de fundo: quadriculado + 6 colunas com cruzes ---------- */
  $$('[data-grid]').forEach(function (sec) {
    var gl = document.createElement('div'); gl.className = 'gl'; gl.setAttribute('aria-hidden', 'true');
    var html = '<div class="gl-in">';
    for (var k = 0; k <= 6; k++) html += '<span class="x" style="left:calc(var(--g) + (100% - 2 * var(--g)) * ' + (k / 6) + ')"></span>';
    gl.innerHTML = html + '</div>';
    sec.insertBefore(gl, sec.firstChild);
  });

  /* ---------- cursor: retângulo com a qualidade, texto entra de baixo ---------- */
  var cur = $('.cursor');
  if (cur && window.matchMedia('(pointer: fine)').matches && !reduce) {
    document.documentElement.classList.add('has-cursor');
    var txt = $('.cursor-txt'), cts = $$('.ct'), ci = 0, label = null;
    cts.forEach(function (c) { c.style.position = 'absolute'; c.style.left = '0'; c.style.top = '0'; });
    txt.style.transition = 'width .35s cubic-bezier(.2,.7,.2,1)';
    var mx = -200, my = -200, cx = -200, cy = -200;
    function setLabel(t, light) {
      cur.classList.toggle('inv', !light);
      if (t === label) return;
      label = t;
      if (!t) { cur.classList.remove('on'); return; }
      var a = cts[ci], b = cts[1 - ci];
      b.textContent = t;
      b.classList.remove('is-on', 'out');
      b.style.transition = 'none'; b.style.transform = 'translateY(110%)'; void b.offsetWidth;
      b.style.transition = ''; b.style.transform = '';
      b.classList.add('is-on');
      if (cur.classList.contains('on')) { a.classList.remove('is-on'); a.classList.add('out'); }
      else { a.classList.remove('is-on', 'out'); a.textContent = ''; }
      txt.style.width = Math.ceil(b.scrollWidth) + 'px';
      ci = 1 - ci;
      cur.classList.add('on');
    }
    function probe(target) {
      var t = target && target.closest && target.closest('[data-cursor]');
      var blocked = target && target.closest && target.closest('input, button, a, label, .calc');
      if (t && !blocked) setLabel(t.getAttribute('data-cursor'), !!t.closest('.adv, .clients, .faq'));
      else setLabel(null);
    }
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; probe(e.target); }, { passive: true });
    window.addEventListener('scroll', function () { if (mx > -100) probe(document.elementFromPoint(mx, my)); }, { passive: true });
    document.addEventListener('mouseleave', function () { setLabel(null); });
    (function loop() { cx += (mx - cx) * 0.25; cy += (my - cy) * 0.25; cur.style.transform = 'translate3d(' + (cx + 4) + 'px,' + (cy + 4) + 'px,0)'; requestAnimationFrame(loop); })();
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
  var state = { p: null, V: null, leadId: null, result: null, h: 'm12' };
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
      hook.classList.add('live');
      hook.innerHTML = '<span>Hoje, cerca de <b>' + money(p * G_PER_LOAD / 1000 * V) + ' por mês</b> viram filme descartado.</span>';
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
    if (state.result) { sendLead(true); return; } // já cadastrado: recalcula sem pedir o formulário de novo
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
        renderResult();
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

  $$('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.h = b.getAttribute('data-h');
      $$('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      track('result_horizon', { horizon: state.h });
      renderResult();
    });
  });

  function renderResult() {
    var r = state.result; if (!r) return;
    var sec = $('#resultado'); sec.hidden = false;
    var H = (r.horizons && r.horizons[state.h]) || r.year;
    var when = state.h === 'm36' ? 'em 36 meses' : state.h === 'life' ? 'no ciclo completo' : 'em 12 meses';
    var positive = H.outcome === 'positive';
    var bigEl = $('#r-big'), o;

    if (positive) {
      o = abbr(H.savingsTotal);
      bigEl.innerHTML = '<small>R$</small>' + o.n + (o.u ? '<span class="u">' + o.u + '</span>' : '');
      var extra = state.h === 'life'
        ? ' — 750 usos das cintas × 750 cargas com filme (cerca de ' + nf0.format(Math.round(r.lifeMonths)) + ' meses).'
        : ' trocando o filme por ' + nf0.format(r.straps) + ' cintas LogistikBand' + (H.purchasesPerSet > 1 ? ', já com a recompra das cintas.' : '.');
      $('#r-big-label').textContent = 'de economia ' + when + extra;
    } else {
      o = abbr(H.stretchTotal);
      bigEl.innerHTML = '<small>R$</small>' + o.n + (o.u ? '<span class="u">' + o.u + '</span>' : '');
      $('#r-big-label').textContent = 'é o gasto estimado com filme ' + when + '. Com esses números, as cintas não se pagam nesse período; fale com a equipe para avaliar sua operação.';
    }
    var y = r.horizons ? r.horizons.m12 : r.year;
    $('#f3-value').textContent = y.outcome === 'positive' ? money(y.savingsTotal) : money(y.stretchTotal) + '/ano';
    $('#f3-title').textContent = y.outcome === 'positive' ? 'Economia em 12 meses' : 'Gasto anual com filme';

    $('#r-a').textContent = money(H.stretchTotal);
    $('#r-b').textContent = money(H.bandTotal);
    var max = Math.max(H.stretchTotal, H.bandTotal) || 1;
    requestAnimationFrame(function () {
      $('#bar-a').style.width = (H.stretchTotal / max * 100) + '%';
      $('#bar-b').style.width = (H.bandTotal / max * 100) + '%';
    });
    $('#r-bars-note').textContent = 'Custo ' + when + '. ' + (H.purchasesPerSet > 1 ? 'Inclui ' + H.purchasesPerSet + ' compras de cintas por conjunto.' : 'As cintas são compradas uma vez.');

    var pay;
    if (!r.paysWithinLife) pay = tile('i-cycle', 'Não se paga', 'dentro da vida útil, com esses números', 'muted');
    else if (r.paybackDays != null && r.paybackDays < 60) pay = tile('i-cycle', nf0.format(Math.max(1, Math.ceil(r.paybackDays))) + ' dias', 'para as cintas se pagarem (' + r.paybackFirstUse + 'º uso)');
    else pay = tile('i-cycle', nf1.format(r.paybackMonths) + ' meses', 'para as cintas se pagarem (' + r.paybackFirstUse + 'º uso)');

    $('#tiles').innerHTML = [
      positive ? tile('i-up', nf0.format(Math.floor(H.savingsPct)) + '%', 'de economia ' + when) : tile('i-up', '—', 'sem economia ' + when, 'muted'),
      H.costMultiple > 1 ? tile('i-times', nf0.format(Math.floor(H.costMultiple)) + 'x', 'mais barato que o filme ' + when) : tile('i-times', nf1.format(H.costMultiple || 0) + 'x', 'custo do filme ÷ cintas ' + when, 'muted'),
      pay,
      tile('i-strap', nf0.format(r.straps), 'cintas estimadas · ' + nf0.format(r.sets) + ' conjuntos de 2 para ' + nf0.format(state.V) + ' cargas/mês', 'alt'),
      tile('i-coin', brl(r.pricePerStrap), 'por cinta · investimento de ' + money(r.investTotal), 'alt'),
      tile('i-leaf', kg(H.filmKgTotal), 'de filme a menos ' + when, 'alt')
    ].join('');

    var a = r.assumptions;
    $('#r-assume').innerHTML = '<ul>' +
      '<li>Você informou: ' + brl(state.p) + ' por kg de stretch e ' + nf0.format(state.V) + ' cargas por mês.</li>' +
      '<li>Filme por carga: ' + a.g + ' g (estimativa). Custo de filme por carga: ' + brl(r.stretchPerUse) + '.</li>' +
      '<li>Cintas: ' + a.q + ' por carga, ' + brl(a.u) + ' cada (referência para compras acima de 300 un.).</li>' +
      '<li>Cada conjunto volta para uma nova carga a cada dia útil (' + a.usesPerMonth + ' por mês), por isso ' + nf0.format(r.sets) + ' conjuntos.</li>' +
      '<li>Vida útil: ' + nf0.format(a.L) + ' usos por conjunto (cerca de ' + nf0.format(Math.round(r.lifeMonths)) + ' meses neste ritmo). Em 36 meses, o cálculo inclui a recompra.</li>' +
      '<li>Estimativa só de materiais. Mão de obra, frete, impostos e logística de retorno não entram.</li></ul>';

    track('result_view', { outcome: H.outcome, horizon: state.h });
  }

  $('#btn-sales').addEventListener('click', function (e) {
    track('sales_click', {});
    if (CFG.salesUrl) { this.href = CFG.salesUrl; this.target = '_blank'; this.rel = 'noopener'; return; }
    e.preventDefault(); $('#sales-ok').hidden = false;
  });
  $$('[data-privacy]').forEach(function (a) { if (CFG.privacyUrl) { a.href = CFG.privacyUrl; a.target = '_blank'; a.rel = 'noopener'; } });

  /* ---------- vantagens: foto fixa com arco + itens que se acendem ---------- */
  $$('.tk').forEach(function (tk) {
    var pay = tk.parentNode.getAttribute('data-ticks') === 'pay', h = '';
    for (var d = 0; d < 150; d++) h += '<i' + (pay && d < 3 ? ' class="p"' : '') + ' style="--d:' + (d * 6) + '"></i>';
    tk.innerHTML = h;
  });
  var advItems = $$('.adv-item'), advImgs = $$('.adv-media img');
  var arcPath = $('#arc-path'), arcA = $('#arc-a'), arcB = $('#arc-b'), pill = $('#arc-pill');
  var advIdx = -1, arcCur = 0, arcFrom = 0, arcTo = 0, arcT0 = 0;
  var CX = 200, CY = 260, R = 150;
  function pt(f) { var a = -Math.PI / 2 + f * Math.PI * 2; return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; }
  function drawArc(f) {
    if (!arcPath) return;
    f = Math.max(0.001, Math.min(0.9999, f));
    var st = pt(0), e = pt(f);
    arcPath.setAttribute('d', 'M' + st[0] + ' ' + st[1] + ' A' + R + ' ' + R + ' 0 ' + (f > .5 ? 1 : 0) + ' 1 ' + e[0] + ' ' + e[1]);
    arcA.setAttribute('cx', st[0]); arcA.setAttribute('cy', st[1]);
    arcB.setAttribute('cx', e[0]); arcB.setAttribute('cy', e[1]);
    pill.style.left = (e[0] / 400 * 100) + '%'; pill.style.top = (e[1] / 520 * 100) + '%';
  }
  function animArc(now) {
    var k = Math.min(1, (now - arcT0) / 900), ease = 1 - Math.pow(1 - k, 3);
    arcCur = arcFrom + (arcTo - arcFrom) * ease; drawArc(arcCur);
    if (k < 1) requestAnimationFrame(animArc);
  }
  function setAdv(i) {
    if (i === advIdx || !advItems[i]) return; advIdx = i;
    advItems.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    advImgs.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    if (pill) pill.textContent = advItems[i].getAttribute('data-pill');
    arcFrom = arcCur; arcTo = parseFloat(advItems[i].getAttribute('data-arc')) || 0; arcT0 = performance.now();
    if (reduce) drawArc(arcTo); else requestAnimationFrame(animArc);
  }
  if (advItems.length) setAdv(0);
  if ('IntersectionObserver' in window) {
    var seenIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); seenIO.unobserve(e.target); } });
    }, { threshold: 0.45 });
    advItems.forEach(function (el) { seenIO.observe(el); });
  } else advItems.forEach(function (el) { el.classList.add('seen'); });

  /* ---------- clientes: logos em duas órbitas ---------- */
  var orbit = $('#orbit'), oLogos = $$('.orbit-logos li'), oRun = false, oT0 = performance.now(), oSize = null;
  oLogos.forEach(function (li) { var img = li.querySelector('img'); li.setAttribute('data-cursor', img ? img.alt : 'Cliente'); });
  function oMeasure() {
    var W = orbit.clientWidth, H = orbit.clientHeight, mob = window.innerWidth < 768;
    var lw = oLogos[0] ? oLogos[0].offsetWidth : 120, lh = oLogos[0] ? oLogos[0].offsetHeight : 50;
    var rings = mob
      ? (function () { var r1 = W / 2 - lw / 2 - 20, r2 = r1 * 0.5; return [
          { list: oLogos.slice(0, 9), rx: r1, ry: r1, sp: 0.05 },
          { list: oLogos.slice(9), rx: r2, ry: r2, sp: -0.07 }]; })()
      : [{ list: oLogos.filter(function (x, i) { return i % 2 === 0; }), rx: Math.min(W * .43, W / 2 - lw / 2 - 16), ry: H * .40, sp: 0.04 },
         { list: oLogos.filter(function (x, i) { return i % 2 === 1; }), rx: W * .30, ry: H * .28, sp: -0.06 }];
    orbit.style.setProperty('--rx1', rings[0].rx + 'px'); orbit.style.setProperty('--ry1', rings[0].ry + 'px');
    orbit.style.setProperty('--rx2', (rings[1] ? rings[1].rx : 0) + 'px'); orbit.style.setProperty('--ry2', (rings[1] ? rings[1].ry : 0) + 'px');
    oSize = { W: W, H: H, lw: lw, lh: lh, rings: rings };
  }
  function oFrame(now) {
    if (!oSize) oMeasure();
    var t = reduce ? 0 : (now - oT0) / 1000;
    oSize.rings.forEach(function (rg, r) {
      var n = rg.list.length;
      rg.list.forEach(function (el, i) {
        var a = t * rg.sp + (i / n) * Math.PI * 2 + r * 0.4;
        var x = oSize.W / 2 + rg.rx * Math.cos(a) - oSize.lw / 2, y = oSize.H / 2 + rg.ry * Math.sin(a) - oSize.lh / 2;
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      });
    });
    if (oRun && !reduce) requestAnimationFrame(oFrame);
  }
  if (orbit) {
    window.addEventListener('resize', function () { oSize = null; if (!oRun) oFrame(performance.now()); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !oRun) { oRun = true; requestAnimationFrame(oFrame); }
        else if (!vis) oRun = false;
      }).observe(orbit);
    }
    oFrame(performance.now());
  }

  /* ---------- scroll: vantagens, camadas, passo a passo, menu móvel ---------- */
  var panels = $$('.panel'), buildTrack = $('.build-track'), hero = $('.hero');
  var jTrack = $('.journey-track'), steps = $$('#steps li'), jImgs = $$('.journey-bg img'), jDots = $$('.steps-dots li'), jIdx = -1;
  var smooth = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function prog(el, vh) { var r = el.getBoundingClientRect(); return -r.top / (r.height - vh); }

  var heroImg = document.querySelector('.hero-bg img');
  function onScroll() {
    var vh = window.innerHeight;
    if (heroImg && !reduce) { var hy = window.scrollY; if (hy < vh * 1.4) heroImg.style.transform = 'translate3d(0,' + (hy * 0.32).toFixed(1) + 'px,0)'; }
    if (advItems.length && window.innerWidth > 1023) {
      var best = 0, bd = 1e9;
      advItems.forEach(function (el, k) { var r = el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh / 2); if (d < bd) { bd = d; best = k; } });
      setAdv(best);
    }
    if (buildTrack && window.innerWidth > 767) {
      var p = smooth(0.05, 0.75, prog(buildTrack, vh));
      var spread = Math.min(230, window.innerWidth * 0.17), n = panels.length;
      panels.forEach(function (el, i) {
        var c = i - (n - 1) / 2;
        el.style.transform = 'translate3d(' + (c * (14 + (spread - 14) * p)) + 'px,' + ((1 - p) * i * 6) + 'px,' + (-i * (8 + 50 * p)) + 'px) rotateY(' + (-8 - 30 * p) + 'deg)';
        el.style.zIndex = n - i;
      });
    }
    if (jTrack && steps.length) {
      var j = Math.max(0, Math.min(steps.length - 1, Math.floor(prog(jTrack, vh) * steps.length)));
      if (j !== jIdx) {
        jIdx = j;
        [steps, jImgs, jDots].forEach(function (list) { list.forEach(function (el, k) { el.classList.toggle('is-on', k === j); }); });
      }
    }
    if (rail && hero) rail.classList.toggle('show', hero.getBoundingClientRect().bottom < vh * 0.4);
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
