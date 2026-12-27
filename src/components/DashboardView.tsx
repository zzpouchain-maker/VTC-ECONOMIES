import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calculator,
  Check,
  Gauge,
  PiggyBank,
  Plus,
  Repeat,
  TrendingDown,
  Wallet,
  Zap,
  Fuel,
} from 'lucide-react';
import { APP_IMAGES, CategoryIcon } from './CategoryIcon';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CalculationSettings,
  Expense,
  NavScreen,
  QuickFavorite,
  SavingsGoal,
  Vehicle,
} from '../types/vtc';
import { CATEGORY_META, PROJECTION_METHOD_LABELS } from '../types/vtc';
import {
  computeAnnualProjection,
  computeAverageConsumption,
  computeMonthlySeries,
  computePeriodSummary,
  computeSavingsTotals,
  computeVehicleComparison,
  filterExpensesByVehicle,
  formatDateFR,
  formatEUR,
  formatMonthLabel,
  formatNumber,
  formatPercent,
  getAvailableMonths,
  getPreviousMonthKey,
} from '../utils/calculations';

interface DashboardViewProps {
  vehicles: Vehicle[];
  activeVehicleId: string;
  expenses: Expense[];
  savingsGoals: SavingsGoal[];
  quickFavorites: QuickFavorite[];
  urgentReminderCount: number;
  pendingRecurringCount: number;
  settings: CalculationSettings;
  selectedMonth: string;
  onChangeMonth: (mk: string) => void;
  onNavigate: (screen: NavScreen) => void;
  onEditExpense: (expense: Expense) => void;
  onQuickAddFavorite: (fav: QuickFavorite) => void;
  onGenerateRecurringMonth: () => number;
  theme: 'light' | 'dark';
}

