// Paint-job kit (WO-20261204-03): the 12 x 12 ft room workbooks (EN/ES) and the page sections that link them.
// The workbook values are LibreOffice-recalculated (scripts/paint-kit/build_paint_kit.py writes fixtures/*.csv) and must
// equal the site's own math module, which the painting calculator uses. Run with:
//   npx --yes deno test --allow-read scripts/tests/paint-kit.test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { paintQuantities, quoteJob, laborCost } from '../../tools/assets/estimate-math.js';

const ROOT = new URL('../../', import.meta.url);
const read = (p: string) => Deno.readTextFileSync(new URL(p, ROOT));
const FIX = 'scripts/paint-kit/fixtures/';

function csv(name: string): string[][] {
  const rows: string[][] = [];
  for (const line of read(FIX + name).replace(/^﻿/, '').split(/\r?\n/)) {
    if (!line) continue;
    const cells: string[] = []; let cur = ''; let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { cells.push(cur); cur = ''; } else cur += ch;
    }
    cells.push(cur); rows.push(cells);
  }
  return rows;
}
const row = (rows: string[][], label: string) => { const r = rows.find((x) => x[0] === label); assert(r, `row "${label}"`); return r!; };
const num = (s: string) => Number(s.replace(/[$,%]/g, ''));

// The site's own math, same inputs as the workbook.
const q = paintQuantities({ walls: [{ widthFt: 12, heightFt: 8, count: 4 }], openings: [{ widthFt: 3, heightFt: 7, count: 1 }, { widthFt: 3, heightFt: 4, count: 1 }], coats: 2, coverageSqFtPerGallon: 400, wastePct: 0 });
const rate = 5500;
const labCents = (h: number) => (laborCost({ workers: 1, hours: h, rateCents: rate }) as { cents: number }).cents;
const costs = [
  { id: 'paint', cents: (q as { gallonsToBuy: number }).gallonsToBuy * 4500 },
  { id: 'prep', cents: labCents(1.5) }, { id: 'roll', cents: labCents(5) }, { id: 'clean', cents: labCents(1) },
  { id: 'supplies', cents: 2800 },
];
const job = quoteJob({ costs, method: 'markup', pct: 25 }) as { ok: boolean; directCents: number; priceCents: number };

Deno.test('the site math gives the documented example', () => {
  assert(q.ok);
  assertEquals([q.grossSqFt, q.openingsSqFt, q.paintableSqFt, q.coatSqFt, q.gallonsExact, q.gallonsToBuy], [384, 33, 351, 702, 1.76, 2]);
  assertEquals(costs.map((c) => c.cents), [9000, 8250, 27500, 5500, 2800]);
  assert(job.ok);
  assertEquals([job.directCents, job.priceCents], [53050, 66313]);
});

for (const [file, own, L] of [
  ['paint-estimate-12x12-room-Your numbers.csv', 'en', { gross: 'Wall area (sq ft)', open: 'Doors and windows (sq ft, not painted)', paintable: 'Paintable area (sq ft)', cover: 'Area to cover (sq ft, × coats)', need: 'Gallons needed (rounded up to 0.01)', buy: 'Gallons to buy (whole gallons)', direct: 'Direct job cost', mk: 'Markup amount', sell: 'Selling price', total: 'Total for the customer', typed: 'Typed amount (one-off line)', saved: 'Saved rate (My Prices)' }],
  ['estimado-pintura-cuarto-12x12-Tus números.csv', 'es', { gross: 'Área de paredes (pies²)', open: 'Puertas y ventanas (pies², no se pintan)', paintable: 'Área a pintar (pies²)', cover: 'Área a cubrir (pies², × manos)', need: 'Galones necesarios (redondeado hacia arriba a 0.01)', buy: 'Galones a comprar (galones enteros)', direct: 'Costo directo del trabajo', mk: 'Monto del markup', sell: 'Precio de venta', total: 'Total para el cliente', typed: 'Importe escrito (partida única)', saved: 'Tarifa guardada (Mis Precios)' }],
] as const) {
  Deno.test(`${own.toUpperCase()} workbook (recalculated) equals the site math; one typed line, the rest saved rates`, () => {
    const r = csv(file);
    assertEquals([L.gross, L.open, L.paintable, L.cover, L.need, L.buy].map((k) => num(row(r, k)[1])), [q.grossSqFt, q.openingsSqFt, q.paintableSqFt, q.coatSqFt, q.gallonsExact, q.gallonsToBuy]);
    assertEquals(Math.round(num(row(r, L.direct)[5]) * 100), job.directCents);
    assertEquals(num(row(r, L.mk)[5]), 132.63);
    assertEquals(Math.round(num(row(r, L.sell)[5]) * 100), job.priceCents);
    assertEquals(Math.round(num(row(r, L.total)[5]) * 100), job.priceCents);
    const lines = r.filter((x) => x[4] === L.typed || x[4] === L.saved).filter((x) => x[5] !== '');
    assertEquals(lines.length, 5);
    assertEquals(lines.filter((x) => x[4] === L.typed).length, 1);
    assertEquals(lines.map((x) => Math.round(num(x[5]) * 100)), costs.map((c) => c.cents));
  });
}

