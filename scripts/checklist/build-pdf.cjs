// Builds assets/checklist-en.pdf and assets/checklist-es.pdf from checklist-{en,es}.html (one Letter page each).
// Run from the repo root: node scripts/checklist/build-pdf.cjs <path to playwright>
const path = require('path');
const { chromium } = require(process.argv[2] || 'playwright');
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'es']) {
    const p = await b.newPage();
    await p.goto('file://' + path.resolve(__dirname, `checklist-${lang}.html`).replace(/\\/g, '/'));
    await p.pdf({ path: path.resolve(__dirname, `../../assets/checklist-${lang}.pdf`), format: 'Letter', printBackground: true, preferCSSPageSize: true });
    const pages = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight / (11 * 96 - 0.9 * 96)));
    console.log(lang, 'approx pages', pages);
    await p.close();
  }
  await b.close();
})();
