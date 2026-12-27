import { useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  Check,
  FileCheck2,
  Fuel,
  Gauge,
  Home,
  PiggyBank,
  Trash2,
} from 'lucide-react';
import type { SavingsGoal, SimulatorKind, Vehicle } from '../types/vtc';
import { formatEUR, formatNumber } from '../utils/calculations';
import { APP_IMAGES } from './CategoryIcon';

interface SimulatorViewProps {
  activeVehicle?: Vehicle;
  savingsGoals: SavingsGoal[];
  onSaveGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'active'>) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
}

const SIM_TABS: Array<{
  id: SimulatorKind;
  label: string;
  subtitle: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'stations',
    label: 'Deux stations',
    subtitle: 'Comparez le prix au litre en incluant le coût réel du détour.',
    image: APP_IMAGES.simFuel,
    icon: Fuel,
  },
  {
    id: 'thermal_vs_ev',
    label: 'Thermique vs Électrique',
    subtitle: 'Estimez l’écart mensuel énergie, entretien et assurance.',
    image: APP_IMAGES.simEv,
    icon: ArrowLeftRight,
  },
  {
    id: 'home_charging',
    label: 'Recharge domicile',
    subtitle: 'Calculez le retour sur investissement d’une borne à domicile.',
    image: APP_IMAGES.simEv,
    icon: Home,
  },
  {
    id: 'eco_driving',
    label: 'Baisse de conso',
    subtitle: 'Mesurez l’économie annuelle liée à l’éco-conduite et aux pneus.',
    image: APP_IMAGES.simFuel,
    icon: Gauge,
  },
  {
    id: 'contracts',
    label: 'Deux contrats',
    subtitle: 'Comparez assurances, forfaits lavage, télépéage ou téléphone.',
    image: APP_IMAGES.heroBanner,
    icon: FileCheck2,
  },
];

