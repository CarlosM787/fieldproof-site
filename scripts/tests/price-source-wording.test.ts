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
