/*
 * Motor de cálculo Stretch × LogistikBand — função pura, sem DOM.
 * Base: planilha "Calculo Payback Cintas x Strecht - ROI 2026" (Plan1),
 * com a correção documentada no briefing (ROI = economia líquida / investimento,
 * sem descontar o investimento duas vezes como em M11).
 *
 * Variáveis
 *   g  gramas de stretch por carga           (planilha C11)
 *   p  preço do stretch por kg (R$)          (planilha D8)
 *   q  cintas por conjunto/carga             (planilha F8)
 *   u  preço unitário da cinta (R$)          (planilha F9)
 *   L  vida útil do conjunto, em usos        (planilha I8)
 *   V  cargas fixadas por mês (opcional)     (extensão LP)
 *   N  conjuntos em circulação               (extensão LP, padrão 1)
 * Derivada: f = V / N usos de cada conjunto por mês.
 */
(function (root) {
  'use strict';

  var MODEL_VERSION = 'lb-calc-2026.12-v1';
  var EPS = 1e-9;

  function isPos(x) { return typeof x === 'number' && isFinite(x) && x > 0; }
  function isPosInt(x) { return isPos(x) && Math.abs(x - Math.round(x)) < EPS; }
  function ceilSafe(x) { return Math.ceil(x - EPS); }

  function validate(i) {
    var e = {};
    if (!isPos(i.p)) e.p = 'Informe um valor maior que zero.';
    if (!isPos(i.g)) e.g = 'Informe um valor maior que zero.';
    if (!isPosInt(i.q)) e.q = 'Use um número inteiro de cintas.';
    if (!isPos(i.u)) e.u = 'Informe um valor maior que zero.';
    if (!isPosInt(i.L)) e.L = 'Use um número inteiro de usos.';
    if (i.V != null && !isPos(i.V)) e.V = 'Informe um valor maior que zero ou deixe em branco.';
    if (i.N != null && !isPosInt(i.N)) e.N = 'Use um número inteiro de conjuntos.';
    return e;
  }

  /** Comparação de um horizonte: n usos por conjunto, N conjuntos. */
  function horizon(n, base, N) {
    var stretchSet = n * base.stretchPerUse;
    var purchases = n > 0 ? ceilSafe(n / base.L) : 0;
    var bandSet = purchases * base.investPerSet;
    var savingsSet = stretchSet - bandSet;
    return {
      usesPerSet: n,
      purchasesPerSet: purchases,
      stretchSet: stretchSet,
      bandSet: bandSet,
      savingsSet: savingsSet,
      stretchTotal: stretchSet * N,
      bandTotal: bandSet * N,
      savingsTotal: savingsSet * N,
      savingsPct: stretchSet > 0 ? (savingsSet / stretchSet) * 100 : null,
      costMultiple: bandSet > 0 ? stretchSet / bandSet : null,
      filmKgTotal: (n * N * base.g) / 1000,
      outcome: Math.abs(savingsSet) < 0.005 ? 'zero' : savingsSet > 0 ? 'positive' : 'negative'
    };
  }

  function calculate(input) {
    var errors = validate(input);
    if (Object.keys(errors).length) return { ok: false, errors: errors };

    var N = input.N != null ? input.N : 1;
    var hasFreq = input.V != null;
    var f = hasFreq ? input.V / N : null; // usos por conjunto por mês

    var base = {
      g: input.g,
      L: input.L,
      stretchPerUse: (input.g / 1000) * input.p,     // D11
      investPerSet: input.q * input.u                 // F11
    };

    var paybackCycles = base.investPerSet / base.stretchPerUse;            // H11 sem arredondar
    var paybackFirstUse = ceilSafe(paybackCycles);                         // "a partir do 15º uso"
    var paysWithinLife = paybackCycles <= base.L + EPS;

    var life = horizon(base.L, base, N);
    // ROI recomendado (oculto na UI até validação comercial)
    var roiPct = (life.savingsSet / base.investPerSet) * 100;

    var res = {
      ok: true,
      modelVersion: MODEL_VERSION,
      inputs: { p: input.p, g: input.g, q: input.q, u: input.u, L: input.L, V: hasFreq ? input.V : null, N: N },
      stretchPerUse: base.stretchPerUse,
      investPerSet: base.investPerSet,
      investTotal: base.investPerSet * N,
      paybackCycles: paybackCycles,
      paybackFirstUse: paybackFirstUse,
      paysWithinLife: paysWithinLife,
      roiPct: roiPct,
      usesPerSetMonth: f,
      life: life,
      lifeMonths: hasFreq ? base.L / f : null,
      paybackMonths: hasFreq && paysWithinLife ? paybackCycles / f : null,
      monthlyStretchTotal: hasFreq ? input.V * base.stretchPerUse : null,
      year: hasFreq ? horizon(12 * f, base, N) : null
    };
    return res;
  }

  /*
   * Modo LP de captura: o visitante informa só o preço do kg de stretch (p) e as cargas por mês (V).
   * O resto são estimativas fixas, mostradas no resultado.
   */
  var DEFAULTS = {
    g: 300,          // g de stretch por carga (planilha C11)
    q: 2,            // cintas por carga (planilha F8)
    u: 38.6,         // R$ por cinta, compras acima de 300 un. (planilha F9)
    L: 750,          // usos por conjunto (planilha I8)
    usesPerMonth: 22 // cada conjunto volta para uma nova carga a cada dia útil
  };

  function validateSimple(i) {
    var e = {};
    if (!isPos(i.p) || i.p > 1000) e.p = 'Informe o preço do kg (ex.: 18,00).';
    if (!isPosInt(i.V) || i.V > 1e7) e.V = 'Informe um número inteiro de cargas por mês.';
    return e;
  }

  function estimate(i, cfg) {
    var c = {};
    for (var k in DEFAULTS) c[k] = (cfg && cfg[k] != null) ? cfg[k] : DEFAULTS[k];
    var errors = validateSimple(i);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var N = Math.max(1, ceilSafe(i.V / c.usesPerMonth));
    var r = calculate({ p: i.p, g: c.g, q: c.q, u: c.u, L: c.L, V: i.V, N: N });
    r.assumptions = c;
    r.sets = N;
    r.straps = N * c.q;
    r.pricePerStrap = c.u;
    r.filmKgYear = (i.V * 12 * c.g) / 1000;
    r.paybackDays = r.paybackMonths != null ? r.paybackMonths * 30.4 : null;
    var base = { g: c.g, L: c.L, stretchPerUse: r.stretchPerUse, investPerSet: r.investPerSet };
    r.horizons = {
      m12: r.year,
      m36: horizon(36 * r.usesPerSetMonth, base, N),
      life: r.life
    };
    return r;
  }

  var api = { calculate: calculate, validate: validate, horizon: horizon, estimate: estimate, validateSimple: validateSimple, DEFAULTS: DEFAULTS, MODEL_VERSION: MODEL_VERSION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LBCalc = api;
})(this);
