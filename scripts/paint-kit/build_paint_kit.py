"""Builds the free, ungated 12 x 12 ft room paint-job workbooks (EN + ES) for the existing painting calculator pages.

    python scripts/paint-kit/build_paint_kit.py        (from the repo root; needs openpyxl)

Every number is an EXAMPLE the contractor replaces (yellow cells). The math is plain spreadsheet formulas that
mirror tools/assets/estimate-math.js (paintQuantities + quoteJob, markup mode); scripts/tests/paint-kit.test.ts
checks the LibreOffice-recalculated values (scripts/paint-kit/fixtures/*.csv) against that module.
Each workbook has the contractor's own sheet plus a customer estimate in English AND Spanish that reads from it,
so a Spanish-speaking contractor can hand an English-speaking customer the same job (and the other way round).
"""
import shutil
import subprocess
import tempfile
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.page import PageMargins

ROOT = Path(__file__).resolve().parents[2]
OUT = {
    'en': ROOT / 'tools' / 'downloads' / 'paint-estimate-12x12-room.xlsx',
    'es': ROOT / 'es' / 'herramientas' / 'descargas' / 'estimado-pintura-cuarto-12x12.xlsx',
}

INPUT = PatternFill('solid', fgColor='FFF4C2')   # yellow = "type your own number here"
HEAD = PatternFill('solid', fgColor='101828')
BOLD = Font(bold=True)
WHITE = Font(bold=True, color='FFFFFF')
TITLE = Font(bold=True, size=14)
THIN = Side(style='thin', color='D0D5DD')
BOX = Border(top=THIN, bottom=THIN, left=THIN, right=THIN)
MONEY = '"$"#,##0.00'
WRAP = Alignment(wrap_text=True, vertical='top')

T = {
    'en': {
        'own': 'Your numbers',
        'title': 'Paint job estimate: one 12 × 12 ft room (worked example)',
        'note': 'Example numbers, not market prices. Replace every yellow cell with your own measurements, your paint’s coverage and what you pay. Everything else recalculates.',
        'meas': 'Measurements', 'wallW': 'Wall width (ft)', 'wallH': 'Wall height (ft)', 'walls': 'How many walls',
        'doorW': 'Door width (ft)', 'doorH': 'Door height (ft)', 'doors': 'How many doors',
        'winW': 'Window width (ft)', 'winH': 'Window height (ft)', 'wins': 'How many windows',
        'coats': 'Coats', 'cov': 'Coverage, sq ft per gallon (from your paint’s label)', 'extra': 'Extra paint %',
        'qty': 'Paint you need', 'gross': 'Wall area (sq ft)', 'open': 'Doors and windows (sq ft, not painted)',
        'paintable': 'Paintable area (sq ft)', 'cover': 'Area to cover (sq ft, × coats)',
        'need': 'Gallons needed (rounded up to 0.01)', 'buy': 'Gallons to buy (whole gallons)',
        'rate': 'Your labor rate ($/hour)', 'rateSrc': 'Saved rate (My Prices)',
        'lines': 'Job lines', 'hItem': 'Item', 'hQty': 'Qty', 'hUnit': 'Unit', 'hPrice': 'Unit price', 'hSrc': 'Where the price comes from', 'hCost': 'Line cost',
        'lPaint': 'Wall paint', 'uGal': 'gal', 'srcSaved': 'Saved rate (My Prices)',
        'lPrep': 'Prep: move furniture to the center, cover floors, tape, fill small nail holes', 'uH': 'h',
        'lRoll': 'Cut in and roll all walls', 'lClean': 'Cleanup: remove tape and drop cloths, broom-clean',
        'lSup': 'Supplies: tape, plastic, roller covers, patch', 'uLot': 'lot', 'srcTyped': 'Typed amount (one-off line)',
        'price': 'Price', 'direct': 'Direct job cost', 'mkPct': 'Your markup on cost (%)', 'mk': 'Markup amount',
        'sell': 'Selling price', 'gm': 'Gross margin (% of price, not net profit)',
        'taxPct': 'Sales tax % (only if your state taxes this work; else 0)', 'tax': 'Sales tax', 'total': 'Total for the customer',
    },
    'es': {
        'own': 'Tus números',
        'title': 'Estimado de pintura: un cuarto de 12 × 12 pies (ejemplo resuelto)',
        'note': 'Números de ejemplo, no precios del mercado. Cambia cada celda amarilla por tus medidas, el rendimiento de tu pintura y lo que tú pagas. Todo lo demás se recalcula.',
        'meas': 'Medidas', 'wallW': 'Ancho de pared (pies)', 'wallH': 'Alto de pared (pies)', 'walls': 'Cuántas paredes',
        'doorW': 'Ancho de puerta (pies)', 'doorH': 'Alto de puerta (pies)', 'doors': 'Cuántas puertas',
        'winW': 'Ancho de ventana (pies)', 'winH': 'Alto de ventana (pies)', 'wins': 'Cuántas ventanas',
        'coats': 'Manos (capas)', 'cov': 'Rendimiento, pies² por galón (de la etiqueta de tu pintura)', 'extra': '% de pintura extra',
        'qty': 'Pintura que necesitas', 'gross': 'Área de paredes (pies²)', 'open': 'Puertas y ventanas (pies², no se pintan)',
        'paintable': 'Área a pintar (pies²)', 'cover': 'Área a cubrir (pies², × manos)',
        'need': 'Galones necesarios (redondeado hacia arriba a 0.01)', 'buy': 'Galones a comprar (galones enteros)',
        'rate': 'Tu tarifa de mano de obra ($/hora)', 'rateSrc': 'Tarifa guardada (Mis Precios)',
        'lines': 'Partidas del trabajo', 'hItem': 'Partida', 'hQty': 'Cant.', 'hUnit': 'Unidad', 'hPrice': 'Precio unitario', 'hSrc': 'De dónde sale el precio', 'hCost': 'Costo',
        'lPaint': 'Pintura para paredes', 'uGal': 'gal', 'srcSaved': 'Tarifa guardada (Mis Precios)',
        'lPrep': 'Preparación: mover muebles al centro, cubrir pisos, encintar, rellenar agujeritos de clavo', 'uH': 'h',
        'lRoll': 'Recortar y pintar con rodillo todas las paredes', 'lClean': 'Limpieza: quitar cinta y plásticos, dejar barrido',
        'lSup': 'Materiales: cinta, plástico, rodillos, masilla', 'uLot': 'lote', 'srcTyped': 'Importe escrito (partida única)',
        'price': 'Precio', 'direct': 'Costo directo del trabajo', 'mkPct': 'Tu markup sobre el costo (%)', 'mk': 'Monto del markup',
        'sell': 'Precio de venta', 'gm': 'Margen bruto (% del precio, no es ganancia neta)',
        'taxPct': '% de impuesto sobre ventas (solo si tu estado grava este trabajo; si no, 0)', 'tax': 'Impuesto sobre ventas', 'total': 'Total para el cliente',
    },
}

