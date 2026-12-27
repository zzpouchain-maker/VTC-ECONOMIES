import { useState } from 'react';
import { CalendarDays, Download, FileText, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CATEGORY_META,
  PROJECTION_METHOD_LABELS,
  type CalculationSettings,
  type Expense,
  type SavingsGoal,
  type Vehicle,
} from '../types/vtc';
import {
  computeAnnualProjection,
  computeAnnualSummary,
  computeAverageConsumption,
  computePeriodSummary,
  computeSavingsTotals,
  filterExpensesByVehicle,
  formatEUR,
  formatMonthLabel,
  formatNumber,
  formatPercent,
  getAvailableMonths,
  getAvailableYears,
  getMonthKey,
  getPreviousMonthKey,
} from '../utils/calculations';
import { exportExpensesToCsv } from '../utils/storage';
import { APP_LOGO_SRC, CategoryIcon } from './CategoryIcon';

interface ReportsViewProps {
  vehicles: Vehicle[];
  activeVehicleId: string;
  expenses: Expense[];
  savingsGoals: SavingsGoal[];
  settings: CalculationSettings;
  selectedMonth: string;
  onChangeMonth: (mk: string) => void;
}

export function ReportsView({
  vehicles,
  activeVehicleId,
  expenses,
  savingsGoals,
  settings,
  selectedMonth,
  onChangeMonth,
}: ReportsViewProps) {
  const scoped = filterExpensesByVehicle(expenses, activeVehicleId);
  const availableMonths = getAvailableMonths(scoped);
  const availableYears = getAvailableYears(scoped);
  const [reportMode, setReportMode] = useState<'monthly' | 'annual'>('monthly');
  const [selectedYear, setSelectedYear] = useState<string>(
    availableYears[0] ?? String(new Date().getFullYear())
  );

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId);
  const fallbackKm = activeVehicle
    ? activeVehicle.estimatedMonthlyKm
    : vehicles.reduce((s, v) => s + v.estimatedMonthlyKm, 0);

  const summary = computePeriodSummary(scoped, selectedMonth, settings, fallbackKm);
  const prevMonth = getPreviousMonthKey(selectedMonth);
  const prevSummary = computePeriodSummary(scoped, prevMonth, settings, fallbackKm);
  const consumption = computeAverageConsumption(scoped, activeVehicle);
  const projection = computeAnnualProjection(scoped, selectedMonth, settings);
  const savingsTotals = computeSavingsTotals(savingsGoals);

  const monthExpenses = scoped.filter((e) => getMonthKey(e.date) === selectedMonth);
  const yearExpenses = scoped.filter((e) => e.date.startsWith(`${selectedYear}-`));
  const vehicleNames = Object.fromEntries(vehicles.map((v) => [v.id, v.name]));
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));

  const monthlyProShare = monthExpenses
    .filter((e) => (settings.includeEstimatedInTotals ? true : e.kind === 'actual'))
    .reduce((sum, e) => {
      const pct = vehicleMap.get(e.vehicleId)?.businessUsePercent ?? 100;
      return sum + e.amount * (pct / 100);
    }, 0);

  const avgBusinessPct =
    activeVehicle
      ? activeVehicle.businessUsePercent ?? 100
      : vehicles.length > 0
        ? Math.round(
            vehicles.reduce((s, v) => s + (v.businessUsePercent ?? 100), 0) / vehicles.length
          )
        : 100;

  const annualSummary = computeAnnualSummary(
    scoped,
    vehicles,
    selectedYear,
    settings,
    activeVehicleId
  );

  const observations: string[] = [];
  summary.byCategory.forEach((cat, idx) => {
    const prev = prevSummary.byCategory[idx];
    if (prev.total > 0 && cat.total > prev.total) {
      const pct = ((cat.total - prev.total) / prev.total) * 100;
      if (pct >= settings.alertThresholdPercent) {
        observations.push(
          `${CATEGORY_META[cat.category].label} en hausse de ${formatPercent(pct)} par rapport à ${formatMonthLabel(prevMonth)} (${formatEUR(cat.total - prev.total)} supplémentaires).`
        );
      }
    }
  });
  if (summary.estimatedTotal > 0) {
    observations.push(
      `Ce mois comporte ${formatEUR(summary.estimatedTotal)} de provisions estimées (${summary.countEstimated} ligne(s)), affichées séparément des dépenses réelles.`
    );
  }
  if (savingsTotals.monthly > 0) {
    observations.push(
      `Vos objectifs issus des simulateurs représentent un potentiel d'économie estimé à ${formatEUR(savingsTotals.monthly)}/mois (${formatEUR(savingsTotals.annual, 0)}/an).`
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls bar (hidden on print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented mode switcher */}
          <div className="flex rounded-lg border border-sky-700/50 bg-[#07183B] p-1">
            <button
              type="button"
              onClick={() => setReportMode('monthly')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                reportMode === 'monthly'
                  ? 'bg-sky-700 text-white'
                  : 'text-sky-200/80 hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Rapport mensuel
            </button>
            <button
              type="button"
              onClick={() => setReportMode('annual')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                reportMode === 'annual'
                  ? 'bg-sky-700 text-white'
                  : 'text-sky-200/80 hover:text-white'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Bilan annuel
            </button>
          </div>

          {reportMode === 'monthly' ? (
            <select
              id="report-month"
              aria-label="Mois du rapport"
              value={selectedMonth}
              onChange={(e) => onChangeMonth(e.target.value)}
              className="h-9 rounded-lg border border-sky-700/50 bg-[#07183B] px-3 text-sm font-medium text-sky-100 focus:border-cyan-400 focus:outline-none"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>
          ) : (
            <select
              id="report-year"
              aria-label="Année du bilan"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="h-9 rounded-lg border border-sky-700/50 bg-[#07183B] px-3 font-mono text-sm font-medium text-sky-100 focus:border-cyan-400 focus:outline-none"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Année {yr}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportExpensesToCsv(
                reportMode === 'monthly' ? monthExpenses : yearExpenses,
                vehicleNames,
                reportMode === 'monthly'
                  ? `vtc-economies-rapport-${selectedMonth}.csv`
                  : `vtc-economies-bilan-${selectedYear}.csv`
              )
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-700/50 bg-[#07183B] px-3.5 text-xs font-medium whitespace-nowrap text-sky-100 hover:bg-[#0B224D]"
          >
            <Download className="h-3.5 w-3.5" />
            {reportMode === 'monthly' ? 'Exporter CSV du mois' : `Exporter CSV ${selectedYear}`}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-700 px-4 text-xs font-medium whitespace-nowrap text-white hover:bg-sky-600"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer / PDF
          </button>
        </div>
      </div>

      {/* MONTHLY REPORT */}
      {reportMode === 'monthly' && (
        <article className="print-flat rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-6 sm:p-8">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-800/50 pb-5">
            <div className="flex items-center gap-3">
              <img
                src={APP_LOGO_SRC}
                alt="Logo VTC-ÉCONOMIES"
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-xl object-cover ring-1 ring-cyan-400/50"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Rapport mensuel — {formatMonthLabel(selectedMonth)}
                </h2>
                <p className="text-xs text-sky-200/70">
                  VTC-ÉCONOMIES · {activeVehicle ? `${activeVehicle.name} (${activeVehicle.plate})` : `Tous véhicules (${vehicles.length})`}
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-sky-200/70">
              <div>Généré le {new Date().toLocaleDateString('fr-FR')}</div>
              <div className="mt-0.5">Document indicatif non comptable</div>
            </div>
          </header>

          {/* Executive Summary Strip */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-b border-sky-800/40 pb-6 sm:grid-cols-4">
            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Total réel enregistré
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {formatEUR(summary.actualTotal)}
              </div>
              <div className="text-[11px] text-sky-200/60">{summary.countActual} dépense(s)</div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Quote-part usage pro (indicatif)
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-teal-300 tabular-nums">
                {formatEUR(monthlyProShare)}
              </div>
              <div className="text-[11px] text-sky-200/60">
                Base ~{avgBusinessPct} % pro
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Coût moyen / km
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {summary.costPerKm !== null ? `${formatNumber(summary.costPerKm, 3)} €` : '—'}
              </div>
              <div className="text-[11px] text-sky-200/60">
                {summary.distanceSource === 'odometer' ? 'Km relevés' : 'Km estimés'}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Coût moyen / jour
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {formatEUR(summary.costPerDay)}
              </div>
              <div className="text-[11px] text-sky-200/60">
                {activeVehicle && consumption.average !== null
                  ? `Conso : ${formatNumber(consumption.average, 1)} ${consumption.unit}`
                  : 'Base réelle'}
              </div>
            </div>
          </div>

          {/* Detailed Breakdown Table */}
          <section className="mt-6">
            <h3 className="font-display text-sm font-semibold text-white">
              Détail par catégorie
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-sky-800/50 text-xs font-medium text-sky-200/70">
                    <th className="py-2 pr-4">Catégorie</th>
                    <th className="px-3 py-2 text-right">Réel (€)</th>
                    <th className="px-3 py-2 text-right">Estimé (€)</th>
                    <th className="px-3 py-2 text-right">Part du mois</th>
                    <th className="py-2 pl-3 text-right">Variation M-1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-800/40">
                  {summary.byCategory.map((cat, idx) => {
                    const prev = prevSummary.byCategory[idx];
                    const diff = cat.total - prev.total;
                    const pct = prev.total > 0 ? (diff / prev.total) * 100 : Number.NaN;
                    return (
                      <tr key={cat.category}>
                        <td className="py-2.5 pr-4 font-medium text-sky-100">
                          <span className="inline-flex items-center gap-2.5">
                            <CategoryIcon category={cat.category} size="xs" />
                            {CATEGORY_META[cat.category].label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white">
                          {formatEUR(cat.actual)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-sky-200/70">
                          {cat.estimated > 0 ? formatEUR(cat.estimated) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-sky-200/85">
                          {formatNumber(cat.sharePercent, 1)} %
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums text-sky-200/85">
                          {diff === 0 ? '—' : `${diff > 0 ? '+' : ''}${formatEUR(diff)}`}
                          {Number.isFinite(pct) && diff !== 0 ? ` (${formatPercent(pct)})` : ''}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-sky-800/50 font-semibold">
                    <td className="py-3 pr-4 text-white">Total</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-white">
                      {formatEUR(summary.actualTotal)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-sky-200/85">
                      {formatEUR(summary.estimatedTotal)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-sky-200/85">
                      100,0 %
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-xs tabular-nums text-sky-100">
                      {formatEUR(summary.combinedTotal - prevSummary.combinedTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Annual Projection & Observations */}
          <section className="mt-6 grid grid-cols-1 gap-6 border-t border-sky-800/40 pt-6 md:grid-cols-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Projection annuelle (estimation)
              </h3>
              <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                {formatEUR(projection.annualEstimate, 0)} / an
              </div>
              <p className="mt-1 text-xs text-sky-200/70">
                Méthode : {PROJECTION_METHOD_LABELS[settings.projectionMethod].label}
              </p>
              <p className="mt-1 font-mono text-[11px] text-sky-200/85">
                {projection.formulaDescription}
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Observations &amp; postes à surveiller
              </h3>
              {observations.length === 0 ? (
                <p className="mt-2 text-xs text-sky-200/70">
                  Aucune variation notable au-delà de votre seuil ({settings.alertThresholdPercent} %) sur ce mois.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-sky-100">
                  {observations.map((obs, i) => (
                    <li key={i}>• {obs}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <footer className="mt-8 border-t border-sky-800/50 pt-4 text-[11px] leading-relaxed text-sky-200/70">
            Ce rapport est un outil autonome d&apos;aide à la gestion et d&apos;identification d&apos;économies pour chauffeur VTC. Il ne constitue ni une comptabilité officielle, ni un justificatif fiscal. Conservez vos factures originales pour votre expert-comptable ou vos déclarations.
          </footer>
        </article>
      )}

      {/* ANNUAL SUMMARY REPORT */}
      {reportMode === 'annual' && (
        <article className="print-flat rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-6 sm:p-8">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-800/50 pb-5">
            <div className="flex items-center gap-3">
              <img
                src={APP_LOGO_SRC}
                alt="Logo VTC-ÉCONOMIES"
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-xl object-cover ring-1 ring-cyan-400/50"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Bilan annuel — {selectedYear}
                </h2>
                <p className="text-xs text-sky-200/70">
                  VTC-ÉCONOMIES · {activeVehicle ? `${activeVehicle.name} (${activeVehicle.plate})` : `Tous véhicules (${vehicles.length})`}
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-sky-200/70">
              <div>Généré le {new Date().toLocaleDateString('fr-FR')}</div>
              <div className="mt-0.5">Synthèse indicative non comptable</div>
            </div>
          </header>

          {/* Annual KPI Strip */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-b border-sky-800/40 pb-6 sm:grid-cols-4">
            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Total réel {selectedYear}
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {formatEUR(annualSummary.actualTotal)}
              </div>
              <div className="text-[11px] text-sky-200/60">
                {annualSummary.countActual} dépense(s)
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Provisions estimées
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-sky-100 tabular-nums">
                {formatEUR(annualSummary.estimatedTotal)}
              </div>
              <div className="text-[11px] text-sky-200/60">
                {annualSummary.countEstimated} estimation(s)
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Coût moyen / km
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {annualSummary.costPerKm !== null ? `${formatNumber(annualSummary.costPerKm, 3)} €` : '—'}
              </div>
              <div className="text-[11px] text-sky-200/60">
                {annualSummary.distanceKm
                  ? `${annualSummary.distanceKm.toLocaleString('fr-FR')} km (${annualSummary.distanceSource === 'odometer' ? 'relevés' : 'estimés'})`
                  : 'Km insuffisants'}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-sky-200/70">
                Quote-part usage pro (indicatif)
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-teal-300 tabular-nums">
                {formatEUR(annualSummary.businessShareTotal)}
              </div>
              <div className="text-[11px] text-sky-200/60">
                Moy. {formatNumber(annualSummary.businessSharePercentAvg, 0)} % usage pro
              </div>
            </div>
          </div>

          {/* 12-Month Stacked Bar Chart */}
          <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-white">
                Répartition mensuelle {selectedYear}
              </h3>
              <div className="flex items-center gap-4 text-xs text-sky-200/70">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-600" />
                  Réel
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-600" />
                  Estimation
                </span>
              </div>
            </div>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={annualSummary.byMonth} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#163566" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}€`}
                    tick={{ fill: '#94A3B8', fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatEUR(Number(val)),
                      name === 'actual' ? 'Réel enregistré' : 'Estimation',
                    ]}
                    contentStyle={{
                      backgroundColor: '#07183B',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="actual" stackId="a" fill="#0284C7" maxBarSize={36} />
                  <Bar dataKey="estimated" stackId="a" fill="#475569" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Annual Category Breakdown */}
          <section className="mt-6 border-t border-sky-800/40 pt-6">
            <h3 className="font-display text-sm font-semibold text-white">
              Total annuel par catégorie
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-sky-800/50 text-xs font-medium text-sky-200/70">
                    <th className="py-2 pr-4">Catégorie</th>
                    <th className="px-3 py-2 text-right">Réel (€)</th>
                    <th className="px-3 py-2 text-right">Estimé (€)</th>
                    <th className="px-3 py-2 text-right">Total pris en compte</th>
                    <th className="py-2 pl-3 text-right">Part (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-800/40">
                  {annualSummary.byCategory.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-4 font-medium text-sky-100">
                        <span className="inline-flex items-center gap-2.5">
                          <CategoryIcon category={row.category} size="xs" />
                          {row.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white">
                        {formatEUR(row.actual)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-sky-200/70">
                        {row.estimated > 0 ? formatEUR(row.estimated) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-medium tabular-nums text-cyan-200">
                        {formatEUR(row.total)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums text-sky-200/85">
                        {formatNumber(row.sharePercent, 1)} %
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-sky-800/50 font-semibold">
                    <td className="py-3 pr-4 text-white">Total {selectedYear}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-white">
                      {formatEUR(annualSummary.actualTotal)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-sky-200/85">
                      {formatEUR(annualSummary.estimatedTotal)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-white">
                      {formatEUR(annualSummary.combinedTotal)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-xs tabular-nums text-sky-200/85">
                      100,0 %
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <footer className="mt-8 border-t border-sky-800/50 pt-4 text-[11px] leading-relaxed text-sky-200/70">
            Ce bilan annuel présente vos dépenses enregistrées localement et une ventilation indicative selon la part d&apos;usage professionnel configurée sur chaque fiche véhicule. Il ne remplace pas la comptabilité ni le calcul fiscal officiel de votre expert-comptable.
          </footer>
        </article>
      )}
    </div>
  );
}
