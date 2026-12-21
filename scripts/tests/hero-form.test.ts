// IG bio-link work order (MCR5 for Carlos, 2026-12-13): "that page in the Instagrams needs to be amazing". The bio link
// opens the home page, and the only form sat ~13 phone screens down. The hero now carries the waitlist form itself, above
// the fold on a phone. Nothing new is collected: same endpoint (assets/waitlist.js), email + the bot trap only (trade
// stays in the bottom card), same consent line, same attribution (utm_*, landing_page, referrer_host, language).
// Run with:  npx deno test --allow-read scripts/tests/hero-form.test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1';

const read = (p: string) => Deno.readTextFileSync(new URL(`../../${p}`, import.meta.url)).replace(/\r\n/g, '\n');
const CSS = read('assets/brand/brand.css');
const JS = read('assets/waitlist.js');

for (const [page, es] of [['index.html', false], ['es.html', true]] as const) {
  const html = read(page);
  const hero = html.slice(html.indexOf('<header class="hero">'), html.indexOf('</header>', html.indexOf('<header class="hero">')));
  const form = hero.slice(hero.indexOf('<form class="wl-hero"'), hero.indexOf('</form>') + 7);

  Deno.test(`${page}: one hero waitlist form, inside the hero copy, before the proof card`, () => {
    assertEquals((html.match(/<form class="wl-hero" id="join-top" data-waitlist data-form-name="waitlist_hero" /g) ?? []).length, 1);
    assert(form.length > 50, 'form is in the hero');
    assert(hero.indexOf('<form class="wl-hero"') < hero.indexOf('<div class="proof-col">'), 'before the proof card in the markup');
    assert(hero.indexOf('<p class="sub">') < hero.indexOf('<form class="wl-hero"'), 'after the one-line promise');
  });

  Deno.test(`${page}: the hero form collects nothing new`, () => {
    // 2026-12-21 (SalsaCoach lesson, mockup v3): email only up front; the phone question stays in the bottom form.
    assertEquals([...form.matchAll(/ name="([a-z_]+)"/g)].map((m) => m[1]).sort(), ['email', 'te_hp_x']);
    assert(form.includes('<input type="email" id="top-email" name="email"') && form.includes(' required />'));
    assert(form.includes('<input class="hp" type="text" name="te_hp_x" tabindex="-1" autocomplete="off" aria-hidden="true" />'));
    assert(form.includes('<div class="wl-msg" role="status" aria-live="polite"></div>'));
    assert(form.includes('<label for="top-email" class="sr-only">'));
    assert(es
      ? form.includes('<p class="wl-consent">Lista gratis para revisar tus estimados, al instante. Te escribimos para configurarte con tus tarifas, y cuando abra. Sin spam. Al unirte, aceptas nuestra <a href="privacy.html">Política de Privacidad</a>.</p>')
      : form.includes('<p class="wl-consent">Free printable estimate checklist right away. We email you to set up your rates, and when it opens. No spam. By joining, you agree to our <a href="privacy.html">Privacy&nbsp;Policy</a>.</p>'));
  });

  Deno.test(`${page}: honest status line (not out yet), same button words as every other waitlist button`, () => {
    assert(es ? form.includes('<span class="cap">Próximamente en</span> <b>iPhone y Android</b>') : form.includes('<span class="cap">Coming to</span> <b>iPhone &amp; Android</b>'));
    assert(form.includes(es ? '<button type="submit" data-cta="hero_waitlist">Únete a la lista de espera</button>' : '<button type="submit" data-cta="hero_waitlist">Join the waitlist</button>'));
    assert(!/\d[\d,]* (contractors|contratistas|people|personas) (joined|se unieron)/i.test(hero), 'no signup counts claimed');
  });

  Deno.test(`${page}: the shared form script is loaded once, from our own origin`, () => {
    assertEquals((html.match(/<script src="\/assets\/waitlist\.js" defer><\/script>/g) ?? []).length, 1);
  });
}

Deno.test('waitlist.js drives every data-waitlist form and sends the attribution', () => {
  assert(JS.includes("document.querySelectorAll('form[data-waitlist]')"));
  assert(JS.includes('attribution()') && JS.includes("'https://api.talkestimate.com/functions/v1/join-waitlist'"));
});

Deno.test('waitlist.js reports the hero as waitlist_hero and every other inline form as waitlist_inline (Advisor 288)', () => {
  assert(JS.includes("var formName = form.getAttribute('data-form-name') || 'waitlist_inline';"));
  assertEquals((JS.match(/form_name: formName/g) ?? []).length, 3);
});

Deno.test('phones: the compact hero rules exist so the button fits on screen 1 even with the first-visit analytics band (177bf15 live check)', () => {
  const m = CSS.slice(CSS.indexOf('@media (max-width: 520px) {'));
  assert(m.includes('.hero { padding-top: 22px; }') && m.includes('.hero h1 { font-size: 30px;'), 'compact hero on phones');
  assert(m.includes('.wl-hero-row { flex-direction: column;'), 'stacked email + button');
});

Deno.test('phone layout (2026-12-21): promise, form, then the proof card, then demo link and prices', () => {
  const m = CSS.slice(CSS.indexOf('@media (max-width: 860px) {'));
  const order = (sel: string) => Number(new RegExp(`${sel.replace(/[.]/g, '\\.')} \\{ order: (\\d+);`).exec(m)![1]);
  const seq = ['.hero-copy .eyebrow', '.hero-copy h1', '.hero-copy .sub', '.hero-copy .wl-hero', '.proof-col', '.hero-copy .hero-links', '.hero-copy .price-strip', '.hero-copy .hero-note', '.hero-copy .checks'].map(order);
  assertEquals(seq, [...seq].sort((a, b) => a - b));
  assertEquals(new Set(seq).size, seq.length);
});

// 2026-12-21 first screen (Carlos in Fieldproof: "I like the new website. Yeah, you can release it."; Advisor 346).
for (const [page, es] of [['index.html', false], ['es.html', true]] as const) {
  Deno.test(`${page}: first screen = honest headline, email box, then the sample, then everything else`, () => {
    const html = read(page);
    const hero = html.slice(html.indexOf('<header class="hero">'), html.indexOf('</header>', html.indexOf('<header class="hero">')));
    assert(hero.includes(es ? '<h1>Habla el trabajo.<br><em>Revisa el estimado.</em></h1>' : '<h1>Talk the job.<br><em>Review the estimate.</em></h1>'));
    assert(hero.includes(es ? 'Cuando paras, TalkEstimate lista el trabajo' : 'When you stop, TalkEstimate lists the work'), 'the real order: record, stop, list');
    assert(!/before you leave the driveway|antes de irte de la casa|watch the estimate build/i.test(html), 'no speed or live-build claims');
    const m = CSS.slice(CSS.indexOf('@media (max-width: 860px) {\n  .hero-grid { gap: 0; }'));
    const ord = (sel: string) => Number((m.match(new RegExp(sel.replace(/[.]/g, '\\.') + ' \\{ order: (\\d+);')) ?? [])[1]);
    assert(ord('.hero-copy .wl-hero') < ord('.proof-col') && ord('.proof-col') < ord('.hero-copy .hero-links') && ord('.proof-col') < ord('.hero-copy .price-strip'), 'phones: form, then sample, then the rest');
    assert(hero.includes('$894.72') && hero.includes(es ? 'Cuando paras: con tus tarifas guardadas' : 'After you stop: priced from your saved rates'));
  });
}
