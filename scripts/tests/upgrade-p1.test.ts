// Upgrade plan phase 1 (30_UPGRADE_PLAN.md, 2026-12-13): privacy wording for Cloudflare Web Analytics (1b) and a
// self-hosted demo clip option (1f). The privacy sentence may only go live together with, or after, Web Analytics is
// switched on for talkestimate.com (Carlos's line). The video section stays hidden until an approved clip is set.
// Run with:  npx deno test --allow-read scripts/tests/upgrade-p1.test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1';

const read = (p: string) => Deno.readTextFileSync(new URL(`../../${p}`, import.meta.url)).replace(/\r\n/g, '\n');

Deno.test('privacy: Cloudflare Web Analytics is disclosed in EN and ES, cookieless, and the page date moved', () => {
  const p = read('privacy.html');
  assert(p.includes('We also count visits with Cloudflare Web Analytics. It shows us totals: page views, page-load speed, and which site, country and type of device visits came from. It uses <b>no cookies</b>'));
  // Advisor 292: never understate what it reports.
  assert(!/only tells us how many times|solo nos dice cuántas veces/.test(p));
  assert(p.includes('También contamos las visitas con Cloudflare Web Analytics. Nos muestra totales: vistas de cada página, la velocidad de carga, y de qué sitio, país y tipo de dispositivo llegaron. <b>No usa cookies</b>'));
  assert(p.includes('Last updated: December 14, 2026') && p.includes('Última actualización: 14 de diciembre de 2026'));
  // The Google Analytics consent wording is untouched.
  assert(p.includes('Google Analytics only runs after you tap "Allow"'));
});

for (const page of ['index.html', 'es.html']) {
  const html = read(page);
  const script = html.slice(html.indexOf("var VIDEO_URL = '';") - 400, html.indexOf('</script>', html.indexOf("var VIDEO_URL = '';")));

  Deno.test(`${page}: the demo video is the approved TE5 Reel v6, self-hosted; hidden in the markup until the script shows it`, () => {
    assert(/<section id="video" hidden>/.test(html));
    assert(script.includes("var VIDEO_URL = '';"), 'no third-party player');
    assert(script.includes("var VIDEO_FILE = '/assets/video/te5-set-your-rate.mp4';") && script.includes("var VIDEO_POSTER = '/assets/video/te5-poster.png';"));
    assert(script.includes('if (!ok && !own) return;'));
    assert(script.includes("frame.classList.add('is-vertical')"), 'the 9:16 Reel gets a vertical frame');
  });

  Deno.test(`${page}: a self-hosted clip must live under /assets/video/ with a poster; nothing loads before Play`, () => {
    assert(script.includes('/^\\/assets\\/video\\/[a-z0-9-]+\\.(mp4|webm)$/.test(VIDEO_FILE)'));
    assert(script.includes('/^\\/assets\\/video\\/[a-z0-9-]+\\.(jpg|webp|png)$/.test(VIDEO_POSTER)'));
    const click = script.slice(script.indexOf("play.addEventListener('click'"));
    assert(click.indexOf("document.createElement('video')") > 0, 'the <video> is only created on Play');
    assert(!/document\.createElement\('video'\)/.test(script.slice(0, script.indexOf("play.addEventListener('click'"))));
    assertEquals((script.match(/source: 'self_hosted'/g) ?? []).length, 1);
  });

  Deno.test(`${page}: the video lead line is honest about what the clip is`, () => {
    assert(page === 'index.html'
      ? html.includes('A short look at the real app: the Android test build, with example data.')
      : html.includes('Un vistazo de 18 segundos a la app real (en inglés): la versión de prueba de Android, con datos de ejemplo.'));
    assert(!/grabado por el fundador|recorded by the founder/.test(html));
  });
}