Deno.test('both workbooks carry an English and a Spanish customer page with the same total and the exclusions', () => {
  for (const base of ['paint-estimate-12x12-room', 'estimado-pintura-cuarto-12x12']) {
    const en = csv(`${base}-Customer estimate (EN).csv`).map((x) => x.join(' ')).join('\n');
    const es = csv(`${base}-Estimado al cliente (ES).csv`).map((x) => x.join(' ')).join('\n');
    assert(/Total\s+663\.13/.test(en), `${base} EN total`);
    assert(/Total\s+663\.13/.test(es), `${base} ES total`);
    assert(en.includes('2 coats') && es.includes('2 manos'));
    assert(en.includes('Homes built before 1978') && es.includes('Casas construidas antes de 1978'));
    assert(en.includes('Ceiling.') && es.includes('Techo (cielo raso).'));
    assert(!/markup/i.test(en) && !/markup/i.test(es), 'the customer never sees the markup');
  }
});

const PAGES = [
  { file: 'tools/painting-estimate-calculator.html', id: 'paint-kit', href: '/tools/downloads/paint-estimate-12x12-room.xlsx', cta: 'paint_kit_xlsx_en' },
  { file: 'es/herramientas/calculadora-estimado-pintura.html', id: 'kit-pintura', href: '/es/herramientas/descargas/estimado-pintura-cuarto-12x12.xlsx', cta: 'paint_kit_xlsx_es' },
];

for (const p of PAGES) {
  Deno.test(`${p.file}: kit section matches the workbook, links a real ungated file, no unproven claims`, () => {
    const s = read(p.file);
    const start = s.indexOf(`id="${p.id}"`);
    assert(start > 0);
    const sec = s.slice(start, s.indexOf('</section>', start));
    for (const v of ['351', '1.76', '$90.00', '$82.50', '$275.00', '$55.00', '$28.00', '$530.50', '$132.63', '$663.13']) assert(sec.includes(v), v);
    assert(sec.includes(`href="${p.href}" download data-cta="${p.cta}"`));
    const bytes = Deno.statSync(new URL(p.href.slice(1), ROOT)).size;
    assert(sec.includes(`${Math.round(bytes / 1024)} KB`), `size label ${Math.round(bytes / 1024)} KB`);
    const zip = Deno.readFileSync(new URL(p.href.slice(1), ROOT));
    assertEquals([zip[0], zip[1]], [0x50, 0x4b], 'xlsx is a zip');
    assert(!/<form|type="email"/.test(sec), 'no gate in front of the download');
    const text = sec.replace(/<[^>]+>/g, ' ');
    assert(!/faster|save[sd]? (time|hours)|ROI|in minutes|más rápido|ahorra(s)? (tiempo|horas)|en minutos/i.test(text), 'no speed/ROI claims');
    assert(/example|ejemplo/i.test(text), 'labelled as an example');
  });
}