export function DashboardView({
  vehicles,
  activeVehicleId,
  expenses,
  savingsGoals,
  quickFavorites,
  urgentReminderCount,
  pendingRecurringCount,
  settings,
  selectedMonth,
  onChangeMonth,
  onNavigate,
  onEditExpense,
  onQuickAddFavorite,
  onGenerateRecurringMonth,
  theme,
}: DashboardViewProps) {
  const [quickToast, setQuickToast] = useState('');
  const scopedExpenses = filterExpensesByVehicle(expenses, activeVehicleId);
  const availableMonths = getAvailableMonths(scopedExpenses);
  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId);
  const fallbackMonthlyKm = activeVehicle
    ? activeVehicle.estimatedMonthlyKm
    : vehicles.reduce((sum, v) => sum + v.estimatedMonthlyKm, 0);

  const currentSummary = computePeriodSummary(scopedExpenses, selectedMonth, settings, fallbackMonthlyKm);
  const prevMonth = getPreviousMonthKey(selectedMonth);
  const prevSummary = computePeriodSummary(scopedExpenses, prevMonth, settings, fallbackMonthlyKm);

  const diffEuro = currentSummary.combinedTotal - prevSummary.combinedTotal;
  const diffPct =
    prevSummary.combinedTotal > 0 ? (diffEuro / prevSummary.combinedTotal) * 100 : Number.NaN;

  const consumption = computeAverageConsumption(scopedExpenses, activeVehicle);
  const projection = computeAnnualProjection(scopedExpenses, selectedMonth, settings);
  const monthlySeries = computeMonthlySeries(scopedExpenses, settings, 6);
  const savingsTotals = computeSavingsTotals(savingsGoals);
  const comparison = computeVehicleComparison(vehicles, expenses, settings);

  const budgetTarget = activeVehicle
    ? activeVehicle.monthlyBudget
    : vehicles.reduce((sum, v) => sum + v.monthlyBudget, 0);
  const budgetRatio = budgetTarget > 0 ? (currentSummary.combinedTotal / budgetTarget) * 100 : 0;

  const recentExpenses = [...scopedExpenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const vehicleNameById = Object.fromEntries(vehicles.map((v) => [v.id, v.name]));

  const nonZeroCategories = [...currentSummary.byCategory]
    .filter((c) => c.total > 0 || c.estimated > 0)
    .sort((a, b) => b.total - a.total);

  const scopedFavorites = quickFavorites.filter(
    (f) => activeVehicleId === 'all' || f.vehicleId === activeVehicleId
  );

  const showToast = (msg: string) => {
    setQuickToast(msg);
    setTimeout(() => setQuickToast(''), 3200);
  };

  if (vehicles.length === 0) {
    return (
      <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 px-6 py-16 text-center dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        <h2 className="font-display text-xl font-semibold text-white dark:text-white">
          Commencez par renseigner votre véhicule
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-sky-200/70 dark:text-slate-400">
          Ajoutez votre véhicule VTC (motorisation, kilométrage mensuel estimé et budget cible) pour enregistrer vos premières dépenses et obtenir vos coûts au kilomètre.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('vehicle')}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-700 px-5 text-sm font-medium text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />
            Ajouter mon véhicule
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dynamic Hero Banner with Contrast Scrim */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0B111B] dark:border-sky-800/45">
        <img
          src={APP_IMAGES.heroBanner}
          alt="Berline VTC sur une avenue parisienne au crépuscule"
          referrerPolicy="no-referrer"
          className="h-44 w-full object-cover object-center opacity-75 sm:h-48"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B111B]/95 via-[#0B111B]/75 to-[#0B111B]/25" />
        <div className="absolute inset-0 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-sky-300">
              {activeVehicle
                ? `${activeVehicle.name} · ${activeVehicle.plate} · ${activeVehicle.currentOdometer.toLocaleString('fr-FR')} km`
                : `Vue consolidée · ${vehicles.length} véhicules suivis`}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
              Pilotez vos coûts et réduisez vos dépenses VTC
            </h2>
            <p className="mt-1 text-xs text-slate-200 sm:text-sm">
              {savingsTotals.annual > 0
                ? `${formatEUR(savingsTotals.annual, 0)} / an d'économies potentielles identifiées sur vos objectifs actifs.`
                : 'Suivez chaque dépense réelle et comparez vos postes pour dégager plus de marge.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              id="dashboard-month"
              aria-label="Sélectionner la période"
              value={selectedMonth}
              onChange={(e) => onChangeMonth(e.target.value)}
              className="h-10 rounded-lg border border-white/25 bg-white/15 px-3 text-sm font-medium text-white backdrop-blur-sm focus:border-sky-400 focus:outline-none"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk} className="bg-[#06183B] text-white">
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-teal-500"
            >
              <Calculator className="h-4 w-4 shrink-0" />
              Simuler mes gains
            </button>
          </div>
        </div>
      </section>

      {/* Actionable Alerts & Recurring Strip */}
      {(urgentReminderCount > 0 || pendingRecurringCount > 0) && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-[#0A1E44]/90 px-4 py-3 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sky-100">
            {urgentReminderCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="inline-flex items-center gap-2 font-medium text-amber-300 hover:text-amber-200"
              >
                <Bell className="h-4 w-4 shrink-0" />
                <span>
                  {urgentReminderCount} échéance{urgentReminderCount > 1 ? 's' : ''} d&apos;entretien à prévoir
                </span>
              </button>
            )}
            {pendingRecurringCount > 0 && (
              <span className="inline-flex items-center gap-2 text-cyan-200">
                <Repeat className="h-4 w-4 shrink-0 text-cyan-300" />
                <span>
                  {pendingRecurringCount} frais récurrent{pendingRecurringCount > 1 ? 's' : ''} en attente ce mois
                </span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pendingRecurringCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const count = onGenerateRecurringMonth();
                  if (count > 0) {
                    showToast(`${count} dépense(s) récurrente(s) ajoutée(s) ce mois.`);
                  }
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-medium whitespace-nowrap text-white hover:bg-teal-500"
              >
                <Repeat className="h-3.5 w-3.5" />
                Générer ({pendingRecurringCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-xs font-medium whitespace-nowrap text-sky-100 hover:bg-sky-900/50"
            >
              Voir rappels
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 1-Tap Quick Add Favorites */}
      {scopedFavorites.length > 0 && (
        <section className="rounded-xl border border-sky-700/45 bg-[#091A3C]/85 px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-sky-200/80">
              Ajout rapide (1 clic)
            </span>
            {quickToast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300">
                <Check className="h-3.5 w-3.5" />
                {quickToast}
              </span>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {scopedFavorites.slice(0, 6).map((fav) => (
              <button
                key={fav.id}
                type="button"
                onClick={() => {
                  onQuickAddFavorite(fav);
                  showToast(`${fav.label} (${formatEUR(fav.amount)}) ajouté aujourd'hui.`);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-sky-700/55 bg-[#07183B] px-3 py-2 text-xs font-medium text-white transition-colors hover:border-cyan-400/70 hover:bg-[#0B224D]"
              >
                <CategoryIcon category={fav.category} size="xs" />
                <span>{fav.label}</span>
                <span className="font-mono text-cyan-300 tabular-nums">{formatEUR(fav.amount)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4-KPI Primary Strip — single elevation, hairline borders, clear Réel vs Estimation */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Dépenses mensuelles */}
        <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 transition-colors hover:border-sky-300 dark:border-sky-800/45 dark:bg-[#091A3C]/90 dark:hover:border-sky-700">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-medium text-sky-200/70 dark:text-slate-400">
              Coût du mois · Réel enregistré
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-950/70 text-cyan-300 dark:bg-sky-950/70 dark:text-sky-300">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums dark:text-white">
            {formatEUR(currentSummary.actualTotal)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sky-200/70 dark:text-slate-400">
            {Number.isFinite(diffPct) ? (
              <span
                className={
                  diffEuro <= 0
                    ? 'font-medium text-teal-300 dark:text-teal-400'
                    : 'font-medium text-amber-300 dark:text-amber-400'
                }
              >
                {formatPercent(diffPct)} vs mois préc.
              </span>
            ) : (
              <span>Pas de mois précédent</span>
            )}
            {currentSummary.estimatedTotal > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>+{formatEUR(currentSummary.estimatedTotal, 0)} estimé</span>
              </>
            )}
          </div>
        </div>

        {/* KPI 2: Coût moyen au km */}
        <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 transition-colors hover:border-sky-300 dark:border-sky-800/45 dark:bg-[#091A3C]/90 dark:hover:border-sky-700">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-medium text-sky-200/70 dark:text-slate-400">
              Coût moyen au kilomètre
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-950/70 text-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Gauge className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums dark:text-white">
            {currentSummary.costPerKm !== null ? `${formatNumber(currentSummary.costPerKm, 3)} €/km` : '—'}
          </div>
          <div className="mt-2 text-xs text-sky-200/70 dark:text-slate-400">
            {currentSummary.distanceSource === 'odometer'
              ? `Réel · sur ${currentSummary.distanceKm?.toLocaleString('fr-FR')} km relevés`
              : currentSummary.distanceSource === 'estimated'
                ? `Estimation · base ${currentSummary.distanceKm?.toLocaleString('fr-FR')} km/mois`
                : 'Renseignez 2 kilométrages'}
          </div>
        </div>

        {/* KPI 3: Consommation moyenne */}
        <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 transition-colors hover:border-sky-300 dark:border-sky-800/45 dark:bg-[#091A3C]/90 dark:hover:border-sky-700">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-medium text-sky-200/70 dark:text-slate-400">
              Consommation moyenne · Réel
            </div>
            <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${activeVehicle?.powertrain === 'electric' ? 'bg-teal-950/70 text-teal-300 dark:bg-teal-950/70 dark:text-teal-300' : 'bg-amber-950/70 text-amber-300 dark:bg-amber-950/70 dark:text-amber-300'}`}>
              {activeVehicle?.powertrain === 'electric' ? <Zap className="h-4 w-4" /> : <Fuel className="h-4 w-4" />}
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums dark:text-white">
            {activeVehicle && consumption.average !== null
              ? `${formatNumber(consumption.average, 1)} ${consumption.unit}`
              : '—'}
          </div>
          <div className="mt-2 text-xs text-sky-200/70 dark:text-slate-400">
            {activeVehicle
              ? consumption.average !== null
                ? `Objectif ${formatNumber(activeVehicle.targetConsumption, 1)} ${consumption.unit} · ${consumption.sampleSize} relevés`
                : 'Ajoutez 2 pleins/recharges avec km'
              : 'Sélectionnez un véhicule précis'}
          </div>
        </div>

        {/* KPI 4: Annuel estimé & Économies potentielles */}
        <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 transition-colors hover:border-teal-300 dark:border-sky-800/45 dark:bg-[#091A3C]/90 dark:hover:border-teal-700">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-medium text-sky-200/70 dark:text-slate-400">
              Coût annuel · Estimation calculée
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-950/70 text-teal-300 dark:bg-teal-950/70 dark:text-teal-300">
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums dark:text-white">
            {formatEUR(projection.annualEstimate, 0)}
          </div>
          <div className="mt-2 text-xs">
            {savingsTotals.annual > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="inline-flex items-center gap-1 font-medium text-teal-300 hover:underline dark:text-teal-400"
              >
                <TrendingDown className="h-3.5 w-3.5" />
                Économies : {formatEUR(savingsTotals.annual, 0)} / an
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="text-cyan-300 hover:underline dark:text-sky-400"
              >
                Lancer un simulateur d&apos;économies
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Analytics Split: Evolution Chart + Category Breakdown */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Monthly Evolution */}
        <section className="flex flex-col rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 dark:border-sky-800/45 dark:bg-[#091A3C]/90 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white dark:text-white">
                Évolution mensuelle des dépenses
              </h2>
              <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
                Dépenses réelles enregistrées vs provisions estimées
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-sky-200/70 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-600" />
                Réel
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" />
                Estimation
              </span>
            </div>
          </div>

          <div className="h-64 w-full min-w-0 flex-1">
            {monthlySeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                      name === 'actual' ? 'Réel enregistré' : 'Estimation',
                    ]}
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#07183B' : '#FFFFFF',
                      borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="actual" stackId="a" fill="#0284C7" radius={[0, 0, 0, 0]} maxBarSize={44} />
                  <Bar
                    dataKey="estimated"
                    stackId="a"
                    fill={theme === 'dark' ? '#475569' : '#CBD5E1'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Aucune donnée sur la période.
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-sky-800/40 pt-3 text-xs text-sky-200/70 dark:border-sky-800/45 dark:text-slate-400">
            Formule de projection annuelle ({PROJECTION_METHOD_LABELS[settings.projectionMethod].label}) :{' '}
            <span className="font-mono text-sky-100 dark:text-slate-300">{projection.formulaDescription}</span>
          </div>
        </section>

        {/* Breakdown by Category + Monthly Budget Progress */}
        <section className="flex flex-col rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 dark:border-sky-800/45 dark:bg-[#091A3C]/90 lg:col-span-5">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white dark:text-white">
                Répartition par catégorie
              </h2>
              <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
                {formatMonthLabel(selectedMonth)} · {settings.includeEstimatedInTotals ? 'Réel + estimé' : 'Réel uniquement'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stats')}
              className="text-xs font-medium text-cyan-300 hover:underline dark:text-sky-400"
            >
              Détails
            </button>
          </div>

          {nonZeroCategories.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-sky-200/70 dark:text-slate-400">Aucune dépense sur ce mois.</p>
              <button
                type="button"
                onClick={() => onNavigate('add')}
                className="mt-3 text-xs font-medium text-cyan-300 hover:underline dark:text-sky-400"
              >
                Ajouter une première dépense
              </button>
            </div>
          ) : (
            <div className="flex-1 space-y-3.5">
              {nonZeroCategories.map((row) => (
                <div key={row.category}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-sky-100 dark:text-slate-200">
                      <CategoryIcon category={row.category} size="xs" />
                      {CATEGORY_META[row.category].label}
                    </span>
                    <span className="font-mono text-white tabular-nums dark:text-slate-100">
                      {formatEUR(row.total)}
                      <span className="ml-2 text-slate-400 dark:text-slate-500">
                        {formatNumber(row.sharePercent, 0)} %
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B224D]/80 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(row.sharePercent, 2))}%`,
                        backgroundColor: theme === 'dark' ? CATEGORY_META[row.category].darkColor : row.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Budget line */}
          {budgetTarget > 0 && (
            <div className="mt-5 border-t border-sky-800/40 pt-4 dark:border-sky-800/45">
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-200/70 dark:text-slate-400">Budget mensuel cible</span>
                <span className="font-mono font-medium text-white tabular-nums dark:text-slate-100">
                  {formatEUR(currentSummary.combinedTotal, 0)} / {formatEUR(budgetTarget, 0)} ({formatNumber(budgetRatio, 0)} %)
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B224D]/80 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${
                    budgetRatio > 100
                      ? 'bg-red-600'
                      : budgetRatio > 85
                        ? 'bg-amber-500'
                        : 'bg-teal-600'
                  }`}
                  style={{ width: `${Math.min(100, budgetRatio)}%` }}
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Split: Recent Expenses Table + Savings Opportunities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Expenses */}
        <section className="overflow-hidden rounded-xl border border-sky-700/50 bg-[#091A3C]/90 dark:border-sky-800/50 dark:bg-[#091A3C]/90 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-sky-800/50 px-5 py-4 dark:border-sky-800/45">
            <h2 className="font-display text-base font-semibold text-white dark:text-white">
              Dernières dépenses enregistrées
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:underline dark:text-sky-400"
            >
              Tout voir
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentExpenses.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-sky-200/70 dark:text-slate-400">
              Aucune dépense enregistrée pour le moment.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-sky-800/40 text-xs font-medium text-sky-200/70 dark:border-sky-800/45 dark:text-slate-400">
                    <th className="px-5 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Catégorie &amp; libellé</th>
                    {activeVehicleId === 'all' && <th className="px-3 py-2.5">Véhicule</th>}
                    <th className="px-3 py-2.5">Statut</th>
                    <th className="px-5 py-2.5 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {recentExpenses.map((e) => (
                    <tr
                      key={e.id}
                      onClick={() => onEditExpense(e)}
                      className="cursor-pointer transition-colors hover:bg-[#061431]/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3 font-mono text-xs text-sky-200/70 tabular-nums dark:text-slate-400">
                        {formatDateFR(e.date)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <CategoryIcon category={e.category} size="sm" />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-white dark:text-slate-100">{e.label}</div>
                            <div className="text-xs text-sky-200/70 dark:text-slate-400">
                              {CATEGORY_META[e.category].label}
                              {e.odometer ? ` · ${e.odometer.toLocaleString('fr-FR')} km` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      {activeVehicleId === 'all' && (
                        <td className="px-3 py-3 text-xs text-sky-200/85 dark:text-slate-300">
                          {vehicleNameById[e.vehicleId] ?? '—'}
                        </td>
                      )}
                      <td className="px-3 py-3 text-xs text-sky-200/70 dark:text-slate-400">
                        {e.kind === 'actual' ? 'Réel' : 'Estimation'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-medium text-white tabular-nums dark:text-slate-100">
                        {formatEUR(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Savings Opportunities & Quick Comparison */}
        <section className="flex flex-col justify-between rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 dark:border-sky-800/45 dark:bg-[#091A3C]/90 lg:col-span-4">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white dark:text-white">
                Pistes d&apos;économies actives
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="text-xs font-medium text-cyan-300 hover:underline dark:text-sky-400"
              >
                Simuler
              </button>
            </div>
            <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
              Objectifs enregistrés depuis vos simulations (estimations).
            </p>

            {savingsGoals.filter((g) => g.active).length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-sky-800/50 p-4 text-xs text-sky-200/70 dark:border-slate-700 dark:text-slate-400">
                Aucun objectif enregistré. Comparez deux stations, un passage à l&apos;électrique ou vos assurances dans le simulateur.
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {savingsGoals
                  .filter((g) => g.active)
                  .slice(0, 3)
                  .map((g) => (
                    <li key={g.id} className="py-3 first:pt-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-medium text-white dark:text-slate-100">
                          {g.title}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-semibold text-teal-300 tabular-nums dark:text-teal-400">
                          -{formatEUR(g.monthlySaving, 0)}/mois
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">{g.assumptions}</p>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          {vehicles.length > 1 && (
            <div className="mt-5 border-t border-sky-800/40 pt-4 dark:border-sky-800/45">
              <div className="mb-2 text-xs font-medium text-sky-200/70 dark:text-slate-400">
                Aperçu multi-véhicules (moyenne mensuelle)
              </div>
              <div className="space-y-2">
                {comparison.map((c) => (
                  <div key={c.vehicle.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-sky-100 dark:text-slate-300">{c.vehicle.name}</span>
                    <span className="ml-2 shrink-0 font-mono text-white tabular-nums dark:text-slate-100">
                      {formatEUR(c.monthlyAvg, 0)}/mois
                      {c.costPerKm !== null ? ` · ${formatNumber(c.costPerKm, 2)} €/km` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