CUSTOMER = {
    'en': {
        'sheet': 'Customer estimate (EN)',
        'title': 'Estimate: interior painting, one 12 × 12 ft room',
        'biz': 'From', 'bizPh': '[Your business name, phone]', 'cust': 'For', 'custPh': '[Customer name, address]',
        'date': 'Date', 'datePh': '[date]', 'valid': 'This price is good for 30 days.',
        'inc': 'Work included',
        'i1': 'Prep: move furniture to the center of the room, cover floors, tape, fill small nail holes.',
        'i2a': 'Paint all walls, ', 'i2b': ' coats, in the color the customer picks before work starts.',
        'i3a': 'Paint and supplies included (', 'i3b': ' gal of wall paint).',
        'i4': 'Cleanup: remove tape and drop cloths and leave the room broom-clean.',
        'price': 'Price', 'tax': 'Sales tax', 'total': 'Total',
        'exc': 'Not included',
        'e': ['Ceiling.', 'Trim, doors and window frames.', 'Moving heavy furniture or appliances.',
              'Drywall repair beyond small nail holes.', 'Color changes after work starts.',
              'Homes built before 1978: lead-safe work rules may apply; quoted separately after a look at the job.'],
        'sign': 'Accepted by: ______________________   Date: ____________',
    },
    'es': {
        'sheet': 'Estimado al cliente (ES)',
        'title': 'Estimado: pintura interior, un cuarto de 12 × 12 pies',
        'biz': 'De', 'bizPh': '[Nombre de tu negocio, teléfono]', 'cust': 'Para', 'custPh': '[Nombre y dirección del cliente]',
        'date': 'Fecha', 'datePh': '[fecha]', 'valid': 'Este precio es válido por 30 días.',
        'inc': 'Trabajo incluido',
        'i1': 'Preparación: mover muebles al centro del cuarto, cubrir pisos, encintar, rellenar agujeritos de clavo.',
        'i2a': 'Pintar todas las paredes, ', 'i2b': ' manos, del color que el cliente elija antes de empezar.',
        'i3a': 'Pintura y materiales incluidos (', 'i3b': ' gal de pintura para paredes).',
        'i4': 'Limpieza: quitar cinta y plásticos y dejar el cuarto barrido.',
        'price': 'Precio', 'tax': 'Impuesto sobre ventas', 'total': 'Total',
        'exc': 'No incluye',
        'e': ['Techo (cielo raso).', 'Molduras, puertas y marcos de ventanas.', 'Mover muebles pesados o electrodomésticos.',
              'Reparación de drywall más allá de agujeritos de clavo.', 'Cambios de color después de empezar.',
              'Casas construidas antes de 1978: pueden aplicar reglas de trabajo seguro con plomo; se cotiza aparte después de ver el trabajo.'],
        'sign': 'Aceptado por: ______________________   Fecha: ____________',
    },
}


