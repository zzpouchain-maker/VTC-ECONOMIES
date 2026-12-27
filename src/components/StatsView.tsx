import { useState } from 'react';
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
  type Vehicle,
} from '../types/vtc';
import {
  computeAnnualProjection,
  computeAverageConsumption,
  computePeriodSummary,
  computeVehicleComparison,
  filterExpensesByVehicle,
  formatEUR,
  formatMonthLabel,
  formatNumber,
  formatPercent,
  getAvailableMonths,
  getPreviousMonthKey,
} from '../utils/calculations';
import { CategoryIcon } from './CategoryIcon';

interface StatsViewProps {
  vehicles: Vehicle[];
  activeVehicleId: string;
  expenses: Expense[];
  settings: CalculationSettings;
  theme: 'light' | 'dark';
}

export function StatsView({
  vehicles,
  activeVehicleId,
  expenses,
  settings,
  theme,
}: StatsViewProps) {
  const scoped = filterExpensesByVehicle(expenses, activeVehicleId);
  const availableMonths = getAvailableMonths(scoped);
  const defaultA = availableMonths[0] ?? new Date().toISOString().slice(0, 7);
  const defaultB = availableMonths[1] ?? getPreviousMonthKey(defaultA);

  const [periodA, setPeriodA] = useState(defaultA);
  const [periodB, setPeriodB] = useState(defaultB);

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId);
  const fallbackKm = activeVehicle
    ? activeVehicle.estimatedMonthlyKm
    : vehicles.reduce((s, v) => s + v.estimatedMonthlyKm, 0);

  const summaryA = computePeriodSummary(scoped, periodA, settings, fallbackKm);
  const summaryB = computePeriodSummary(scoped, periodB, settings, fallbackKm);
  const consumption = computeAverageConsumption(scoped, activeVehicle);
  const projection = computeAnnualProjection(scoped, periodA, settings);
  const vehicleComparison = computeVehicleComparison(vehicles, expenses, settings);

  const totalDiff = summaryA.combinedTotal - summaryB.combinedTotal;
  const totalDiffPct = summaryB.combinedTotal > 0 ? (totalDiff / summaryB.combinedTotal) * 100 : Number.NaN;

  const comparisonRows = summaryA.byCategory.map((catA, idx) => {
    const catB = summaryB.byCategory[idx];
    const diff = catA.total - catB.total;
    const pct = catB.total > 0 ? (diff / catB.total) * 100 : Number.NaN;
    return {
      category: catA.category,
      label: catA.label,
      fullLabel: CATEGORY_META[catA.category].label,
      amountA: Math.round(catA.total * 100) / 100,
      amountB: Math.round(catB.total * 100) / 100,
      diff,
      pct,
      shareA: catA.sharePercent,
    };
  });

  const chartData = comparisonRows.filter((r) => r.amountA > 0 || r.amountB > 0);

  return (
    <div className="space-y-6">
      {/* Period Comparison Header & Controls */}
      <section className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        <div className="flex flex-col justify-between gap-4 border-b border-sky-800/40 pb-4 dark:border-sky-800/45 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-base font-semibold text-white dark:text-white">
              Comparaison entre deux périodes
            </h2>
            <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
              Base de calcul actuelle : {settings.includeEstimatedInTotals ? 'Réel + estimations' : 'Dépenses réelles uniquement'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="stats-period-a" className="mb-1 block text-[11px] font-medium text-sky-200/70 dark:text-slate-400">
                Période A (référence)
              </label>
              <select
                id="stats-period-a"
                value={periodA}
                onChange={(e) => setPeriodA(e.target.value)}
                className="h-9 rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm font-medium text-sky-100 dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              >
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthLabel(mk)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stats-period-b" className="mb-1 block text-[11px] font-medium text-sky-200/70 dark:text-slate-400">
                Période B (comparée)
              </label>
              <select
                id="stats-period-b"
                value={periodB}
                onChange={(e) => setPeriodB(e.target.value)}
                className="h-9 rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm font-medium text-sky-100 dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              >
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthLabel(mk)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <div className="text-xs text-sky-200/70 dark:text-slate-400">Période A · {formatMonthLabel(periodA)}</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums dark:text-white">
              {formatEUR(summaryA.combinedTotal)}
            </div>
            <div className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
              {summaryA.costPerKm !== null ? `${formatNumber(summaryA.costPerKm, 3)} €/km` : 'Coût/km indisponible'}
              {summaryA.distanceSource === 'estimated' ? ' (km estimés)' : summaryA.distanceSource === 'odometer' ? ' (km relevés)' : ''}
            </div>
          </div>
          <div>
            <div className="text-xs text-sky-200/70 dark:text-slate-400">Période B · {formatMonthLabel(periodB)}</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums dark:text-white">
              {formatEUR(summaryB.combinedTotal)}
            </div>
            <div className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
              {summaryB.costPerKm !== null ? `${formatNumber(summaryB.costPerKm, 3)} €/km` : 'Coût/km indisponible'}
            </div>
          </div>
          <div>
            <div className="text-xs text-sky-200/70 dark:text-slate-400">Écart (A − B)</div>
            <div
              className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                totalDiff <= 0
                  ? 'text-teal-300 dark:text-teal-400'
                  : 'text-amber-300 dark:text-amber-400'
              }`}
            >
              {totalDiff > 0 ? '+' : ''}
              {formatEUR(totalDiff)}
            </div>
            <div className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
              {Number.isFinite(totalDiffPct)
                ? `${formatPercent(totalDiffPct)} (${totalDiff <= 0 ? 'baisse des coûts' : 'hausse des coûts'})`
                : 'Aucune donnée en période B'}
            </div>
          </div>
        </div>

        {/* Grouped Bar Chart */}
        {chartData.length > 0 && (
          <div className="mt-6 h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={theme === 'dark' ? '#163566' : '#E2E8F0'}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: theme === 'dark' ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}€`}
                  tick={{ fill: theme === 'dark' ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  formatter={(val, name) => [
                    formatEUR(Number(val)),
                    name === 'amountA' ? formatMonthLabel(periodA) : formatMonthLabel(periodB),
                  ]}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#07183B' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amountA" fill="#0284C7" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar
                  dataKey="amountB"
                  fill={theme === 'dark' ? '#475569' : '#CBD5E1'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Category Comparison Table */}
        <div className="mt-6 overflow-x-auto border-t border-sky-800/40 pt-4 dark:border-sky-800/45">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-sky-800/40 text-xs font-medium text-sky-200/70 dark:border-sky-800/45 dark:text-slate-400">
                <th className="py-2 pr-4">Catégorie</th>
                <th className="px-3 py-2 text-right">{formatMonthLabel(periodA)}</th>
                <th className="px-3 py-2 text-right">Part (%)</th>
                <th className="px-3 py-2 text-right">{formatMonthLabel(periodB)}</th>
                <th className="py-2 pl-3 text-right">Écart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {comparisonRows.map((row) => (
                <tr key={row.category}>
                  <td className="py-2.5 pr-4 font-medium text-sky-100 dark:text-slate-200">
                    <span className="inline-flex items-center gap-2.5">
                      <CategoryIcon category={row.category} size="xs" />
                      {row.fullLabel}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white dark:text-white">
                    {formatEUR(row.amountA)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-sky-200/70 dark:text-slate-400">
                    {formatNumber(row.shareA, 1)} %
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-sky-200/85 dark:text-slate-300">
                    {formatEUR(row.amountB)}
                  </td>
                  <td
                    className={`py-2.5 pl-3 text-right font-mono text-xs font-medium tabular-nums ${
                      row.diff === 0
                        ? 'text-slate-400'
                        : row.diff < 0
                          ? 'text-teal-300 dark:text-teal-400'
                          : 'text-amber-300 dark:text-amber-400'
                    }`}
                  >
                    {row.diff === 0 ? '—' : `${row.diff > 0 ? '+' : ''}${formatEUR(row.diff)}`}
                    {Number.isFinite(row.pct) && row.diff !== 0 ? ` (${formatPercent(row.pct)})` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Multi-vehicle Comparison */}
      {vehicles.length > 1 && (
        <section className="overflow-hidden rounded-xl border border-sky-700/50 bg-[#091A3C]/90 dark:border-sky-800/50 dark:bg-[#091A3C]/90">
          <div className="border-b border-sky-800/50 px-5 py-4 dark:border-sky-800/45">
            <h2 className="font-display text-base font-semibold text-white dark:text-white">
              Comparaison multi-véhicules
            </h2>
            <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
              Moyennes calculées sur les mois actifs enregistrés pour chaque véhicule.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-sky-800/40 text-xs font-medium text-sky-200/70 dark:border-sky-800/45 dark:text-slate-400">
                  <th className="px-5 py-3">Véhicule</th>
                  <th className="px-3 py-3 text-right">Dépenses totales</th>
                  <th className="px-3 py-3 text-right">Moy. mensuelle</th>
                  <th className="px-3 py-3 text-right">Coût au km</th>
                  <th className="px-3 py-3 text-right">Conso réelle</th>
                  <th className="px-5 py-3 text-right">Annuel estimé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {vehicleComparison.map((row) => (
                  <tr key={row.vehicle.id}>
                    <td className="px-5 py-3">
                      <div className="font-medium text-white dark:text-white">{row.vehicle.name}</div>
                      <div className="text-xs text-sky-200/70 dark:text-slate-400">
                        {row.vehicle.plate} · {row.vehicle.businessUsePercent ?? 100} % pro · {row.monthsCount} mois suivi(s) · {row.count} opérations
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-sky-100 dark:text-slate-300">
                      {formatEUR(row.total, 0)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium tabular-nums text-white dark:text-white">
                      {formatEUR(row.monthlyAvg, 0)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-sky-100 dark:text-slate-200">
                      {row.costPerKm !== null ? `${formatNumber(row.costPerKm, 3)} €` : '—'}
                      <span className="block text-[10px] font-sans text-slate-400">
                        {row.distanceSource === 'odometer' ? 'km relevés' : 'km estimés'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-sky-100 dark:text-slate-200">
                      {row.consumption.average !== null
                        ? `${formatNumber(row.consumption.average, 1)} ${row.consumption.unit}`
                        : '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-white dark:text-white">
                      {formatEUR(row.annualProjection, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Transparent Calculation Audit Box */}
      <section className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        <h2 className="font-display text-base font-semibold text-white dark:text-white">
          Transparence des calculs
        </h2>
        <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
          Chaque indicateur est calculé localement à partir de formules vérifiables et modifiables dans l&apos;onglet Fiche véhicule.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg bg-[#061431]/80 p-4 dark:bg-[#061431]/75">
            <div className="text-xs font-semibold text-sky-100 dark:text-slate-200">Coût annuel estimé</div>
            <p className="mt-1 text-xs text-sky-200/85 dark:text-slate-400">
              Méthode : {PROJECTION_METHOD_LABELS[settings.projectionMethod].label}
            </p>
            <p className="mt-1.5 font-mono text-xs text-white dark:text-slate-200">
              {projection.formulaDescription} = {formatEUR(projection.annualEstimate, 0)}
            </p>
          </div>

          <div className="rounded-lg bg-[#061431]/80 p-4 dark:bg-[#061431]/75">
            <div className="text-xs font-semibold text-sky-100 dark:text-slate-200">Consommation moyenne</div>
            <p className="mt-1 text-xs text-sky-200/85 dark:text-slate-400">{consumption.explanation}</p>
          </div>

          <div className="rounded-lg bg-[#061431]/80 p-4 dark:bg-[#061431]/75">
            <div className="text-xs font-semibold text-sky-100 dark:text-slate-200">Coût moyen au kilomètre</div>
            <p className="mt-1 text-xs text-sky-200/85 dark:text-slate-400">
              Total dépenses de la période ÷ écart kilométrique relevé. En l&apos;absence de 2 relevés dans le mois, utilise le kilométrage mensuel estimé sur la fiche véhicule (indiqué comme estimation).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
