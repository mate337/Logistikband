// GET /api/leads?key=LEADS_ADMIN_KEY[&format=json] — exporta os leads gravados (CSV por padrão).
const { list, get } = require('@vercel/blob');

const COLS = [
  ['createdAt', (r) => r.createdAt],
  ['nome', (r) => r.contact.nome],
  ['email', (r) => r.contact.email],
  ['telefone', (r) => r.contact.telefone],
  ['empresa', (r) => r.contact.empresa],
  ['optin', (r) => r.contact.optinMarketing ? 'sim' : 'nao'],
  ['preco_kg_stretch', (r) => r.inputs.precoKgStretch],
  ['cargas_mes', (r) => r.inputs.cargasMes],
  ['cintas_estimadas', (r) => r.result.cintasEstimadas],
  ['investimento', (r) => r.result.investimento],
  ['economia_12m', (r) => r.result.economia12m],
  ['economia_pct_12m', (r) => r.result.economiaPct12m],
  ['payback_dias', (r) => r.result.paybackDias],
  ['utm_source', (r) => r.acquisition && r.acquisition.utm_source],
  ['utm_campaign', (r) => r.acquisition && r.acquisition.utm_campaign],
  ['lead_id', (r) => r.leadId]
];
const esc = (v) => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const key = process.env.LEADS_ADMIN_KEY;
  const given = (req.query && req.query.key) || req.headers['x-admin-key'];
  if (!key || given !== key) return res.status(401).json({ ok: false });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ ok: false, error: 'blob_not_configured' });

  const records = [];
  let cursor;
  do {
    const page = await list({ prefix: 'leads/', cursor, limit: 1000 });
    for (const b of page.blobs) {
      const r = await get(b.pathname, { access: 'private' });
      if (!r || !r.stream) continue;
      const text = await new Response(r.stream).text();
      try { records.push(JSON.parse(text)); } catch (e) { /* ignora arquivo inválido */ }
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  records.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  if (req.query && req.query.format === 'json') return res.status(200).json({ ok: true, count: records.length, leads: records });

  const lines = [COLS.map((c) => c[0]).join(';')].concat(records.map((r) => COLS.map((c) => esc(c[1](r))).join(';')));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="leads-logistikband.csv"');
  return res.status(200).send('﻿' + lines.join('\n'));
};
