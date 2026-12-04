// Dec. 4 review R4 / AI-discovery prompt: the AI organizes, the contractor prices. Prices come from
// My Prices OR amounts the contractor types, so "every dollar comes from your price list" was inaccurate.
import { assert } from 'jsr:@std/assert@1';
const read = (p: string) => Deno.readTextFileSync(new URL(p, import.meta.url));
Deno.test('home EN/ES state the real price source', () => {
  const en = read('../../index.html');
  const es = read('../../es.html');
  assert(!/Every dollar comes from your price list|every single dollar/.test(en));
  assert(!/Cada dólar sale de tu lista de precios|cada dólar del estimado/.test(es));
  assert(en.includes('Use the rates saved in My Prices or enter your own amounts'));
  assert(es.includes('Usa las tarifas guardadas en Mis Precios o ingresa tus propios importes'));
});

// Successor to 07a9f27 (website owner prompt 04): the same claim outside the rule section, meta, JSON-LD,
// the tools hub and the guides. Feature lists ("Your own price list") and privacy/deletion data lists stay:
// they describe what the app stores, not where every price comes from.
Deno.test('no page says every price comes only from the price list', () => {
  const files = ['../../index.html', '../../es.html', '../../tools/index.html',
    '../../guides/how-to-estimate-a-paint-job.html', '../../guides/markup-vs-margin.html',
    '../../es/guias/como-estimar-pintura.html', '../../es/guias/markup-vs-margen.html'];
  const banned = [/Priced from (<b>)?your(<\/b>)? (own )?price list/i, /from the contractor's own price list/,
    /every number comes from YOUR price list/, /from your own cost book/, /from your own price list, and your customer/,
    /Con precio de tu lista de precios/, /cada número sale de TU lista de precios/, /de tu propia lista de precios\. Cada línea/,
    /Every price comes from your own cost book/, /Cada precio sale de tu propia lista/];
  for (const f of files) {
    const s = read(f);
    for (const re of banned) assert(!re.test(s), `${f}: ${re}`);
  }
  const en = read('../../index.html');
  assert(en.includes('Priced with your saved rates or your own amounts, never AI guesses." />'), 'meta');
  assert(en.includes("priced with the contractor's saved rates or amounts they enter"), 'JSON-LD');
  assert(read('../../es.html').includes('cada número sale de Mis Precios o de un importe que tú escribes'));
});