// Carlos 12/13 ~23:00: iPhone and Android launch together. No page may still say Android-only or "iPhone later".
// Facts about the TEST build (screenshots "of the Android test build") stay, because they are true.
Deno.test('platform claim: every public page says iPhone and Android; no Android-first / iPhone-later wording', () => {
  const root = new URL('../../', import.meta.url);
  const pages: string[] = [];
  const walk = (dir: URL, rel: string) => {
    for (const e of Deno.readDirSync(dir)) {
      if (e.name.startsWith('.') || ['node_modules', 'scripts', '.cf-dist'].includes(e.name)) continue;
      if (e.isDirectory) walk(new URL(`${e.name}/`, dir), `${rel}${e.name}/`);
      else if (e.name.endsWith('.html')) pages.push(`${rel}${e.name}`);
    }
  };
  walk(root, '');
  const banned = /Android first|primero en Android|Android primero|Android coming soon|pronto en Android|iPhone later|iPhone más adelante|iPhone is next|iPhone es lo que sigue/i;
  const bad = pages.filter((p) => banned.test(read(p)));
  assertEquals(bad, []);
  for (const p of ['index.html', 'es.html']) {
    const h = read(p);
    assert(h.includes('"operatingSystem": "Android, iOS"'), `${p} schema lists both systems`);
    assert(/iPhone (and|&amp;|y) Android/.test(h.slice(h.indexOf('wl-hero-status'), h.indexOf('wl-hero-status') + 200)), `${p} hero status names both`);
    const hs = h.indexOf('<header class="hero">'); assert(hs > 0 && h.indexOf('</header>', hs) > hs, 'hero found');
    assert(!/App Store|Google Play|badge/i.test(h.slice(h.indexOf('<header class="hero">'), h.indexOf('</header>', h.indexOf('<header class="hero">')))), `${p}: no store names or badges in the hero`);
  }
});

// Carlos 12/13: "so people can sign up for both". Every waitlist form offers iPhone / Android / Both, optional, no default.
Deno.test('phone choice: every waitlist form offers iPhone / Android / Both, optional, nothing preselected, and it is sent', () => {
  const root = new URL('../../', import.meta.url);
  const pages: string[] = [];
  const walk = (dir: URL, rel: string) => {
    for (const e of Deno.readDirSync(dir)) {
      if (e.name.startsWith('.') || ['node_modules', 'scripts', '.cf-dist'].includes(e.name)) continue;
      if (e.isDirectory) walk(new URL(`${e.name}/`, dir), `${rel}${e.name}/`);
      else if (e.name.endsWith('.html')) pages.push(`${rel}${e.name}`);
    }
  };
  walk(root, '');
  let forms = 0;
  for (const p of pages) {
    const h = read(p);
    // 2026-12-21 (SalsaCoach lesson, mockup v3): the hero form is email only; every other form keeps the phone choice.
    for (const hf of h.matchAll(/<form class="wl-hero"[\s\S]*?<\/form>/g)) assert(!hf[0].includes('phone_type'), `${p}: hero is email only`);
    for (const m of h.matchAll(/<form class="(wl-inline|wl-form)"[\s\S]*?<\/form>/g)) {
      forms++;
      const f = m[0];
      const vals = [...f.matchAll(/name="phone_type"[^>]*value="([a-z]+)"|<option value="([a-z]+)">/g)].map((x) => x[1] ?? x[2]).filter(Boolean);
      for (const v of ['iphone', 'android', 'both']) assert(vals.includes(v), `${p} ${m[1]}: ${v}`);
      assert(f.includes('name="phone_type"'), `${p} ${m[1]}: has phone_type`);
      assert(!/name="phone_type"[^>]*checked|<option value="(iphone|android|both)" selected/.test(f), `${p}: nothing preselected`);
      assert(!/name="phone_type"[^>]*required/.test(f), `${p}: optional`);
    }
  }
  assert(forms >= 28, `checked ${forms} forms`); // 2 home bottom + 27 tool/guide (the 2 hero forms are email only)
  const js = read('assets/waitlist.js');
  assert(js.includes('phone_type: phoneType(form)') && js.includes('input[name="phone_type"]:checked') && js.includes('select[name="phone_type"]'));
  for (const p of ['index.html', 'es.html']) assert(read(p).includes("phone_type: document.getElementById('wl-phone').value"), `${p} bottom card sends it`);
});