def page_setup(ws, last_row, last_col):
    ws.print_area = f'A1:{last_col}{last_row}'
    ws.page_setup.orientation = 'portrait'
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_margins = PageMargins(left=0.5, right=0.5, top=0.6, bottom=0.6)


def own_sheet(ws, t):
    ws.title = t['own']
    ws.column_dimensions['A'].width = 58
    for c, w in zip('BCDEF', (10, 8, 15, 30, 13)):
        ws.column_dimensions[c].width = w
    ws['A1'] = t['title']; ws['A1'].font = TITLE
    ws['A2'] = t['note']; ws['A2'].alignment = WRAP; ws.merge_cells('A2:F2'); ws.row_dimensions[2].height = 32

    def section(row, text):
        ws.cell(row, 1, text).font = WHITE
        for c in range(1, 7):
            ws.cell(row, c).fill = HEAD

    def inp(row, label, value, fmt=None):
        ws.cell(row, 1, label)
        cell = ws.cell(row, 2, value); cell.fill = INPUT; cell.border = BOX
        if fmt: cell.number_format = fmt

    def calc(row, label, formula, fmt=None, bold=False):
        ws.cell(row, 1, label).font = BOLD if bold else Font()
        cell = ws.cell(row, 2, formula)
        if fmt: cell.number_format = fmt
        if bold: cell.font = BOLD

    section(4, t['meas'])
    inp(5, t['wallW'], 12); inp(6, t['wallH'], 8); inp(7, t['walls'], 4)
    inp(8, t['doorW'], 3); inp(9, t['doorH'], 7); inp(10, t['doors'], 1)
    inp(11, t['winW'], 3); inp(12, t['winH'], 4); inp(13, t['wins'], 1)
    inp(14, t['coats'], 2); inp(15, t['cov'], 400); inp(16, t['extra'], 0)

    section(18, t['qty'])
    calc(19, t['gross'], '=B5*B6*B7', '0.##')
    calc(20, t['open'], '=B8*B9*B10+B11*B12*B13', '0.##')
    calc(21, t['paintable'], '=ROUND(B19-B20,2)', '0.##')
    calc(22, t['cover'], '=ROUND(B21*B14,2)', '0.##')
    # Same rounding as estimate-math.js paintQuantities: both go UP from the unrounded need.
    calc(23, t['need'], '=ROUNDUP(B22/B15*(1+B16/100)-0.0000001,2)', '0.00')
    calc(24, t['buy'], '=ROUNDUP(B22/B15*(1+B16/100)-0.000000001,0)', '0', bold=True)

    section(26, t['lines'])
    ws['A27'] = t['rate']; ws['B27'] = 55; ws['B27'].fill = INPUT; ws['B27'].border = BOX; ws['B27'].number_format = MONEY
    ws['E27'] = t['rateSrc']
    for c, h in enumerate((t['hItem'], t['hQty'], t['hUnit'], t['hPrice'], t['hSrc'], t['hCost']), start=1):
        cell = ws.cell(28, c, h); cell.font = BOLD; cell.border = BOX
    rows = [
        (t['lPaint'], '=B24', t['uGal'], 45, t['srcSaved']),
        (t['lPrep'], 1.5, t['uH'], '=$B$27', t['srcSaved']),
        (t['lRoll'], 5, t['uH'], '=$B$27', t['srcSaved']),
        (t['lClean'], 1, t['uH'], '=$B$27', t['srcSaved']),
        (t['lSup'], 1, t['uLot'], 28, t['srcTyped']),
    ]
    for i, (item, qty, unit, price, src) in enumerate(rows):
        r = 29 + i
        ws.cell(r, 1, item).alignment = WRAP
        q = ws.cell(r, 2, qty)
        if not str(qty).startswith('='): q.fill = INPUT
        ws.cell(r, 3, unit)
        p = ws.cell(r, 4, price); p.number_format = MONEY
        if not str(price).startswith('='): p.fill = INPUT
        ws.cell(r, 5, src)
        f = ws.cell(r, 6, f'=ROUND(B{r}*D{r},2)'); f.number_format = MONEY
        for c in range(1, 7): ws.cell(r, c).border = BOX

    section(35, t['price'])
    ws['A36'] = t['direct']; ws['F36'] = '=SUM(F29:F33)'
    ws['A37'] = t['mkPct']; ws['F37'] = 25; ws['F37'].fill = INPUT; ws['F37'].border = BOX
    ws['A38'] = t['mk']; ws['F38'] = '=ROUND(F36*F37/100,2)'
    ws['A39'] = t['sell']; ws['F39'] = '=F36+F38'; ws['A39'].font = BOLD; ws['F39'].font = BOLD
    ws['A40'] = t['gm']; ws['F40'] = '=IF(F39=0,0,(F39-F36)/F39)'; ws['F40'].number_format = '0.0%'
    ws['A41'] = t['taxPct']; ws['F41'] = 0; ws['F41'].fill = INPUT; ws['F41'].border = BOX
    ws['A42'] = t['tax']; ws['F42'] = '=ROUND(F39*F41/100,2)'
    ws['A43'] = t['total']; ws['F43'] = '=F39+F42'; ws['A43'].font = BOLD; ws['F43'].font = BOLD
    for r in (36, 38, 39, 42, 43): ws[f'F{r}'].number_format = MONEY
    page_setup(ws, 43, 'F')


