# LP Calculadora Stretch × LogistikBand

Página de captura: o visitante informa **preço do kg do stretch** e **cargas por mês**, deixa nome, e-mail e telefone, e vê economia, payback, cintas estimadas e preço por cinta.

## Estrutura
- `index.html`, `styles.css`, `app.js`: página estática (sem build).
- `api/_calc.js`: motor de cálculo (mesmo da planilha ROI 2026) + modo simplificado `estimate()`.
- `api/lead.js`: `POST /api/lead` valida, calcula no servidor e grava o lead.
- `api/leads.js`: `GET /api/leads?key=…` exporta os leads em CSV (precisa de `LEADS_ADMIN_KEY`).
- `tests/calc.test.js`: `npm test`.

## Estimativas fixas (editar em `api/_calc.js` → `DEFAULTS`)
300 g de filme por carga · 2 cintas por carga · R$ 38,60 por cinta · 750 usos por conjunto · 22 usos por conjunto por mês (um por dia útil).

## Variáveis no Vercel
- `BLOB_READ_WRITE_TOKEN`: criada ao conectar o Blob store privado (leads em `leads/AAAA-MM-DD/<id>.json`).
- `LEAD_WEBHOOK_URL` (opcional): envia cada lead para CRM / Zapier / Make.
- `LEADS_ADMIN_KEY` (opcional): ativa o export CSV em `/api/leads?key=…`.

## Fontes
The Henston + IvyEpic vêm do Adobe Fonts. Crie um projeto web em fonts.adobe.com com as duas famílias e cole o ID em `window.LB_FONTS_KIT` no `index.html`. A pasta `fonts/` é só para prévia local e não vai para o Git.

## Pendências

- Links oficiais: comercial (`salesUrl`) e Política de Privacidade (`privacyUrl`) no fim do `index.html`.
- Depoimentos de clientes (os logos vêm do site logistikband.com.br, em img/clientes/).
