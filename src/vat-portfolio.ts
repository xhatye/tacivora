export const portfolioFields = [
  ['reference', 'Référence dossier', ['reference', 'reference dossier', 'code client', 'code dossier', 'ref', 'reference client']],
  ['name', 'Nom du dossier', ['nom du dossier', 'dossier', 'client', 'nom', 'raison sociale', 'nom client']],
  ['responsible', 'Responsable', ['responsable', 'collaborateur', 'repreneur', 'responsable de dossier']],
  ['period', 'Période TVA', ['periode tva', 'periode']],
  ['deadline', 'Échéance TVA', ['echeance tva', 'echeance', 'date limite tva']],
  ['action', 'Prochaine action', ['prochaine action', 'action', 'action a faire']],
  ['documents', 'Pièces manquantes', ['pieces manquantes', 'pieces a reclamer', 'justificatifs manquants']],
  ['lastCheck', 'Dernier contrôle', ['dernier controle', 'controle']],
] as const;

export type PortfolioField = typeof portfolioFields[number][0];
export type PortfolioImportRow = Record<PortfolioField, string> & {line: number};
export type PortfolioImportResult = {
  campaignId: string;
  created: number;
  updated: number;
  unchanged: number;
  unassigned: number;
};
export const portfolioLimit = 100;
export const portfolioFieldLimits: Record<PortfolioField, number> = {
  reference: 80, name: 120, responsible: 150, period: 80, deadline: 10, action: 600, documents: 1000, lastCheck: 1000,
};

export function normalizePortfolioText(value: string) {
  return value.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr').replace(/\s+/g, ' ');
}

export function portfolioPeriodError(existing: string | null | undefined, incoming: string) {
  // Periods are free text. A blank is a partial update, not a request to change periods.
  const current = normalizePortfolioText(existing ?? '');
  const next = normalizePortfolioText(incoming);
  return current && next && current !== next
    ? 'Période TVA différente de celle du dossier. Corrigez la période ou choisissez une autre passation.'
    : '';
}

export function portfolioReference(value: string) {
  return value.trim().normalize('NFC').toLocaleUpperCase('fr');
}

export function parisToday() {
  return new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Paris'}).format(new Date());
}

export function coverIsActive(cover: {start: string; end: string; returnedAt?: string | null}, today = parisToday()) {
  return !cover.returnedAt && cover.start <= today && cover.end >= today;
}

export function validPortfolioDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

export function portfolioRowError(row: PortfolioImportRow) {
  if (!row.reference || !row.name) return 'La référence et le nom du dossier sont requis.';
  for (const [key, label] of portfolioFields) {
    if (row[key].length > portfolioFieldLimits[key]) return label + ' dépasse ' + portfolioFieldLimits[key] + ' caractères.';
  }
  if (row.deadline && !validPortfolioDate(row.deadline)) return 'Échéance invalide. Utilisez une cellule de date ou le format JJ/MM/AAAA.';
  return '';
}
