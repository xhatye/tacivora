export type PortfolioCell = string | number | boolean | null;
export type PortfolioSheet = {sheet: string; data: PortfolioCell[][]};

export const portfolioFormats = ['.xlsx', '.xls', '.ods', '.csv', '.tsv'] as const;
export const portfolioFileLimit = 1024 * 1024;
const rowLimit = 5_000;
const cellLimit = 250_000;

class PortfolioFileError extends Error {}

function decodeTable(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le', {fatal: true}).decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be', {fatal: true}).decode(bytes);
  try {
    return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

function normalizeCell(value: PortfolioCell | Date): PortfolioCell {
  if (!(value instanceof Date)) return value;
  if (Number.isNaN(value.getTime())) return null;
  // SheetJS represents spreadsheet dates at local midnight. Keep the calendar date.
  return [
    String(value.getFullYear()).padStart(4, '0'),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0'),
  ].join('-');
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((byte, index) => bytes[index] === byte);
}

export async function readPortfolioWorkbook(file: File): Promise<PortfolioSheet[]> {
  const ext = portfolioFormats.find(format => file.name.toLowerCase().endsWith(format));
  if (!ext) throw new PortfolioFileError('Formats acceptés : XLSX, XLS, ODS, CSV et TSV.');
  if (file.size > portfolioFileLimit) throw new PortfolioFileError('Choisissez un fichier de 1 Mo maximum.');
  if (!file.size) throw new PortfolioFileError('Ce fichier est vide.');

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const {read, utils} = await import('xlsx');
    const options = {dense: true, cellDates: true, cellFormula: false, cellHTML: false, sheetRows: rowLimit + 1};
    let workbook;
    if (ext === '.csv' || ext === '.tsv') {
      const text = decodeTable(bytes);
      if (!text.trim()) throw new PortfolioFileError('Ce fichier est vide.');
      if (text.includes('\0') || text.trimStart().startsWith('<')) throw new Error('Invalid delimited file');
      workbook = read(text, {...options, type: 'string', raw: true, FS: ext === '.tsv' ? '\t' : undefined});
    } else {
      const xlsSignature = startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]) ||
        (bytes[0] === 0x09 && [0x00, 0x02, 0x04, 0x08].includes(bytes[1]));
      if (ext === '.xls' ? !xlsSignature : !startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
        throw new Error('Invalid workbook signature');
      }
      workbook = read(bytes, {...options, type: 'array'});
    }

    let usedCells = 0;
    return workbook.SheetNames.map(name => {
      const sheet = workbook.Sheets[name];
      const ref = sheet?.['!fullref'] || sheet?.['!ref'];
      if (!ref) return {sheet: name, data: []};

      const {e: end} = utils.decode_range(ref);
      usedCells += (end.r + 1) * (end.c + 1);
      if (end.r >= rowLimit || usedCells > cellLimit) {
        throw new PortfolioFileError('Le tableur contient une plage trop grande. Exportez uniquement les colonnes et les lignes du portefeuille.');
      }
      const data = utils.sheet_to_json<(PortfolioCell | Date)[]>(sheet, {
        header: 1, range: {s: {r: 0, c: 0}, e: end}, blankrows: true, raw: true, defval: null,
      });
      return {sheet: name, data: data.map(row => row.map(normalizeCell))};
    });
  } catch (error) {
    if (error instanceof PortfolioFileError) throw error;
    throw new PortfolioFileError('Impossible de lire ce fichier. Vérifiez son format ou exportez à nouveau votre tableau.');
  }
}