export function SimulatorView({
  activeVehicle,
  savingsGoals,
  onSaveGoal,
  onToggleGoal,
  onDeleteGoal,
}: SimulatorViewProps) {
  const [tab, setTab] = useState<SimulatorKind>('stations');
  const [savedNotice, setSavedNotice] = useState('');

  const defaultMonthlyKm = activeVehicle?.estimatedMonthlyKm ?? 4200;
  const defaultHomeRate = activeVehicle?.homeElectricityRate ?? 0.18;

  // 1. Stations comparator state
  const [stPriceA, setStPriceA] = useState(1.89);
  const [stPriceB, setStPriceB] = useState(1.76);
  const [stVolume, setStVolume] = useState(52);
  const [stDetourKm, setStDetourKm] = useState(6);
  const [stCons, setStCons] = useState(
    activeVehicle && activeVehicle.powertrain !== 'electric' ? activeVehicle.targetConsumption : 5.6
  );
  const [stFillPerMonth, setStFillPerMonth] = useState(5);

  // 2. Thermal vs EV state
  const [tvKmMonth, setTvKmMonth] = useState(defaultMonthlyKm);
  const [tvFuelCons, setTvFuelCons] = useState(6.0);
  const [tvFuelPrice, setTvFuelPrice] = useState(1.82);
  const [tvFuelMaintMonth, setTvFuelMaintMonth] = useState(140);
  const [tvFuelInsMonth, setTvFuelInsMonth] = useState(165);
  const [tvEvCons, setTvEvCons] = useState(17.0);
  const [tvEvPrice, setTvEvPrice] = useState(0.24);
  const [tvEvMaintMonth, setTvEvMaintMonth] = useState(65);
  const [tvEvInsMonth, setTvEvInsMonth] = useState(150);
  const [tvExtraPurchase, setTvExtraPurchase] = useState(8000);

  // 3. Home charging state
  const [hcKmMonth, setHcKmMonth] = useState(defaultMonthlyKm);
  const [hcCons, setHcCons] = useState(17.0);
  const [hcHomeShare, setHcHomeShare] = useState(75);
  const [hcHomeRate, setHcHomeRate] = useState(defaultHomeRate);
  const [hcPublicRate, setHcPublicRate] = useState(0.42);
  const [hcWallboxCost, setHcWallboxCost] = useState(1450);

  // 4. Eco driving / lower consumption state
  const [ecKmMonth, setEcKmMonth] = useState(defaultMonthlyKm);
  const [ecUnit, setEcUnit] = useState<'L' | 'kWh'>(activeVehicle?.powertrain === 'electric' ? 'kWh' : 'L');
  const [ecCurrentCons, setEcCurrentCons] = useState(activeVehicle?.powertrain === 'electric' ? 18.5 : 6.2);
  const [ecTargetCons, setEcTargetCons] = useState(activeVehicle?.powertrain === 'electric' ? 16.0 : 5.5);
  const [ecUnitPrice, setEcUnitPrice] = useState(activeVehicle?.powertrain === 'electric' ? defaultHomeRate : 1.8);

  // 5. Two recurring contracts state
  const [ctLabel, setCtLabel] = useState('Assurance VTC');
  const [ctMonthlyA, setCtMonthlyA] = useState(168);
  const [ctSetupA, setCtSetupA] = useState(0);
  const [ctMonthlyB, setCtMonthlyB] = useState(142);
  const [ctSetupB, setCtSetupB] = useState(45);
  const [ctDurationMonths, setCtDurationMonths] = useState(24);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 3000);
  };

  // --- Calculations ---
  // 1. Stations
  const stGrossSaving = (stPriceA - stPriceB) * stVolume;
  const stDetourLiters = (stDetourKm * stCons) / 100;
  const stDetourCost = stDetourLiters * stPriceB;
  const stNetPerFill = stGrossSaving - stDetourCost;
  const stNetMonth = stNetPerFill * stFillPerMonth;
  const stNetYear = stNetMonth * 12;

  // 2. Thermal vs EV
  const tvFuelEnergyMonth = ((tvKmMonth * tvFuelCons) / 100) * tvFuelPrice;
  const tvFuelTotalMonth = tvFuelEnergyMonth + tvFuelMaintMonth + tvFuelInsMonth;
  const tvEvEnergyMonth = ((tvKmMonth * tvEvCons) / 100) * tvEvPrice;
  const tvEvTotalMonth = tvEvEnergyMonth + tvEvMaintMonth + tvEvInsMonth;
  const tvDiffMonth = tvFuelTotalMonth - tvEvTotalMonth;
  const tvDiffYear = tvDiffMonth * 12;
  const tvBreakEvenMonths = tvDiffMonth > 0 && tvExtraPurchase > 0 ? tvExtraPurchase / tvDiffMonth : null;

  // 3. Home Charging
  const hcKwhMonth = (hcKmMonth * hcCons) / 100;
  const hcAllPublicMonth = hcKwhMonth * hcPublicRate;
  const hcMixedMonth =
    hcKwhMonth * (hcHomeShare / 100) * hcHomeRate +
    hcKwhMonth * (1 - hcHomeShare / 100) * hcPublicRate;
  const hcSaveMonth = hcAllPublicMonth - hcMixedMonth;
  const hcSaveYear = hcSaveMonth * 12;
  const hcRoiMonths = hcSaveMonth > 0 && hcWallboxCost > 0 ? hcWallboxCost / hcSaveMonth : null;

  // 4. Eco Driving
  const ecDelta = Math.max(0, ecCurrentCons - ecTargetCons);
  const ecSavedUnitsMonth = (ecKmMonth * ecDelta) / 100;
  const ecSaveMonth = ecSavedUnitsMonth * ecUnitPrice;
  const ecSaveYear = ecSaveMonth * 12;

  // 5. Two Contracts
  const ctTotalA = ctMonthlyA * ctDurationMonths + ctSetupA;
  const ctTotalB = ctMonthlyB * ctDurationMonths + ctSetupB;
  const ctSaveDuration = ctTotalA - ctTotalB;
  const ctSaveMonth = ctDurationMonths > 0 ? ctSaveDuration / ctDurationMonths : 0;
  const ctSaveYear = ctSaveMonth * 12;

  const renderSaveButton = (monthly: number, annual: number, title: string, summary: string, assumptions: string) => (
    <button
      type="button"
      disabled={monthly <= 0}
      onClick={() => {
        onSaveGoal({
          simulator: tab,
          title,
          summary,
          monthlySaving: Math.round(monthly * 100) / 100,
          annualSaving: Math.round(annual * 100) / 100,
          assumptions,
        });
        flashSaved('Objectif enregistré dans votre tableau de bord.');
      }}
      className="inline-flex h-10 items-center justify-center rounded-lg bg-sky-700 px-5 text-sm font-medium text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-sky-600 dark:hover:bg-sky-500 dark:disabled:bg-slate-700"
    >
      Enregistrer comme objectif d&apos;économie
    </button>
  );

  const activeSimMeta = SIM_TABS.find((t) => t.id === tab) ?? SIM_TABS[0];

  return (
    <div className="space-y-6">
      {/* Contextual Simulator Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0B111B] dark:border-sky-800/45">
        <img
          src={activeSimMeta.image}
          alt={activeSimMeta.label}
          referrerPolicy="no-referrer"
          className="h-32 w-full object-cover object-center opacity-70 sm:h-36"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B111B]/95 via-[#0B111B]/75 to-[#0B111B]/25" />
        <div className="absolute inset-0 flex items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
              <PiggyBank className="h-4 w-4" />
              Simulateur d&apos;économies VTC-ÉCONOMIES
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              {activeSimMeta.label}
            </h2>
            <p className="mt-0.5 text-xs text-slate-200 sm:text-sm">{activeSimMeta.subtitle}</p>
          </div>
        </div>
      </section>

      {/* Tabs with icons */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-1.5 dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        {SIM_TABS.map((item) => {
          const active = tab === item.id;
          const TabIcon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm ${
                active
                  ? 'bg-sky-700 text-white dark:bg-sky-600'
                  : 'text-sky-200/85 hover:bg-[#0B224D]/80 hover:text-white dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <TabIcon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {savedNotice && (
        <div className="inline-flex items-center gap-2 text-sm font-medium text-teal-300 dark:text-teal-400">
          <Check className="h-4 w-4" />
          {savedNotice}
        </div>
      )}

      {/* Simulator Workspace */}
      <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-6 dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        {tab === 'stations' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-semibold text-white dark:text-white">
                  Comparer deux stations-service
                </h2>
                <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
                  Calcule l&apos;économie nette réelle en déduisant le carburant consommé par le détour aller-retour.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Prix station A habituelle (€/L)" value={stPriceA} step={0.01} onChange={setStPriceA} />
                <NumberField label="Prix station B moins chère (€/L)" value={stPriceB} step={0.01} onChange={setStPriceB} />
                <NumberField label="Volume du plein (Litres)" value={stVolume} step={1} onChange={setStVolume} />
                <NumberField label="Détour aller-retour (km)" value={stDetourKm} step={1} onChange={setStDetourKm} />
                <NumberField label="Consommation véhicule (L/100 km)" value={stCons} step={0.1} onChange={setStCons} />
                <NumberField label="Nombre de pleins / mois" value={stFillPerMonth} step={1} onChange={setStFillPerMonth} />
              </div>
            </div>
            <ResultPanel
              badge={stNetPerFill > 0 ? 'Détour rentable' : 'Détour non rentable'}
              positive={stNetPerFill > 0}
              primaryLabel="Économie nette par plein"
              primaryValue={formatEUR(stNetPerFill)}
              monthlyValue={stNetMonth}
              annualValue={stNetYear}
              formula={`(${formatNumber(stPriceA - stPriceB, 3)} € × ${stVolume} L) − (${formatNumber(stDetourLiters, 2)} L × ${formatNumber(stPriceB, 2)} €)`}
              details={[
                ['Gain brut sur le plein', formatEUR(stGrossSaving)],
                ['Coût carburant du détour', `−${formatEUR(stDetourCost)}`],
              ]}
              action={renderSaveButton(
                stNetMonth,
                stNetYear,
                `Optimiser les stations (${formatNumber(stPriceA - stPriceB, 2)} €/L d'écart)`,
                `Économie nette après déduction du détour de ${stDetourKm} km A/R.`,
                `${stVolume} L × ${stFillPerMonth} pleins/mois · Détour ${stDetourKm} km`
              )}
            />
          </div>
        )}

        {tab === 'thermal_vs_ev' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-semibold text-white dark:text-white">
                  Thermique vs Électrique
                </h2>
                <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
                  Estimation indicative comparant énergie, entretien courant et assurance sur votre kilométrage mensuel.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Kilométrage mensuel (km)" value={tvKmMonth} step={100} onChange={setTvKmMonth} />
                <NumberField label="Surcoût achat / location EV (€)" value={tvExtraPurchase} step={500} onChange={setTvExtraPurchase} />
              </div>
              <div className="grid grid-cols-1 gap-4 border-t border-sky-800/40 pt-4 dark:border-sky-800/45 sm:grid-cols-2">
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-sky-100 dark:text-slate-300">Véhicule thermique / hybride</div>
                  <NumberField label="Conso (L/100 km)" value={tvFuelCons} step={0.1} onChange={setTvFuelCons} />
                  <NumberField label="Prix carburant (€/L)" value={tvFuelPrice} step={0.01} onChange={setTvFuelPrice} />
                  <NumberField label="Entretien estimé (€/mois)" value={tvFuelMaintMonth} step={10} onChange={setTvFuelMaintMonth} />
                  <NumberField label="Assurance (€/mois)" value={tvFuelInsMonth} step={5} onChange={setTvFuelInsMonth} />
                </div>
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-teal-300 dark:text-teal-400">Véhicule 100 % électrique</div>
                  <NumberField label="Conso (kWh/100 km)" value={tvEvCons} step={0.5} onChange={setTvEvCons} />
                  <NumberField label="Prix moyen électricité (€/kWh)" value={tvEvPrice} step={0.01} onChange={setTvEvPrice} />
                  <NumberField label="Entretien estimé (€/mois)" value={tvEvMaintMonth} step={10} onChange={setTvEvMaintMonth} />
                  <NumberField label="Assurance (€/mois)" value={tvEvInsMonth} step={5} onChange={setTvEvInsMonth} />
                </div>
              </div>
            </div>
            <ResultPanel
              badge={tvDiffMonth > 0 ? 'Avantage électrique' : 'Avantage thermique'}
              positive={tvDiffMonth > 0}
              primaryLabel="Écart mensuel d'exploitation"
              primaryValue={formatEUR(Math.abs(tvDiffMonth))}
              monthlyValue={tvDiffMonth}
              annualValue={tvDiffYear}
              formula={`${formatEUR(tvFuelTotalMonth, 0)} (thermique) − ${formatEUR(tvEvTotalMonth, 0)} (électrique)`}
              details={[
                ['Coût thermique / mois', formatEUR(tvFuelTotalMonth, 0)],
                ['Coût électrique / mois', formatEUR(tvEvTotalMonth, 0)],
                [
                  'Seuil de rentabilité du surcoût',
                  tvBreakEvenMonths !== null
                    ? `${formatNumber(tvBreakEvenMonths, 1)} mois (${formatNumber(tvBreakEvenMonths / 12, 1)} ans)`
                    : '—',
                ],
              ]}
              action={renderSaveButton(
                tvDiffMonth,
                tvDiffYear,
                'Passage à l’électrique sur le poste énergie/entretien',
                `Écart estimé basé sur ${tvKmMonth.toLocaleString('fr-FR')} km/mois.`,
                `Thermique ${formatNumber(tvFuelCons, 1)} L/100 vs EV ${formatNumber(tvEvCons, 1)} kWh/100`
              )}
            />
          </div>
        )}

        {tab === 'home_charging' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-semibold text-white dark:text-white">
                  Intérêt d&apos;une recharge à domicile
                </h2>
                <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
                  Comparez un usage mixte (domicile + public) à une recharge 100 % sur borne publique.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Kilométrage mensuel (km)" value={hcKmMonth} step={100} onChange={setHcKmMonth} />
                <NumberField label="Consommation (kWh/100 km)" value={hcCons} step={0.5} onChange={setHcCons} />
                <NumberField label="Tarif domicile (€/kWh)" value={hcHomeRate} step={0.01} onChange={setHcHomeRate} />
                <NumberField label="Tarif borne publique (€/kWh)" value={hcPublicRate} step={0.01} onChange={setHcPublicRate} />
                <div className="sm:col-span-2">
                  <label htmlFor="hc-share" className="mb-1.5 flex items-center justify-between text-xs font-medium text-sky-200/85 dark:text-slate-300">
                    <span>Part rechargée à domicile</span>
                    <span className="font-mono text-white dark:text-white">{hcHomeShare} %</span>
                  </label>
                  <input
                    id="hc-share"
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={hcHomeShare}
                    onChange={(e) => setHcHomeShare(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <NumberField label="Coût installation borne / wallbox (€)" value={hcWallboxCost} step={50} onChange={setHcWallboxCost} />
              </div>
            </div>
            <ResultPanel
              badge={hcSaveMonth > 0 ? 'Économie estimée' : 'Aucun gain'}
              positive={hcSaveMonth > 0}
              primaryLabel="Économie mensuelle recharge"
              primaryValue={formatEUR(hcSaveMonth)}
              monthlyValue={hcSaveMonth}
              annualValue={hcSaveYear}
              formula={`${formatNumber(hcKwhMonth, 0)} kWh/mois · 100 % public − (${hcHomeShare} % domicile + ${100 - hcHomeShare} % public)`}
              details={[
                ['100 % borne publique / mois', formatEUR(hcAllPublicMonth)],
                ['Mix avec domicile / mois', formatEUR(hcMixedMonth)],
                ['Amortissement borne', hcRoiMonths !== null ? `${formatNumber(hcRoiMonths, 1)} mois` : '—'],
              ]}
              action={renderSaveButton(
                hcSaveMonth,
                hcSaveYear,
                `Basculer ${hcHomeShare} % de la recharge à domicile`,
                `Estimation sur ${formatNumber(hcKwhMonth, 0)} kWh/mois.`,
                `Domicile ${formatNumber(hcHomeRate, 2)} €/kWh vs Public ${formatNumber(hcPublicRate, 2)} €/kWh`
              )}
            />
          </div>
        )}

        {tab === 'eco_driving' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-semibold text-white dark:text-white">
                  Économie liée à une baisse de consommation
                </h2>
                <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
                  Éco-conduite, pression des pneus, entretien régulier : mesurez l&apos;impact réel sur votre année.
                </p>
              </div>
              <div className="flex rounded-lg bg-[#0B224D]/80 p-1 w-fit dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setEcUnit('L')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    ecUnit === 'L' ? 'bg-sky-700 text-white shadow-sm' : 'text-sky-200/80 hover:text-white'
                  }`}
                >
                  Carburant (L/100 km)
                </button>
                <button
                  type="button"
                  onClick={() => setEcUnit('kWh')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    ecUnit === 'kWh' ? 'bg-sky-700 text-white shadow-sm' : 'text-sky-200/80 hover:text-white'
                  }`}
                >
                  Électrique (kWh/100 km)
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Kilométrage mensuel (km)" value={ecKmMonth} step={100} onChange={setEcKmMonth} />
                <NumberField label={`Prix unitaire (€/${ecUnit})`} value={ecUnitPrice} step={0.01} onChange={setEcUnitPrice} />
                <NumberField label={`Conso actuelle (${ecUnit}/100 km)`} value={ecCurrentCons} step={0.1} onChange={setEcCurrentCons} />
                <NumberField label={`Conso cible (${ecUnit}/100 km)`} value={ecTargetCons} step={0.1} onChange={setEcTargetCons} />
              </div>
            </div>
            <ResultPanel
              badge={ecSaveMonth > 0 ? 'Gain mesurable' : 'Ajustez la cible'}
              positive={ecSaveMonth > 0}
              primaryLabel="Économie mensuelle estimée"
              primaryValue={formatEUR(ecSaveMonth)}
              monthlyValue={ecSaveMonth}
              annualValue={ecSaveYear}
              formula={`(${ecKmMonth.toLocaleString('fr-FR')} km × ${formatNumber(ecDelta, 1)} ${ecUnit}/100) × ${formatNumber(ecUnitPrice, 2)} €`}
              details={[
                [`Volume évité / mois`, `${formatNumber(ecSavedUnitsMonth, 1)} ${ecUnit}`],
                [`Volume évité / an`, `${formatNumber(ecSavedUnitsMonth * 12, 0)} ${ecUnit}`],
              ]}
              action={renderSaveButton(
                ecSaveMonth,
                ecSaveYear,
                `Réduire la conso de ${formatNumber(ecDelta, 1)} ${ecUnit}/100 km`,
                `Passage de ${formatNumber(ecCurrentCons, 1)} à ${formatNumber(ecTargetCons, 1)} ${ecUnit}/100 km.`,
                `${ecKmMonth.toLocaleString('fr-FR')} km/mois · ${formatNumber(ecUnitPrice, 2)} €/${ecUnit}`
              )}
            />
          </div>
        )}

        {tab === 'contracts' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-semibold text-white dark:text-white">
                  Comparer deux contrats ou dépenses récurrentes
                </h2>
                <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
                  Assurance VTC, forfait lavage, télépéage, location de véhicule ou téléphone professionnel.
                </p>
              </div>
              <div>
                <label htmlFor="ct-label" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                  Objet comparé
                </label>
                <input
                  id="ct-label"
                  type="text"
                  value={ctLabel}
                  onChange={(e) => setCtLabel(e.target.value)}
                  className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Contrat A actuel (€/mois)" value={ctMonthlyA} step={1} onChange={setCtMonthlyA} />
                <NumberField label="Frais initiaux / résiliation A (€)" value={ctSetupA} step={10} onChange={setCtSetupA} />
                <NumberField label="Contrat B proposé (€/mois)" value={ctMonthlyB} step={1} onChange={setCtMonthlyB} />
                <NumberField label="Frais initiaux / dossier B (€)" value={ctSetupB} step={10} onChange={setCtSetupB} />
                <NumberField label="Durée de comparaison (mois)" value={ctDurationMonths} step={6} onChange={setCtDurationMonths} />
              </div>
            </div>
            <ResultPanel
              badge={ctSaveDuration > 0 ? 'Contrat B avantageux' : 'Contrat A avantageux'}
              positive={ctSaveDuration > 0}
              primaryLabel={`Économie nette sur ${ctDurationMonths} mois`}
              primaryValue={formatEUR(ctSaveDuration)}
              monthlyValue={ctSaveMonth}
              annualValue={ctSaveYear}
              formula={`(${formatEUR(ctTotalA, 0)} contrat A) − (${formatEUR(ctTotalB, 0)} contrat B)`}
              details={[
                [`Total contrat A (${ctDurationMonths} mois)`, formatEUR(ctTotalA)],
                [`Total contrat B (${ctDurationMonths} mois)`, formatEUR(ctTotalB)],
              ]}
              action={renderSaveButton(
                ctSaveMonth,
                ctSaveYear,
                `Optimiser ${ctLabel || 'le contrat récurrent'}`,
                `Passage de ${formatEUR(ctMonthlyA, 0)} à ${formatEUR(ctMonthlyB, 0)}/mois sur ${ctDurationMonths} mois.`,
                `Frais initiaux inclus · A: ${formatEUR(ctSetupA, 0)} / B: ${formatEUR(ctSetupB, 0)}`
              )}
            />
          </div>
        )}
      </div>

      {/* Saved Savings Goals */}
      <section className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 dark:border-sky-800/50 dark:bg-[#091A3C]/90">
        <div className="border-b border-sky-800/50 px-5 py-4 dark:border-sky-800/45">
          <h3 className="font-display text-base font-semibold text-white dark:text-white">
            Objectifs d&apos;économies enregistrés
          </h3>
          <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
            Ces montants sont des estimations issues de vos simulations et s&apos;affichent sur votre tableau de bord et vos rapports mensuels.
          </p>
        </div>

        {savingsGoals.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-sky-200/70 dark:text-slate-400">
            Aucun objectif sauvegardé pour l&apos;instant. Lancez une simulation ci-dessus pour en ajouter.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {savingsGoals.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={g.active}
                      onChange={() => onToggleGoal(g.id)}
                      aria-label={`Activer ${g.title}`}
                      className="h-4 w-4 rounded border-slate-300 text-sky-600"
                    />
                    <span
                      className={`text-sm font-medium ${
                        g.active
                          ? 'text-white dark:text-white'
                          : 'text-slate-400 line-through dark:text-slate-500'
                      }`}
                    >
                      {g.title}
                    </span>
                  </div>
                  <p className="mt-1 pl-6 text-xs text-sky-200/70 dark:text-slate-400">
                    {g.summary} · {g.assumptions}
                  </p>
                </div>

                <div className="flex items-center gap-4 pl-6">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-semibold text-teal-300 dark:text-teal-400">
                      -{formatEUR(g.monthlySaving, 0)}/mois
                    </div>
                    <div className="text-xs text-sky-200/70 dark:text-slate-400">
                      -{formatEUR(g.annualSaving, 0)}/an
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Supprimer ${g.title}`}
                    onClick={() => onDeleteGoal(g.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function NumberField({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">{label}</label>
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number.parseFloat(e.target.value) || 0)}
        className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
      />
    </div>
  );
}

function ResultPanel({
  badge,
  positive,
  primaryLabel,
  primaryValue,
  monthlyValue,
  annualValue,
  formula,
  details,
  action,
}: {
  badge: string;
  positive: boolean;
  primaryLabel: string;
  primaryValue: string;
  monthlyValue: number;
  annualValue: number;
  formula: string;
  details: Array<[string, string]>;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl bg-[#061431]/80 p-5 dark:bg-[#061431]/80 lg:col-span-5">
      <div>
        <div
          className={`text-xs font-semibold ${
            positive ? 'text-teal-300 dark:text-teal-400' : 'text-amber-300 dark:text-amber-400'
          }`}
        >
          {badge} · Estimation simulée
        </div>
        <div className="mt-3 text-xs text-sky-200/70 dark:text-slate-400">{primaryLabel}</div>
        <div className="mt-1 font-mono text-3xl font-semibold tracking-tight text-white tabular-nums dark:text-white">
          {primaryValue}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-200/80 py-3 dark:border-sky-800/45">
          <div>
            <div className="text-[11px] text-sky-200/70 dark:text-slate-400">Par mois</div>
            <div className="font-mono text-sm font-semibold text-white tabular-nums dark:text-slate-100">
              {monthlyValue > 0 ? '+' : ''}
              {formatEUR(monthlyValue, 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-sky-200/70 dark:text-slate-400">Par an</div>
            <div className="font-mono text-sm font-semibold text-white tabular-nums dark:text-slate-100">
              {annualValue > 0 ? '+' : ''}
              {formatEUR(annualValue, 0)}
            </div>
          </div>
        </div>

        <dl className="mt-4 space-y-2 text-xs">
          {details.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2">
              <dt className="text-sky-200/70 dark:text-slate-400">{k}</dt>
              <dd className="font-mono font-medium text-sky-100 tabular-nums dark:text-slate-200">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 text-[11px] leading-relaxed text-sky-200/70 dark:text-slate-400">
          Formule : <span className="font-mono text-sky-100 dark:text-slate-300">{formula}</span>
        </div>
      </div>

      <div className="mt-5">{action}</div>
    </div>
  );
}
