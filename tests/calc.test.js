// Casos de aceite numérico do briefing (04-CALCULADORA-E-PLANILHA.md). Rodar: node tests/calc.test.js
const { calculate, horizon } = require('../api/_calc.js');
let fail = 0;
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
function check(name, cond, got) { if (!cond) { fail++; console.log('FALHOU', name, got); } else console.log('ok    ', name); }

const B = { p: 18, g: 300, q: 2, u: 38.6, L: 750 };

let r = calculate(B);
check('base economia 3972,80', near(r.life.savingsSet, 3972.8), r.life.savingsSet);
check('base % 98,0938', near(r.life.savingsPct, 98.093827, 1e-5), r.life.savingsPct);
check('base múltiplo 52,46', near(r.life.costMultiple, 52.461139, 1e-5), r.life.costMultiple);
check('base payback 14,2963', near(r.paybackCycles, 14.296296, 1e-5), r.paybackCycles);
check('base 15º uso', r.paybackFirstUse === 15, r.paybackFirstUse);
check('base ROI recomendado 5146,11%', near(r.roiPct, 5146.1139, 1e-3), r.roiPct);
check('sem frequência → sem meses', r.paybackMonths === null && r.year === null);

const b = { L: 750, g: 300, stretchPerUse: 5.4, investPerSet: 77.2 };
check('14 usos −1,60', near(horizon(14, b, 1).savingsSet, -1.6), horizon(14, b, 1).savingsSet);
check('15 usos +3,80', near(horizon(15, b, 1).savingsSet, 3.8), horizon(15, b, 1).savingsSet);
const h751 = horizon(751, b, 1);
check('reposição n=751', near(h751.bandSet, 154.4) && near(h751.stretchSet, 4055.4) && near(h751.savingsSet, 3901), h751);

r = calculate({ ...B, V: 20, N: 1 });
check('f=20 payback 0,714814 mês', near(r.paybackMonths, 0.7148148, 1e-6), r.paybackMonths);
check('12 meses n=240', near(r.year.stretchSet, 1296) && near(r.year.bandSet, 77.2) && near(r.year.savingsSet, 1218.8), r.year);

r = calculate({ p: 1, g: 1, q: 2, u: 38.6, L: 750 });
check('não se paga', near(r.life.savingsSet, -76.45) && near(r.paybackCycles, 77200) && !r.paysWithinLife, r.life.savingsSet);

r = calculate({ p: 10, g: 100, q: 1, u: 10, L: 10 });
check('empate', r.life.outcome === 'zero' && r.paybackFirstUse === 10, r.life);

r = calculate({ ...B, N: 10 });
check('N=10', near(r.investTotal, 772) && near(r.life.savingsTotal, 39728) && near(r.life.savingsPct, 98.093827, 1e-5), r.investTotal);

check('g ausente inválido', calculate({ ...B, g: undefined }).ok === false);
check('p=0 inválido', calculate({ ...B, p: 0 }).ok === false);
check('q=0 inválido', calculate({ ...B, q: 0 }).ok === false);
check('L=0 inválido', calculate({ ...B, L: 0 }).ok === false);
check('NaN inválido', calculate({ ...B, g: NaN }).ok === false);

const { estimate } = require('../api/_calc.js');
r = estimate({ p: 18, V: 1000 });
check('estimate: 46 conjuntos / 92 cintas', r.sets === 46 && r.straps === 92, r.sets);
check('estimate: investimento 3551,20', near(r.investTotal, 3551.2), r.investTotal);
check('estimate: economia 12m 61248,80', near(r.year.savingsTotal, 61248.8), r.year.savingsTotal);
check('estimate: payback 0,6576 mês (f = 1000/46)', near(r.paybackMonths, 14.296296 / (1000 / 46), 1e-5), r.paybackMonths);
check('estimate: vida útil 52,46x', near(r.life.costMultiple, 52.461139, 1e-5), r.life.costMultiple);
check('estimate: 3600 kg/ano', near(r.filmKgYear, 3600), r.filmKgYear);
check('estimate: V=10 → 1 conjunto', estimate({ p: 18, V: 10 }).sets === 1);
check('estimate: V decimal inválido', estimate({ p: 18, V: 10.5 }).ok === false);
check('estimate: p vazio inválido', estimate({ p: null, V: 100 }).ok === false);

check('estimate: 36 meses recompra (2 compras)', r.horizons.m36.purchasesPerSet === 2, r.horizons.m36.purchasesPerSet);
check('estimate: ciclo completo = 750 usos', r.horizons.life.usesPerSet === 750);

console.log(fail ? `\n${fail} falha(s)` : '\nTodos os casos conferem.');
process.exit(fail ? 1 : 0);
