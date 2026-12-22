// 2026-12-22 (A17 slot F1/F2): the hero sample must only show what the app really does.
// The app does not work out wall area from room dimensions (it asks for the quantity), and it
// will not price the estimate until every line has a quantity (the pickup hours).
import { assert } from 'jsr:@std/assert@1';
const read = (p: string) => Deno.readTextFileSync(new URL(`../../${p}`, import.meta.url)).replace(/\r\n/g, '\n');
const card = (p: string) => { const h = read(p); const i = h.indexOf('<figure class="proof">'); return h.slice(i, h.indexOf('</figure>', i)); };

for (const [page, area, waits, total] of [
  ['index.html', 'about four hundred sixteen square feet', 'The estimate waits for your hours', 'Priced so far'],
  ['es.html', 'unos cuatrocientos dieciséis pies cuadrados', 'El estimado espera tus horas', 'Con precio hasta ahora'],
] as const) {
  Deno.test(`${page}: the speaker says the wall area; no room size the app would have to convert`, () => {
    const c = card(page);
    assert(c.includes(area), 'the area is spoken');
    assert(!/twelve by fourteen|doce por catorce|eight-foot ceilings|techos de ocho pies/i.test(c), 'no dimensions-to-area claim');
  });
  Deno.test(`${page}: the total is labelled as the priced lines, and pricing waits for the pickup hours`, () => {
    const c = card(page);
    assert(c.includes(waits));
    assert(c.includes(`<span>${total}</span>`));
    assert(!/Total so far|Total hasta ahora/.test(c));
  });
}

Deno.test('es.html: the hero quote uses curly quotes like the English page', () => {
  const c = card('es.html');
  assert(c.includes('<blockquote class="proof-quote">“') && c.includes('.”</blockquote>'));
});
