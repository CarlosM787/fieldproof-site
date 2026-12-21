// 2026-12-21: slim consent band so the home sample shows on the first phone screen.
import { assert } from 'jsr:@std/assert@1';
const read = (p: string) => Deno.readTextFileSync(new URL(`../../${p}`, import.meta.url)).replace(/\r\n/g, '\n');

Deno.test('consent band stays in the page flow (never a floating overlay) with two equal-width buttons', () => {
  const js = read('analytics.js');
  assert(js.includes("bar.style.cssText = 'position:static;"), 'in flow, not fixed (Cocoteo D3 lesson)');
  assert(!/te-consent[^\n]*position:fixed/.test(js), 'no fixed band');
  assert(js.includes("'display:grid;grid-template-columns:1fr 1fr;gap:6px;flex:0 0 auto'"), 'Allow and No are the same width');
  assert(js.includes('min-height:44px'), 'touch targets stay 44px');
  assert(js.includes("q: 'Count this visit with Google Analytics? It uses cookies. No ads.'"));
  assert(js.includes("q: '¿Contamos esta visita con Google Analytics? Usa cookies. Sin anuncios.'"));
});

Deno.test('home pages hide the header waitlist button on phones (the email box is right there)', () => {
  for (const p of ['index.html', 'es.html']) {
    const h = read(p);
    assert(h.includes('@media (max-width: 720px) { .hero .eyebrow { display: none; } .hero .sub { font-size: 17px; } a.btn[data-cta^="nav_get"] { display: none; } }'), p);
  }
});

Deno.test('"No ads" stays true: GA runs with Google Signals and ad personalisation off', () => {
  const js = read('analytics.js');
  assert(js.includes('allow_google_signals: false') && js.includes('allow_ad_personalization_signals: false'));
  assert(!/allow_google_signals: true|allow_ad_personalization_signals: true/.test(js));
});
