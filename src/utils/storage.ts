import { createSeedState } from '../data/seed';
import type { AppState, CsvImportProfile, EntryKind, Expense, ExpenseCategory } from '../types/vtc';
import { getCategoryLabel } from './calculations';

const STORAGE_KEY = 'vtc_planning_economies_v1';

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.vehicles) || !Array.isArray(parsed.expenses)) {
      return createSeedState();
    }
    const seed = createSeedState();
    const vehicles = parsed.vehicles.map((v) => ({
      ...v,
      businessUsePercent:
        typeof v.businessUsePercent === 'number' && Number.isFinite(v.businessUsePercent)
          ? Math.max(0, Math.min(100, v.businessUsePercent))
          : 100,
    }));
    return {
      vehicles,
      activeVehicleId: parsed.activeVehicleId ?? (vehicles[0]?.id ?? 'all'),
      expenses: parsed.expenses,
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      recurringTemplates: Array.isArray(parsed.recurringTemplates) ? parsed.recurringTemplates : [],
      quickFavorites: Array.isArray(parsed.quickFavorites) ? parsed.quickFavorites : [],
      settings: {
        ...seed.settings,
        ...(parsed.settings ?? {}),
      },
      isDemoData: Boolean(parsed.isDemoData),
      theme: 'dark',
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota full or blocked — fail silently without crashing UI
  }
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const s = value === undefined || value === null ? '' : String(value);
  if (s.includes(';') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportExpensesToCsv(expenses: Expense[], vehicleNames: Record<string, string>, filename: string): void {
  const headers = [
    'Date',
    'Véhicule',
    'Catégorie',
    'Libellé',
    'Type',
    'Montant (€)',
    'Kilométrage',
    'Litres',
    'kWh',
    'Prix unitaire (€)',
    'Station / Lieu',
    'Notes',
  ];

  const rows = expenses.map((e) => [
    e.date,
    vehicleNames[e.vehicleId] ?? e.vehicleId,
    getCategoryLabel(e.category),
    e.label,
    e.kind === 'actual' ? 'Réel' : 'Estimation',
    e.amount.toFixed(2).replace('.', ','),
    e.odometer ?? '',
    e.liters !== undefined ? e.liters.toFixed(2).replace('.', ',') : '',
    e.kwh !== undefined ? e.kwh.toFixed(2).replace('.', ',') : '',
    e.unitPrice !== undefined ? e.unitPrice.toFixed(3).replace('.', ',') : '',
    e.station ?? '',
    e.notes ?? '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsvCell).join(';'), ...rows.map((r) => r.map(escapeCsvCell).join(';'))].join('\n');

  triggerDownload(csvContent, filename, 'text/csv;charset=utf-8;');
}

export function exportStateToJson(state: AppState): void {
  const content = JSON.stringify(state, null, 2);
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(content, `vtc-economies-sauvegarde-${stamp}.json`, 'application/json');
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const CATEGORY_KEYWORD_MAP: Array<{ cat: ExpenseCategory; keywords: string[] }> = [
  { cat: 'fuel', keywords: ['carburant', 'fuel', 'gazole', 'diesel', 'essence', 'sp95', 'sp98', 'e85', 'plein', 'total', 'shell', 'esso', 'bp'] },
  { cat: 'ev_charge', keywords: ['recharge', 'electrique', 'électrique', 'ev', 'kwh', 'supercharge', 'ionity', 'tesla', 'borne', 'wallbox'] },
  { cat: 'maintenance', keywords: ['entretien', 'maintenance', 'pneu', 'vidange', 'revision', 'révision', 'garage', 'frein', 'controle', 'contrôle'] },
  { cat: 'insurance', keywords: ['assurance', 'insurance', 'maif', 'axa', 'allianz', 'macif', 'matmut', 'rc pro'] },
  { cat: 'wash', keywords: ['lavage', 'wash', 'elephant', 'éléphant', 'nettoyage', 'rouleau', 'aspirateur'] },
  { cat: 'toll', keywords: ['peage', 'péage', 'toll', 'autoroute', 'vinci', 'sanef', 'aprr', 'ulys', 'parking', 'aeroport', 'aéroport', 'cdg', 'orly'] },
];

function guessCategory(text: string): ExpenseCategory {
  const lower = text.toLowerCase();
  for (const item of CATEGORY_KEYWORD_MAP) {
    if (item.keywords.some((k) => lower.includes(k))) {
      return item.cat;
    }
  }
  return 'other';
}

function parseFrenchNumber(raw: string): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/\s|€/g, '').replace(',', '.');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Math.abs(num) : undefined;
}

function normalizeDate(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const fr = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (fr) return `${fr[3]}-${fr[2]}-${fr[1]}`;
  const dash = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dash) return `${dash[3]}-${dash[2]}-${dash[1]}`;
  return new Date().toISOString().slice(0, 10);
}

export function parseCsvExpenses(
  csvText: string,
  defaultVehicleId: string,
  profile: CsvImportProfile = 'auto'
): { imported: Expense[]; skipped: number } {
  const clean = csvText.replace(/^\uFEFF/, '');
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { imported: [], skipped: 0 };

  const headerLine = lines[0];
  const sep =
    profile === 'boursorama' || profile === 'banque_fr'
      ? headerLine.includes(';')
        ? ';'
        : ','
      : headerLine.includes(';')
        ? ';'
        : ',';

  const splitRow = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(headerLine).map((h) => h.toLowerCase());
  const findCol = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));

  let dateIdx = -1;
  let labelIdx = -1;
  let amountIdx = -1;
  const sideIdx = findCol(['side', 'sens', 'type']);

  if (profile === 'qonto') {
    dateIdx = findCol(['settlement_date', 'operation_date', 'emitted_at', 'date']);
    labelIdx = findCol(['counterpart_name', 'reference', 'note', 'libell', 'label']);
    amountIdx = findCol(['total_amount', 'amount_ttc', 'amount', 'montant']);
  } else if (profile === 'boursorama') {
    dateIdx = findCol(['dateop', 'dateval', 'date']);
    labelIdx = findCol(['label', 'libell', 'supplierfound']);
    amountIdx = findCol(['amount', 'montant']);
  } else if (profile === 'revolut') {
    dateIdx = findCol(['completed date', 'started date', 'date']);
    labelIdx = findCol(['description', 'label', 'merchant']);
    amountIdx = findCol(['amount', 'montant']);
  } else if (profile === 'banque_fr') {
    dateIdx = findCol(['date opération', 'date operation', 'date']);
    labelIdx = findCol(['libellé', 'libelle', 'label', 'opération', 'description']);
    amountIdx = findCol(['débit', 'debit', 'montant', 'amount']);
  } else {
    dateIdx = findCol(['date']);
    labelIdx = findCol(['libell', 'label', 'description', 'marchand', 'nom', 'counterpart']);
    amountIdx = findCol(['montant', 'amount', 'total', 'prix', 'debit', 'débit']);
  }

  const catIdx = findCol(['catég', 'categ', 'category']);
  const kindIdx = findCol(['statut', 'réel', 'reel', 'kind']);
  const odoIdx = findCol(['kilo', 'km', 'odo']);
  const litersIdx = findCol(['litre', 'liter']);
  const kwhIdx = findCol(['kwh']);

  const imported: Expense[] = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    if (profile === 'qonto' && sideIdx >= 0) {
      const sideVal = (cols[sideIdx] ?? '').toLowerCase();
      if (sideVal === 'credit' || sideVal === 'crédit') {
        skipped++;
        continue;
      }
    }

    const amountRaw = amountIdx >= 0 ? cols[amountIdx] : cols[cols.length - 1];
    // Skip positive credits on bank exports that mix debits and credits
    if (profile === 'boursorama' || profile === 'revolut') {
      const cleanedRaw = (amountRaw ?? '').replace(/\s|€/g, '').replace(',', '.');
      const signed = Number.parseFloat(cleanedRaw);
      if (Number.isFinite(signed) && signed > 0) {
        skipped++;
        continue;
      }
    }

    const amount = parseFrenchNumber(amountRaw ?? '');
    if (!amount || amount <= 0) {
      skipped++;
      continue;
    }

    const label = (labelIdx >= 0 ? cols[labelIdx] : cols[1]) || 'Dépense importée';
    const rawCat = catIdx >= 0 ? cols[catIdx] : '';
    const category = guessCategory(`${rawCat} ${label}`);
    const rawDate = (dateIdx >= 0 ? cols[dateIdx] : '').slice(0, 10);
    const date = normalizeDate(rawDate);
    const kindText = kindIdx >= 0 ? (cols[kindIdx] ?? '').toLowerCase() : '';
    const kind: EntryKind = kindText.includes('estim') || kindText.includes('prévi') ? 'estimated' : 'actual';

    imported.push({
      id: `imp-${Date.now()}-${i}`,
      vehicleId: defaultVehicleId,
      category,
      date,
      amount: Math.round(amount * 100) / 100,
      kind,
      recurrence: 'once',
      label: label.slice(0, 120),
      odometer: odoIdx >= 0 ? parseFrenchNumber(cols[odoIdx] ?? '') : undefined,
      liters: litersIdx >= 0 ? parseFrenchNumber(cols[litersIdx] ?? '') : undefined,
      kwh: kwhIdx >= 0 ? parseFrenchNumber(cols[kwhIdx] ?? '') : undefined,
    });
  }

  return { imported, skipped };
}
