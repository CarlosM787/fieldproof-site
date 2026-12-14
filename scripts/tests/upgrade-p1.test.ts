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
  assert(p.includes('Last updated: December 13, 2026') && p.includes('Última actualización: 13 de diciembre de 2026'));
  // The Google Analytics consent wording is untouched.
  assert(p.includes('Google Analytics only runs after you tap "Allow"'));
});

for (const page of ['index.html', 'es.html']) {
  const html = read(page);
  const script = html.slice(html.indexOf("var VIDEO_URL = '';") - 400, html.indexOf('</script>', html.indexOf("var VIDEO_URL = '';")));

  Deno.test(`${page}: the demo video stays hidden by default (no URL, no file)`, () => {
    assert(/<section id="video" hidden>/.test(html));
    assert(script.includes("var VIDEO_URL = '';") && script.includes("var VIDEO_FILE = '';") && script.includes("var VIDEO_POSTER = '';"));
    assert(script.includes('if (!ok && !own) return;'));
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
      : html.includes('Un vistazo corto a la app real: la versión de prueba de Android, con datos de ejemplo.'));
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
    assert(/iPhone (and|y) Android/.test(h.slice(h.indexOf('wl-hero-status'), h.indexOf('wl-hero-status') + 200)), `${p} hero status names both`);
    const hs = h.indexOf('<header class="hero">'); assert(hs > 0 && h.indexOf('</header>', hs) > hs, 'hero found');
    assert(!/App Store|Google Play|badge/i.test(h.slice(h.indexOf('<header class="hero">'), h.indexOf('</header>', h.indexOf('<header class="hero">')))), `${p}: no store names or badges in the hero`);
  }
});