Deno.test('platform line is confident and honest: no "Not out yet" / "Not released yet", no store, no date', () => {
  for (const p of ['index.html', 'es.html', 'support.html', 'account/index.html', 'es/cuenta/index.html']) {
    const h = read(p);
    assert(!/Not out yet|Not released yet —|Todavía no disponible —/.test(h), p);
    assert(!/available now|download|descarga|disponible ya|App Store|Google Play|Play Store/i.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), `${p}: no availability or store claim`);
  }
  assert(read('index.html').includes('<div class="wl-hero-status"><span class="cap">Coming to</span> <b>iPhone &amp; Android</b></div>'));
  assert(read('es.html').includes('<div class="wl-hero-status"><span class="cap">Próximamente en</span> <b>iPhone y Android</b></div>'));
});

// The clip on the site is byte-for-byte the Advisor-approved Instagram file (REEL FORMAT v6, TE5).
Deno.test('demo video file = approved TE5 Reel v6 (sha256 pinned), poster present, small enough', async () => {
  const bytes = Deno.readFileSync(new URL('../../assets/video/te5-set-your-rate.mp4', import.meta.url));
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map((b) => b.toString(16).padStart(2, '0')).join('');
  assertEquals(hash, 'eb44b9c43512a42c357ecdfc6a31c3695f050ad85bfc21cf9ce5918f37919705');
  assert(bytes.length < 1_000_000, 'under 1 MB');
  assert(Deno.statSync(new URL('../../assets/video/te5-poster.png', import.meta.url)).size < 200_000);
});

// Advisor 292 add. 6: privacy names the phone choice in its own words (EN + ES); no new launch-day promise.
Deno.test('privacy explains the optional phone choice; home promises "when it opens", not a launch day', () => {
  const p = read('privacy.html');
  assert(p.includes("If you tell us which phone you use (iPhone, Android or both), we keep it with your waitlist signup so we know who to tell first. It's optional."));
  assert(p.includes('Si nos dices qué teléfono usas (iPhone, Android o los dos), lo guardamos con tu registro en la lista de espera para saber a quién avisar primero. Es opcional.'));
  for (const h of [read('index.html'), read('es.html')]) assert(!/the day it opens|el día que abra/.test(h));
  assert(read('index.html').includes("we'll set you up personally when it opens.") && read('es.html').includes('te configuramos personalmente cuando abra.'));
  assert(read('assets/brand/brand.css').includes('.wl-phone { gap: 5px; flex-wrap: nowrap; }'), 'three pills on one line on small phones');
});

// MCR5 12/13: "Both / Ambos" on every phone choice; IG Owner: the video's end-card pill is not clickable, so a real Join sits under it.
Deno.test('phone choice reads iPhone, Android, Both / Ambos; a real Join button sits under the video', () => {
  for (const [f, both, cta] of [['index.html', 'Both', 'Join the waitlist ↓'], ['es.html', 'Ambos', 'Únete a la lista de espera ↓']] as const) {
    const h = read(f);
    assert(!h.includes('Los dos<'), f);
    const order = [...h.matchAll(/value="(iphone|android|both)"/g)].map((m) => m[1]).join(',');
    assert(/^(iphone,android,both,?)+$/.test(order + ','), `${f} order ${order}`);
    assert(h.includes(`<option value="both">${both}</option>`), f); // the hero pills left with the email-only hero (2026-12-21)
    const v = h.slice(h.indexOf('<section id="video"'), h.indexOf('</section>', h.indexOf('<section id="video"')));
    assert(v.includes(`href="#join" data-cta="video_waitlist">${cta}</a>`), f);
  }
});