def customer_sheet(ws, c, own):
    o = f"'{own}'!"
    ws.title = c['sheet']
    ws.column_dimensions['A'].width = 4
    ws.column_dimensions['B'].width = 80
    ws.column_dimensions['C'].width = 16
    ws['B1'] = c['title']; ws['B1'].font = TITLE
    ws['B3'] = f"{c['biz']}: {c['bizPh']}"
    ws['B4'] = f"{c['cust']}: {c['custPh']}"
    ws['B5'] = f"{c['date']}: {c['datePh']}"
    ws['B6'] = c['valid']
    ws['B8'] = c['inc']; ws['B8'].font = BOLD
    items = [c['i1'], f'="{c["i2a"]}"&{o}B14&"{c["i2b"]}"', f'="{c["i3a"]}"&{o}B24&"{c["i3b"]}"', c['i4']]
    for i, text in enumerate(items):
        ws.cell(9 + i, 1, f'{i + 1}.').alignment = Alignment(vertical='top')
        ws.cell(9 + i, 2, text).alignment = WRAP
    ws['B14'] = c['price']; ws['C14'] = f'={o}F39'
    ws['B15'] = c['tax']; ws['C15'] = f'={o}F42'
    ws['B16'] = c['total']; ws['C16'] = f'={o}F43'; ws['B16'].font = BOLD; ws['C16'].font = BOLD
    for r in (14, 15, 16): ws[f'C{r}'].number_format = MONEY; ws[f'C{r}'].border = BOX
    ws['B18'] = c['exc']; ws['B18'].font = BOLD
    for i, text in enumerate(c['e']):
        ws.cell(19 + i, 1, '•').alignment = Alignment(vertical='top')
        ws.cell(19 + i, 2, text).alignment = WRAP
    last = 19 + len(c['e']) + 1
    ws.cell(last, 2, c['sign'])
    page_setup(ws, last, 'C')


def build(lang):
    wb = Workbook()
    own = wb.active
    own_sheet(own, T[lang])
    for cl in ([lang, 'es' if lang == 'en' else 'en']):
        customer_sheet(wb.create_sheet(), CUSTOMER[cl], T[lang]['own'])
    wb.properties.title = T[lang]['title']
    wb.properties.creator = 'TalkEstimate'
    wb.calculation.fullCalcOnLoad = True
    OUT[lang].parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUT[lang])
    print('wrote', OUT[lang].relative_to(ROOT))


SOFFICE = r'C:\Program Files\LibreOffice\program\soffice.exe'
FIXTURES = ROOT / 'scripts' / 'paint-kit' / 'fixtures'
CSV_ALL_SHEETS = 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,true,false,false,false,-1'


def recalc_and_fixtures():
    """LibreOffice re-saves each workbook WITH calculated values (so phone/Drive previews show numbers, not blanks)
    and exports every sheet to CSV for the math test."""
    FIXTURES.mkdir(parents=True, exist_ok=True)
    for path in OUT.values():
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run([SOFFICE, '--headless', '--calc', '--convert-to', 'xlsx', '--outdir', tmp, str(path)], check=True, capture_output=True)
            shutil.copyfile(Path(tmp) / path.name, path)
            subprocess.run([SOFFICE, '--headless', '--convert-to', CSV_ALL_SHEETS, '--outdir', str(FIXTURES), str(path)], check=True, capture_output=True)
    print('recalculated; fixtures in', FIXTURES.relative_to(ROOT))


if __name__ == '__main__':
    for lang in ('en', 'es'):
        build(lang)
    recalc_and_fixtures()
