// POST /api/lead — valida o contato, calcula o resultado no servidor, grava o lead e devolve o resultado.
// Armazenamento: Vercel Blob privado (BLOB_READ_WRITE_TOKEN) e/ou webhook opcional (LEAD_WEBHOOK_URL).
const { estimate, MODEL_VERSION } = require('./_calc.js');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

async function persist(record) {
  const results = [];
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = require('@vercel/blob');
    const day = record.createdAt.slice(0, 10);
    await put(`leads/${day}/${record.leadId}.json`, JSON.stringify(record, null, 2), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true
    });
    results.push('blob');
  }
  if (process.env.LEAD_WEBHOOK_URL) {
    const r = await fetch(process.env.LEAD_WEBHOOK_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record)
    });
    if (!r.ok) throw new Error('webhook ' + r.status);
    results.push('webhook');
  }
  return results;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false, error: 'invalid_body' });

  // Honeypot anti-bot: campo invisível que pessoas não preenchem.
  if (b.website) return res.status(200).json({ ok: true, ignored: true });

  const p = Number(b.inputs && b.inputs.p);
  const V = Number(b.inputs && b.inputs.V);
  const result = estimate({ p, V });
  if (!result.ok) return res.status(422).json({ ok: false, error: 'invalid_inputs', fields: result.errors });

  const c = b.contact || {};
  const contact = {
    nome: clean(c.nome, 120),
    email: clean(c.email, 160).toLowerCase(),
    telefone: clean(c.telefone, 20).replace(/[^\d+]/g, ''),
    empresa: clean(c.empresa, 160) || null,
    optinMarketing: c.optinMarketing === true
  };
  const digits = contact.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  const errors = {};
  if (contact.nome.length < 2) errors.nome = 'Informe seu nome.';
  if (!EMAIL.test(contact.email)) errors.email = 'Confira o formato do e-mail.';
  if (!(digits.length === 10 || digits.length === 11)) errors.tel = 'Informe um telefone válido com DDD.';
  if (Object.keys(errors).length) return res.status(422).json({ ok: false, error: 'invalid_contact', fields: errors });

  const leadId = /^[\w-]{8,64}$/.test(b.leadId || '') ? b.leadId : require('crypto').randomUUID();
  const record = {
    leadId,
    createdAt: new Date().toISOString(),
    contact: Object.assign(contact, { telefone: '+55' + digits }),
    inputs: { precoKgStretch: p, cargasMes: V },
    assumptions: result.assumptions,
    result: {
      cintasEstimadas: result.straps,
      conjuntos: result.sets,
      precoPorCinta: result.pricePerStrap,
      investimento: round(result.investTotal),
      gastoStretchMes: round(result.monthlyStretchTotal),
      economia12m: round(result.year.savingsTotal),
      economiaPct12m: round(result.year.savingsPct),
      economiaVidaUtil: round(result.life.savingsTotal),
      multiploVidaUtil: round(result.life.costMultiple),
      paybackUsos: round(result.paybackCycles),
      paybackDias: result.paybackDays != null ? round(result.paybackDays) : null,
      filmeKgAno: round(result.filmKgYear)
    },
    acquisition: pick(b.acquisition, ['page', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'referrer']),
    modelVersion: MODEL_VERSION,
    privacyNotice: 'proposta-2026-12'
  };

  let stored = [];
  try {
    stored = await persist(record);
  } catch (e) {
    console.error('lead_persist_failed', leadId, e && e.message);
    return res.status(502).json({ ok: false, error: 'persist_failed' });
  }
  if (!stored.length) console.warn('lead_not_stored_no_destination', leadId);

  return res.status(200).json({ ok: true, leadId, stored: stored.length > 0, result });
};

function round(x) { return Math.round(x * 100) / 100; }
function pick(o, keys) {
  const out = {};
  if (!o || typeof o !== 'object') return out;
  keys.forEach((k) => { if (o[k]) out[k] = clean(o[k], 200); });
  return out;
}
