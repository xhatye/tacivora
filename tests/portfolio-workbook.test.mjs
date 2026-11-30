import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import XLSX from 'xlsx';
import {readPortfolioWorkbook} from '../src/portfolio-workbook.ts';

const headers = ['Référence dossier', 'Nom du dossier', 'Échéance TVA'];

test('l’import CSV conserve les accents, les références numériques et les caractères cités', async () => {
  const semicolon = '\uFEFF' + headers.join(';') + '\r\n0007;"Atelier; Lumière";27/11/2026\r\n';
  const [sheet] = await readPortfolioWorkbook(new File([semicolon], 'portefeuille.CSV'));
  assert.deepEqual(sheet.data, [headers, ['0007', 'Atelier; Lumière', '27/11/2026']]);

  const [comma] = await readPortfolioWorkbook(new File([
    headers.join(',') + '\n001,"Atelier, Lumière",2026-11-27',
  ], 'portefeuille.csv'));
  assert.deepEqual(comma.data[1], ['001', 'Atelier, Lumière', '2026-11-27']);

  const encoded = Buffer.from(headers.join(';') + '\n007;Atelier Lumière;27/11/2026', 'latin1');
  const [legacy] = await readPortfolioWorkbook(new File([encoded], 'export.csv'));
  assert.deepEqual(legacy.data[1], ['007', 'Atelier Lumière', '27/11/2026']);
});

test('l’import TSV lit un export Unicode et conserve les retours à la ligne entre guillemets', async () => {
  const text = headers.join('\t') + '\n001\t"Équipe\nNord"\t2026-11-27';
  const file = new File([Buffer.from('\uFEFF' + text, 'utf16le')], 'export.tsv');
  const [sheet] = await readPortfolioWorkbook(file);
  assert.deepEqual(sheet.data, [headers, ['001', 'Équipe\nNord', '2026-11-27']]);
});

for (const [ext, bookType] of [['xlsx', 'xlsx'], ['xls', 'biff8'], ['ods', 'ods']]) {
  test('l’import ' + ext + ' conserve les feuilles et les dates calendaires', async () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Notes']]), 'Notes');
    const table = XLSX.utils.aoa_to_sheet([
      [], headers, ['001', 'Atelier Lumière', new Date(2026, 10, 27)],
    ], {cellDates: true, dateNF: 'dd/mm/yyyy'});
    XLSX.utils.book_append_sheet(book, table, 'Portefeuille');
    const file = new File([XLSX.write(book, {bookType, type: 'array'})], 'export.' + ext);
    const sheets = await readPortfolioWorkbook(file);
    assert.deepEqual(sheets.map(sheet => sheet.sheet), ['Notes', 'Portefeuille']);
    assert.deepEqual(sheets[1].data, [[null, null, null], headers, ['001', 'Atelier Lumière', '2026-11-27']]);
  });
}

test('un fichier illisible, vide ou trop volumineux reçoit une erreur explicite', async () => {
  await assert.rejects(readPortfolioWorkbook(new File(['Du texte'], 'export.ods')), /Impossible de lire/);
  await assert.rejects(readPortfolioWorkbook(new File(['Du texte'], 'export.txt')), /Formats acceptés/);
  await assert.rejects(readPortfolioWorkbook(new File([], 'export.csv')), /vide/);
  await assert.rejects(readPortfolioWorkbook(new File([new Uint8Array(1024 * 1024 + 1)], 'export.csv')), /1 Mo/);
  const table = Array.from({length: 5_004}, (_, index) => 'HZ-' + index + ';Dossier ' + index).join('\n');
  await assert.rejects(readPortfolioWorkbook(new File([table], 'export.csv')), /plage trop grande/);
});

test('le modèle de portefeuille téléchargeable reste importable', async () => {
  const content = await readFile(new URL('../public/examples/portefeuille-tva.xlsx', import.meta.url));
  const sheets = await readPortfolioWorkbook(new File([content], 'portefeuille-tva.xlsx'));
  const table = sheets.find(sheet => sheet.data[0]?.includes('Référence dossier'));
  assert.equal(table?.data[1][0], 'EX-TVA-01');
  assert.equal(table?.data[2][0], 'EX-TVA-02');
});