// Option B (Carlos 12/14, 40_WHAT_YOU_GET_AND_WELCOME.md; Advisor 294 FIX 1): what you get, the checklist right away,
// the unsubscribe page, and the privacy sentence.
// 2026-12-21 first screen (Carlos; Advisor 346): the three option-B promises now sit in ONE line under the hero button.
Deno.test('option B: the same three honest promises, in one line under the hero button, EN + ES', () => {
  const en = read('index.html'), es = read('es.html');
  const one = (h: string) => { const f = h.slice(h.indexOf('id="join-top"'), h.indexOf('</form>', h.indexOf('id="join-top"'))); return f.slice(f.indexOf('class="wl-consent"')); };
  const e = one(en), s = one(es);
  for (const p of ['Free printable estimate checklist right away.', 'We email you to set up your rates, and when it opens.', 'No spam.']) assert(e.includes(p), p);
  for (const p of ['Lista gratis para revisar tus estimados, al instante.', 'Te escribimos para configurarte con tus tarifas, y cuando abra.', 'Sin spam.']) assert(s.includes(p), p);
  for (const h of [en, es]) {
    assert(!h.includes('class="wl-get"'), 'the old list is gone');
    assert(!/One email when it opens|Un correo cuando abra/.test(h), 'Advisor 294 FIX 1');
  }
});

Deno.test('option B: the checklist is offered the moment a signup is received (every form), and both PDFs exist (1 page)', () => {
  const js = read('assets/waitlist.js');
  assert(js.includes("a.href = ES ? '/assets/checklist-es.pdf' : '/assets/checklist-en.pdf';"));
  assert(js.includes('msg.textContent = T.ok;\n        window.teChecklistLink(msg);') || js.includes('msg.textContent = T.ok;\r\n        window.teChecklistLink(msg);'));
  for (const f of ['index.html', 'es.html']) assert(read(f).includes('if (window.teChecklistLink) window.teChecklistLink(msg);'), f);
  for (const l of ['en', 'es']) {
    const pdf = Deno.readFileSync(new URL(`../../assets/checklist-${l}.pdf`, import.meta.url));
    assert(pdf.length > 20_000 && pdf.length < 300_000, `${l} size`);
    const pages = new TextDecoder('latin1').decode(pdf).match(/\/Type\s*\/Page[^s]/g) ?? [];
    assertEquals(pages.length, 1, `${l} one page`);
    const src = read(`scripts/checklist/checklist-${l}.html`).replace(/<style>[\s\S]*?<\/style>/, '');
    assert(!/ganancia|guarantee|garantizado|#1\b|\bbest\b/i.test(src.replace(/Garantía, si la das|Warranty, if you give one/g, '')), `${l} honest`);
  }
});

Deno.test('unsubscribe page: noindex, no referrer, no analytics, token stripped from the URL, POST only to our API', () => {
  const u = read('unsubscribe.html');
  for (const s of ['<meta name="robots" content="noindex, nofollow" />', '<meta name="referrer" content="no-referrer" />',
    "connect-src https://api.talkestimate.com;", "history.replaceState(null, '', location.pathname", "method: 'POST'",
    'https://api.talkestimate.com/functions/v1/unsubscribe']) assert(u.includes(s), s);
  assert(!/analytics\.js|googletagmanager|cloudflareinsights/.test(u), 'no analytics');
  const h = read('_headers');
  assert(/\/unsubscribe\.html\r?\n  ! Referrer-Policy\r?\n  X-Robots-Tag: noindex, nofollow\r?\n  Cache-Control: no-store\r?\n  Referrer-Policy: no-referrer/.test(h));
  assert(!read('sitemap.xml').includes('unsubscribe'), 'not in the sitemap');
});

Deno.test('privacy: the welcome email and one-click unsubscribe are disclosed, EN + ES', () => {
  const p = read('privacy.html');
  assert(p.includes('When you join, we send you a welcome email (one at most) with a printable estimate checklist, and later we email you when TalkEstimate opens. Every email has a one-click unsubscribe link.'));
  assert(p.includes('Cuando te unes, te enviamos un correo de bienvenida (uno como máximo) con una lista para revisar estimados, y después te escribimos cuando TalkEstimate abra. Cada correo trae un enlace para darte de baja con un clic.'));
});

Deno.test('privacy names the AI vendor, not a model (2026-12-14 model migration keeps it true), EN + ES', () => {
  const p = read('privacy.html');
  assert(!/Whisper|GPT-4o/.test(p), 'no model names');
  assert(p.includes('OpenAI’s speech-to-text service') && p.includes('an OpenAI language model'));
  assert(p.includes('servicio de voz a texto de OpenAI') && p.includes('un modelo de lenguaje de OpenAI'));
});
