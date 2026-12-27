import {
  CATEGORY_LIST,
  CATEGORY_META,
  type AnnualProjectionMethod,
  type CalculationSettings,
  type Expense,
  type ExpenseCategory,
  type SavingsGoal,
  type Vehicle,
} from '../types/vtc';

export function formatEUR(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatNumber(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatPercent(value: number, withSign = true): string {
  if (!Number.isFinite(value)) return '—';
  const sign = withSign && value > 0 ? '+' : '';
  return `${sign}${formatNumber(value, 1)} %`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function getCurrentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (!monthKey || monthKey.length < 7) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  const text = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatShortMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  const text = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' }).format(d);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDateFR(dateStr: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getAvailableMonths(expenses: Expense[]): string[] {
  const set = new Set<string>();
  set.add(getCurrentMonthKey());
  for (const e of expenses) {
    if (e.date && e.date.length >= 7) {
      set.add(getMonthKey(e.date));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function filterExpensesByVehicle(expenses: Expense[], activeVehicleId: string): Expense[] {
  if (activeVehicleId === 'all') return expenses;
  return expenses.filter((e) => e.vehicleId === activeVehicleId);
}

export function filterExpensesByKind(expenses: Expense[], includeEstimated: boolean): Expense[] {
  if (includeEstimated) return expenses;
  return expenses.filter((e) => e.kind === 'actual');
}

export interface PeriodSummary {
  monthKey: string;
  actualTotal: number;
  estimatedTotal: number;
  combinedTotal: number;
  countActual: number;
  countEstimated: number;
  byCategory: Array<{
    category: ExpenseCategory;
    label: string;
    color: string;
    actual: number;
    estimated: number;
    total: number;
    sharePercent: number;
    count: number;
  }>;
  distanceKm: number | null;
  distanceSource: 'odometer' | 'estimated' | 'none';
  costPerKm: number | null;
  costPerDay: number;
}

export function computeDistanceFromOdometer(expenses: Expense[]): number | null {
  const withOdo = expenses
    .filter((e) => typeof e.odometer === 'number' && Number.isFinite(e.odometer) && (e.odometer as number) > 0)
    .sort((a, b) => (a.odometer as number) - (b.odometer as number));
  if (withOdo.length < 2) return null;
  const diff = (withOdo[withOdo.length - 1].odometer as number) - (withOdo[0].odometer as number);
  return diff > 0 ? diff : null;
}

export function computePeriodSummary(
  expenses: Expense[],
  monthKey: string,
  settings: CalculationSettings,
  fallbackMonthlyKm?: number
): PeriodSummary {
  const monthItems = expenses.filter((e) => getMonthKey(e.date) === monthKey);
  const actualItems = monthItems.filter((e) => e.kind === 'actual');
  const estimatedItems = monthItems.filter((e) => e.kind === 'estimated');

  const actualTotal = actualItems.reduce((sum, e) => sum + e.amount, 0);
  const estimatedTotal = estimatedItems.reduce((sum, e) => sum + e.amount, 0);
  const combinedTotal = settings.includeEstimatedInTotals ? actualTotal + estimatedTotal : actualTotal;

  const byCategoryMap: Record<ExpenseCategory, { actual: number; estimated: number; count: number }> = {
    fuel: { actual: 0, estimated: 0, count: 0 },
    ev_charge: { actual: 0, estimated: 0, count: 0 },
    maintenance: { actual: 0, estimated: 0, count: 0 },
    insurance: { actual: 0, estimated: 0, count: 0 },
    wash: { actual: 0, estimated: 0, count: 0 },
    toll: { actual: 0, estimated: 0, count: 0 },
    other: { actual: 0, estimated: 0, count: 0 },
  };

  for (const e of monthItems) {
    if (e.kind === 'actual') {
      byCategoryMap[e.category].actual += e.amount;
    } else {
      byCategoryMap[e.category].estimated += e.amount;
    }
    byCategoryMap[e.category].count += 1;
  }

  const byCategory = CATEGORY_LIST.map((cat) => {
    const row = byCategoryMap[cat.id];
    const total = settings.includeEstimatedInTotals ? row.actual + row.estimated : row.actual;
    return {
      category: cat.id,
      label: cat.shortLabel,
      color: cat.color,
      actual: row.actual,
      estimated: row.estimated,
      total,
      sharePercent: combinedTotal > 0 ? (total / combinedTotal) * 100 : 0,
      count: row.count,
    };
  });

  const odoDiff = computeDistanceFromOdometer(actualItems);
  let distanceKm: number | null = null;
  let distanceSource: 'odometer' | 'estimated' | 'none' = 'none';

  if (odoDiff && odoDiff > 0) {
    distanceKm = odoDiff;
    distanceSource = 'odometer';
  } else if (fallbackMonthlyKm && fallbackMonthlyKm > 0) {
    distanceKm = fallbackMonthlyKm;
    distanceSource = 'estimated';
  }

  const costPerKm = distanceKm && distanceKm > 0 ? combinedTotal / distanceKm : null;

  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate() || 30;
  const costPerDay = combinedTotal / daysInMonth;

  return {
    monthKey,
    actualTotal,
    estimatedTotal,
    combinedTotal,
    countActual: actualItems.length,
    countEstimated: estimatedItems.length,
    byCategory,
    distanceKm,
    distanceSource,
    costPerKm,
    costPerDay,
  };
}

export interface ConsumptionResult {
  average: number | null;
  unit: 'L/100 km' | 'kWh/100 km';
  sampleSize: number;
  distanceMeasured: number;
  totalVolume: number;
  explanation: string;
}

export function computeAverageConsumption(
  expenses: Expense[],
  vehicle: Vehicle | undefined
): ConsumptionResult {
  const isEV = vehicle?.powertrain === 'electric';
  const unit: 'L/100 km' | 'kWh/100 km' = isEV ? 'kWh/100 km' : 'L/100 km';
  const category: ExpenseCategory = isEV ? 'ev_charge' : 'fuel';

  const relevant = expenses
    .filter((e) => {
      if (e.kind !== 'actual' || e.category !== category) return false;
      const vol = isEV ? e.kwh : e.liters;
      return typeof e.odometer === 'number' && e.odometer > 0 && typeof vol === 'number' && vol > 0;
    })
    .sort((a, b) => (a.odometer as number) - (b.odometer as number));

  if (relevant.length < 2) {
    return {
      average: null,
      unit,
      sampleSize: relevant.length,
      distanceMeasured: 0,
      totalVolume: 0,
      explanation: isEV
        ? 'Ajoutez au moins 2 recharges avec kilométrage et kWh pour calculer la consommation réelle.'
        : 'Ajoutez au moins 2 pleins avec kilométrage et litres pour calculer la consommation réelle.',
    };
  }

  const first = relevant[0];
  const last = relevant[relevant.length - 1];
  const distance = (last.odometer as number) - (first.odometer as number);
  // Sum volume of entries AFTER the first odometer anchor
  const totalVolume = relevant.slice(1).reduce((sum, e) => sum + ((isEV ? e.kwh : e.liters) ?? 0), 0);

  if (distance <= 0 || totalVolume <= 0) {
    return {
      average: null,
      unit,
      sampleSize: relevant.length,
      distanceMeasured: 0,
      totalVolume: 0,
      explanation: 'Les relevés kilométriques doivent progresser pour obtenir une consommation valide.',
    };
  }

  const avg = (totalVolume / distance) * 100;
  return {
    average: avg,
    unit,
    sampleSize: relevant.length,
    distanceMeasured: distance,
    totalVolume,
    explanation: `Calculé entre ${first.odometer?.toLocaleString('fr-FR')} km et ${last.odometer?.toLocaleString('fr-FR')} km (${formatNumber(totalVolume, 1)} ${isEV ? 'kWh' : 'L'} ÷ ${distance.toLocaleString('fr-FR')} km × 100).`,
  };
}

export interface AnnualProjectionResult {
  annualEstimate: number;
  monthlyBasis: number;
  methodUsed: AnnualProjectionMethod;
  monthsCount: number;
  formulaDescription: string;
}

export function computeAnnualProjection(
  expenses: Expense[],
  selectedMonth: string,
  settings: CalculationSettings
): AnnualProjectionResult {
  const usable = filterExpensesByKind(expenses, settings.includeEstimatedInTotals);
  const byMonth = new Map<string, number>();

  for (const e of usable) {
    const mk = getMonthKey(e.date);
    byMonth.set(mk, (byMonth.get(mk) ?? 0) + e.amount);
  }

  const sortedMonths = Array.from(byMonth.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  if (sortedMonths.length === 0) {
    return {
      annualEstimate: 0,
      monthlyBasis: 0,
      methodUsed: settings.projectionMethod,
      monthsCount: 0,
      formulaDescription: 'Aucune dépense enregistrée pour projeter un coût annuel.',
    };
  }

  if (settings.projectionMethod === 'current_month_x12') {
    const basis = byMonth.get(selectedMonth) ?? 0;
    return {
      annualEstimate: basis * 12,
      monthlyBasis: basis,
      methodUsed: 'current_month_x12',
      monthsCount: 1,
      formulaDescription: `${formatEUR(basis)} (${formatMonthLabel(selectedMonth)}) × 12`,
    };
  }

  if (settings.projectionMethod === 'last_3_months_x4') {
    const slice = sortedMonths.slice(0, 3);
    const sum = slice.reduce((acc, [, v]) => acc + v, 0);
    const avg = sum / slice.length;
    return {
      annualEstimate: avg * 12,
      monthlyBasis: avg,
      methodUsed: 'last_3_months_x4',
      monthsCount: slice.length,
      formulaDescription: `(${formatEUR(sum)} ÷ ${slice.length} mois) × 12`,
    };
  }

  const total = sortedMonths.reduce((acc, [, v]) => acc + v, 0);
  const avg = total / sortedMonths.length;
  return {
    annualEstimate: avg * 12,
    monthlyBasis: avg,
    methodUsed: 'monthly_avg_x12',
    monthsCount: sortedMonths.length,
    formulaDescription: `(${formatEUR(total)} ÷ ${sortedMonths.length} mois) × 12`,
  };
}

export function computeMonthlySeries(
  expenses: Expense[],
  settings: CalculationSettings,
  maxMonths = 6
): Array<{
  monthKey: string;
  label: string;
  actual: number;
  estimated: number;
  total: number;
}> {
  const months = getAvailableMonths(expenses).slice(0, maxMonths).reverse();
  return months.map((mk) => {
    const items = expenses.filter((e) => getMonthKey(e.date) === mk);
    const actual = items.filter((e) => e.kind === 'actual').reduce((s, e) => s + e.amount, 0);
    const estimated = items.filter((e) => e.kind === 'estimated').reduce((s, e) => s + e.amount, 0);
    return {
      monthKey: mk,
      label: formatShortMonthLabel(mk),
      actual: Math.round(actual * 100) / 100,
      estimated: Math.round(estimated * 100) / 100,
      total: Math.round((settings.includeEstimatedInTotals ? actual + estimated : actual) * 100) / 100,
    };
  });
}

export function computeSavingsTotals(goals: SavingsGoal[]): { monthly: number; annual: number; activeCount: number } {
  const active = goals.filter((g) => g.active);
  const monthly = active.reduce((sum, g) => sum + g.monthlySaving, 0);
  const annual = active.reduce((sum, g) => sum + g.annualSaving, 0);
  return { monthly, annual, activeCount: active.length };
}

export function computeVehicleComparison(
  vehicles: Vehicle[],
  expenses: Expense[],
  settings: CalculationSettings
) {
  return vehicles.map((vehicle) => {
    const vExp = filterExpensesByKind(
      expenses.filter((e) => e.vehicleId === vehicle.id),
      settings.includeEstimatedInTotals
    );
    const months = new Set(vExp.map((e) => getMonthKey(e.date)));
    const monthsCount = Math.max(months.size, 1);
    const total = vExp.reduce((s, e) => s + e.amount, 0);
    const monthlyAvg = total / monthsCount;
    const odoDistance = computeDistanceFromOdometer(vExp);
    const costPerKm =
      odoDistance && odoDistance > 0
        ? total / odoDistance
        : vehicle.estimatedMonthlyKm > 0
          ? monthlyAvg / vehicle.estimatedMonthlyKm
          : null;
    const cons = computeAverageConsumption(vExp, vehicle);
    return {
      vehicle,
      total,
      monthsCount,
      monthlyAvg,
      annualProjection: monthlyAvg * 12,
      costPerKm,
      distanceSource: odoDistance && odoDistance > 0 ? 'odometer' : 'estimated',
      consumption: cons,
      count: vExp.length,
    };
  });
}

export function getCategoryLabel(cat: ExpenseCategory): string {
  return CATEGORY_META[cat]?.label ?? cat;
}

export type ReminderSeverity = 'done' | 'overdue' | 'soon' | 'ok';

export interface ReminderStatusInfo {
  severity: ReminderSeverity;
  label: string;
  remainingKm: number | null;
  remainingDays: number | null;
  progressPercent: number | null;
}

export function computeReminderStatus(
  reminder: import('../types/vtc').MaintenanceReminder,
  currentOdometer: number | undefined
): ReminderStatusInfo {
  if (reminder.completed) {
    return {
      severity: 'done',
      label: 'Effectué',
      remainingKm: null,
      remainingDays: null,
      progressPercent: 100,
    };
  }

  let remainingKm: number | null = null;
  let remainingDays: number | null = null;
  let kmSeverity: ReminderSeverity = 'ok';
  let dateSeverity: ReminderSeverity = 'ok';
  let progressPercent: number | null = null;

  if (typeof reminder.dueOdometer === 'number' && reminder.dueOdometer > 0 && typeof currentOdometer === 'number') {
    remainingKm = reminder.dueOdometer - currentOdometer;
    if (remainingKm <= 0) kmSeverity = 'overdue';
    else if (remainingKm <= Math.max(500, reminder.remindBeforeKm)) kmSeverity = 'soon';
    const windowKm = Math.max(reminder.remindBeforeKm * 5, 10000);
    progressPercent = Math.max(0, Math.min(100, ((windowKm - remainingKm) / windowKm) * 100));
  }

  if (reminder.dueDate) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = reminder.dueDate.split('-').map(Number);
    const due = new Date(y, m - 1, d);
    remainingDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (remainingDays <= 0) dateSeverity = 'overdue';
    else if (remainingDays <= Math.max(7, reminder.remindBeforeDays)) dateSeverity = 'soon';
    if (progressPercent === null) {
      const windowDays = Math.max(reminder.remindBeforeDays * 4, 120);
      progressPercent = Math.max(0, Math.min(100, ((windowDays - remainingDays) / windowDays) * 100));
    }
  }

  let severity: ReminderSeverity = 'ok';
  if (kmSeverity === 'overdue' || dateSeverity === 'overdue') severity = 'overdue';
  else if (kmSeverity === 'soon' || dateSeverity === 'soon') severity = 'soon';

  let label = 'À jour';
  if (severity === 'overdue') label = 'Échéance dépassée';
  else if (severity === 'soon') label = 'À prévoir bientôt';

  return { severity, label, remainingKm, remainingDays, progressPercent };
}

export function getAvailableYears(expenses: Expense[]): string[] {
  const years = new Set<string>();
  years.add(String(new Date().getFullYear()));
  for (const e of expenses) {
    if (e.date && e.date.length >= 4) {
      years.add(e.date.slice(0, 4));
    }
  }
  return Array.from(years).sort((a, b) => b.localeCompare(a));
}

export interface AnnualSummary {
  year: string;
  actualTotal: number;
  estimatedTotal: number;
  combinedTotal: number;
  countActual: number;
  countEstimated: number;
  businessShareTotal: number;
  businessSharePercentAvg: number;
  byMonth: Array<{
    monthKey: string;
    label: string;
    actual: number;
    estimated: number;
    total: number;
  }>;
  byCategory: Array<{
    category: ExpenseCategory;
    label: string;
    actual: number;
    estimated: number;
    total: number;
    sharePercent: number;
  }>;
  distanceKm: number | null;
  distanceSource: 'odometer' | 'estimated' | 'none';
  costPerKm: number | null;
}

export function computeAnnualSummary(
  expenses: Expense[],
  vehicles: Vehicle[],
  year: string,
  settings: CalculationSettings,
  activeVehicleId: string
): AnnualSummary {
  const yearItems = expenses.filter((e) => e.date.startsWith(`${year}-`));
  const actualItems = yearItems.filter((e) => e.kind === 'actual');
  const estimatedItems = yearItems.filter((e) => e.kind === 'estimated');

  const actualTotal = actualItems.reduce((s, e) => s + e.amount, 0);
  const estimatedTotal = estimatedItems.reduce((s, e) => s + e.amount, 0);
  const combinedTotal = settings.includeEstimatedInTotals ? actualTotal + estimatedTotal : actualTotal;

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const usableItems = settings.includeEstimatedInTotals ? yearItems : actualItems;
  const businessShareTotal = usableItems.reduce((sum, e) => {
    const pct = vehicleMap.get(e.vehicleId)?.businessUsePercent ?? 100;
    return sum + e.amount * (pct / 100);
  }, 0);
  const businessSharePercentAvg = combinedTotal > 0 ? (businessShareTotal / combinedTotal) * 100 : 100;

  const byMonth = Array.from({ length: 12 }, (_, idx) => {
    const mStr = String(idx + 1).padStart(2, '0');
    const mk = `${year}-${mStr}`;
    const items = yearItems.filter((e) => getMonthKey(e.date) === mk);
    const actual = items.filter((e) => e.kind === 'actual').reduce((s, e) => s + e.amount, 0);
    const estimated = items.filter((e) => e.kind === 'estimated').reduce((s, e) => s + e.amount, 0);
    const labelRaw = new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(Number(year), idx, 1));
    return {
      monthKey: mk,
      label: labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1),
      actual: Math.round(actual * 100) / 100,
      estimated: Math.round(estimated * 100) / 100,
      total: Math.round((settings.includeEstimatedInTotals ? actual + estimated : actual) * 100) / 100,
    };
  });

  const byCategory = CATEGORY_LIST.map((cat) => {
    const items = yearItems.filter((e) => e.category === cat.id);
    const actual = items.filter((e) => e.kind === 'actual').reduce((s, e) => s + e.amount, 0);
    const estimated = items.filter((e) => e.kind === 'estimated').reduce((s, e) => s + e.amount, 0);
    const total = settings.includeEstimatedInTotals ? actual + estimated : actual;
    return {
      category: cat.id,
      label: cat.label,
      actual,
      estimated,
      total,
      sharePercent: combinedTotal > 0 ? (total / combinedTotal) * 100 : 0,
    };
  });

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId);
  const odoDiff = computeDistanceFromOdometer(actualItems);
  const activeMonthsCount = Math.max(byMonth.filter((m) => m.actual > 0).length, 1);
  const estAnnualKm = (activeVehicle
    ? activeVehicle.estimatedMonthlyKm
    : vehicles.reduce((s, v) => s + v.estimatedMonthlyKm, 0)) * activeMonthsCount;

  let distanceKm: number | null = null;
  let distanceSource: 'odometer' | 'estimated' | 'none' = 'none';
  if (odoDiff && odoDiff > 0) {
    distanceKm = odoDiff;
    distanceSource = 'odometer';
  } else if (estAnnualKm > 0) {
    distanceKm = estAnnualKm;
    distanceSource = 'estimated';
  }

  const costPerKm = distanceKm && distanceKm > 0 ? combinedTotal / distanceKm : null;

  return {
    year,
    actualTotal,
    estimatedTotal,
    combinedTotal,
    countActual: actualItems.length,
    countEstimated: estimatedItems.length,
    businessShareTotal,
    businessSharePercentAvg,
    byMonth,
    byCategory,
    distanceKm,
    distanceSource,
    costPerKm,
  };
}

