import React, { useRef, useState } from 'react';
import { Briefcase, Check, Fuel, Gauge, Pencil, Plus, Route, Trash2, Upload, Wallet, Zap } from 'lucide-react';
import {
  POWERTRAIN_LABELS,
  PROJECTION_METHOD_LABELS,
  type AnnualProjectionMethod,
  type AppState,
  type CalculationSettings,
  type PowertrainType,
  type Vehicle,
} from '../types/vtc';
import { formatEUR, formatNumber } from '../utils/calculations';
import { APP_IMAGES } from './CategoryIcon';

interface VehicleViewProps {
  vehicles: Vehicle[];
  activeVehicleId: string;
  settings: CalculationSettings;
  onSelectVehicle: (id: string) => void;
  onSaveVehicle: (vehicle: Vehicle, isEdit: boolean) => void;
  onDeleteVehicle: (id: string) => void;
  onUpdateSettings: (next: CalculationSettings) => void;
  onImportJsonState: (next: AppState) => void;
}

const EMPTY_FORM: Omit<Vehicle, 'id'> = {
  name: '',
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  plate: '',
  powertrain: 'hybrid',
  currentOdometer: 0,
  estimatedMonthlyKm: 4000,
  targetConsumption: 5.5,
  homeElectricityRate: 0.21,
  monthlyBudget: 850,
  businessUsePercent: 90,
  notes: '',
};

export function VehicleView({
  vehicles,
  activeVehicleId,
  settings,
  onSelectVehicle,
  onSaveVehicle,
  onDeleteVehicle,
  onUpdateSettings,
  onImportJsonState,
}: VehicleViewProps) {
  const [formOpen, setFormOpen] = useState(vehicles.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Vehicle, 'id'>>(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [jsonFeedback, setJsonFeedback] = useState('');
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditingId(v.id);
    setForm({
      name: v.name,
      brand: v.brand,
      model: v.model,
      year: v.year,
      plate: v.plate,
      powertrain: v.powertrain,
      currentOdometer: v.currentOdometer,
      estimatedMonthlyKm: v.estimatedMonthlyKm,
      targetConsumption: v.targetConsumption,
      homeElectricityRate: v.homeElectricityRate,
      monthlyBudget: v.monthlyBudget,
      businessUsePercent: v.businessUsePercent ?? 100,
      notes: v.notes ?? '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = form.name.trim() || `${form.brand} ${form.model}`.trim() || 'Véhicule VTC';
    const vehicle: Vehicle = {
      id: editingId ?? `veh-${Date.now()}`,
      ...form,
      name: displayName,
      plate: form.plate.trim().toUpperCase(),
    };
    onSaveVehicle(vehicle, Boolean(editingId));
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleJsonRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as AppState;
        if (!Array.isArray(parsed.vehicles) || !Array.isArray(parsed.expenses)) {
          setJsonFeedback('Fichier JSON non reconnu.');
          return;
        }
        onImportJsonState(parsed);
        setJsonFeedback('Sauvegarde restaurée avec succès.');
      } catch {
        setJsonFeedback('Impossible de lire ce fichier JSON.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-sky-200/70 dark:text-slate-400">
            Renseignez un ou plusieurs véhicules pour comparer vos coûts d&apos;exploitation.
          </p>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-700 px-4 text-sm font-medium whitespace-nowrap text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />
            Ajouter un véhicule
          </button>
        )}
      </div>

      {/* Add / Edit Vehicle Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-6 dark:border-sky-800/45 dark:bg-[#091A3C]/90"
        >
          <h2 className="font-display text-base font-semibold text-white dark:text-white">
            {editingId ? 'Modifier la fiche véhicule' : 'Nouveau véhicule'}
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="veh-name" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Nom affiché *
              </label>
              <input
                id="veh-name"
                type="text"
                required
                placeholder="ex. Peugeot 508 Berline"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-brand" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Marque
              </label>
              <input
                id="veh-brand"
                type="text"
                placeholder="ex. Peugeot, Tesla, Toyota"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-model" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Modèle
              </label>
              <input
                id="veh-model"
                type="text"
                placeholder="ex. Model 3, Camry"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-plate" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Immatriculation
              </label>
              <input
                id="veh-plate"
                type="text"
                placeholder="ex. AB-123-CD"
                value={form.plate}
                onChange={(e) => setForm({ ...form, plate: e.target.value })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm uppercase focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-year" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Année
              </label>
              <input
                id="veh-year"
                type="number"
                min="2000"
                max="2030"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) || 2024 })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-powertrain" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Motorisation
              </label>
              <select
                id="veh-powertrain"
                value={form.powertrain}
                onChange={(e) => setForm({ ...form, powertrain: e.target.value as PowertrainType })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              >
                <option value="hybrid">Hybride</option>
                <option value="electric">Électrique</option>
                <option value="diesel">Diesel</option>
                <option value="petrol">Essence / E85</option>
              </select>
            </div>

            <div>
              <label htmlFor="veh-odo" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Kilométrage actuel (km)
              </label>
              <input
                id="veh-odo"
                type="number"
                min="0"
                value={form.currentOdometer}
                onChange={(e) => setForm({ ...form, currentOdometer: Number(e.target.value) || 0 })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-km-month" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Kilométrage mensuel estimé
              </label>
              <input
                id="veh-km-month"
                type="number"
                min="100"
                value={form.estimatedMonthlyKm}
                onChange={(e) => setForm({ ...form, estimatedMonthlyKm: Number(e.target.value) || 0 })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-cons" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Objectif conso ({form.powertrain === 'electric' ? 'kWh/100 km' : 'L/100 km'})
              </label>
              <input
                id="veh-cons"
                type="number"
                step="0.1"
                min="0.1"
                value={form.targetConsumption}
                onChange={(e) => setForm({ ...form, targetConsumption: Number(e.target.value) || 0 })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-elec-rate" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Tarif électricité domicile (€/kWh)
              </label>
              <input
                id="veh-elec-rate"
                type="number"
                step="0.01"
                min="0"
                value={form.homeElectricityRate}
                onChange={(e) => setForm({ ...form, homeElectricityRate: Number(e.target.value) || 0 })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-budget" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Budget mensuel cible (€)
              </label>
              <input
                id="veh-budget"
                type="number"
                min="0"
                value={form.monthlyBudget}
                onChange={(e) => setForm({ ...form, monthlyBudget: Number(e.target.value) || 0 })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="veh-business-pct" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Part d&apos;usage professionnel (%)
              </label>
              <input
                id="veh-business-pct"
                type="number"
                min="0"
                max="100"
                value={form.businessUsePercent}
                onChange={(e) =>
                  setForm({
                    ...form,
                    businessUsePercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
              <p className="mt-1 text-[11px] text-sky-200/65">
                Utilisé à titre indicatif dans le bilan annuel (pro / perso).
              </p>
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label htmlFor="veh-notes" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Notes
              </label>
              <input
                id="veh-notes"
                type="text"
                placeholder="ex. Fin de garantie, échéance contrôle technique, type d'assurance..."
                value={form.notes ?? ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3 border-t border-sky-800/40 pt-4 dark:border-sky-800/45">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="h-10 rounded-lg border border-sky-800/50 px-4 text-sm font-medium text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-sky-700 px-5 text-sm font-medium text-white hover:bg-sky-800 dark:bg-sky-600"
            >
              {editingId ? 'Mettre à jour' : 'Enregistrer le véhicule'}
            </button>
          </div>
        </form>
      )}

      {/* Vehicle List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {vehicles.map((v) => {
          const isSelected = activeVehicleId === v.id;
          const isEv = v.powertrain === 'electric';
          const photoSrc = isEv ? APP_IMAGES.vehicleElectric : APP_IMAGES.vehicleHybrid;
          return (
            <article
              key={v.id}
              className={`overflow-hidden rounded-xl border bg-[#091A3C]/90 transition-colors dark:bg-[#091A3C]/90 ${
                isSelected
                  ? 'border-sky-600 dark:border-sky-500'
                  : 'border-sky-700/50 dark:border-sky-800/45'
              }`}
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                <img
                  src={photoSrc}
                  alt={v.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-300 hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <div className="absolute right-4 bottom-3 left-4 flex items-end justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {v.name}
                    </h3>
                    <p className="text-xs text-slate-200">
                      {POWERTRAIN_LABELS[v.powertrain]}
                      {v.year ? ` · ${v.year}` : ''}
                      {v.plate ? ` · ${v.plate}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Modifier ${v.name}`}
                      onClick={() => openEdit(v)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteId === v.id ? (
                      <div className="flex items-center gap-1.5 rounded-md bg-slate-950/80 px-2 py-1 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteVehicle(v.id);
                            setConfirmDeleteId(null);
                          }}
                          className="font-medium text-red-400 hover:underline"
                        >
                          Supprimer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-slate-300 hover:underline"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Supprimer ${v.name}`}
                        onClick={() => setConfirmDeleteId(v.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/15 text-white backdrop-blur-sm hover:bg-red-500/80"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0B224D]/80 text-sky-200/85 dark:bg-slate-800 dark:text-slate-300">
                      <Gauge className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <dt className="text-sky-200/70 dark:text-slate-400">Compteur</dt>
                      <dd className="font-mono font-medium text-white tabular-nums dark:text-slate-100">
                        {v.currentOdometer.toLocaleString('fr-FR')} km
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0B224D]/80 text-sky-200/85 dark:bg-slate-800 dark:text-slate-300">
                      <Route className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <dt className="text-sky-200/70 dark:text-slate-400">Km / mois</dt>
                      <dd className="font-mono font-medium text-white tabular-nums dark:text-slate-100">
                        {v.estimatedMonthlyKm.toLocaleString('fr-FR')} km
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${isEv ? 'bg-teal-950/70 text-teal-300 dark:bg-teal-950/70 dark:text-teal-300' : 'bg-amber-950/70 text-amber-300 dark:bg-amber-950/70 dark:text-amber-300'}`}>
                      {isEv ? <Zap className="h-3.5 w-3.5" /> : <Fuel className="h-3.5 w-3.5" />}
                    </span>
                    <div>
                      <dt className="text-sky-200/70 dark:text-slate-400">Objectif conso</dt>
                      <dd className="font-mono font-medium text-white tabular-nums dark:text-slate-100">
                        {formatNumber(v.targetConsumption, 1)} {isEv ? 'kWh/100' : 'L/100'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-950/70 text-cyan-300 dark:bg-sky-950/70 dark:text-sky-300">
                      <Wallet className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <dt className="text-sky-200/70 dark:text-slate-400">Budget cible</dt>
                      <dd className="font-mono font-medium text-white tabular-nums dark:text-slate-100">
                        {formatEUR(v.monthlyBudget, 0)} / mois
                      </dd>
                    </div>
                  </div>
                  <div className="col-span-2 flex items-center gap-2.5 border-t border-sky-800/40 pt-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-teal-950/70 text-teal-300">
                      <Briefcase className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <dt className="text-sky-200/70">Répartition pro / perso</dt>
                      <dd className="font-mono font-medium text-white tabular-nums">
                        {v.businessUsePercent ?? 100} % pro · environ {Math.round(v.estimatedMonthlyKm * ((v.businessUsePercent ?? 100) / 100)).toLocaleString('fr-FR')} km/mois pro
                      </dd>
                    </div>
                  </div>
                </dl>

                {v.notes && (
                  <p className="mt-3.5 text-xs text-sky-200/70 dark:text-slate-400">{v.notes}</p>
                )}

                <div className="mt-4 border-t border-sky-800/40 pt-3 dark:border-sky-800/45">
                  <button
                    type="button"
                    onClick={() => onSelectVehicle(v.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      isSelected
                        ? 'text-cyan-300 dark:text-sky-400'
                        : 'text-sky-200/85 hover:text-white dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                    {isSelected ? 'Véhicule actuellement affiché' : 'Sélectionner ce véhicule'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Transparent Calculation Settings + Backup Restore */}
      <section className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-6 dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        <h2 className="font-display text-base font-semibold text-white dark:text-white">
          Paramètres de calcul transparents
        </h2>
        <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
          Ajustez la façon dont VTC-ÉCONOMIES projette vos coûts annuels et traite les dépenses prévisionnelles.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="set-projection" className="mb-1.5 block text-xs font-medium text-sky-100 dark:text-slate-300">
              Méthode de projection annuelle
            </label>
            <select
              id="set-projection"
              value={settings.projectionMethod}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  projectionMethod: e.target.value as AnnualProjectionMethod,
                })
              }
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              {Object.entries(PROJECTION_METHOD_LABELS).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 font-mono text-[11px] text-sky-200/70 dark:text-slate-400">
              Formule : {PROJECTION_METHOD_LABELS[settings.projectionMethod].formula}
            </p>
          </div>

          <div>
            <label htmlFor="set-alert" className="mb-1.5 block text-xs font-medium text-sky-100 dark:text-slate-300">
              Seuil d&apos;observation sur variation mensuelle (%)
            </label>
            <input
              id="set-alert"
              type="number"
              min="5"
              max="100"
              value={settings.alertThresholdPercent}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  alertThresholdPercent: Math.max(5, Math.min(100, Number(e.target.value) || 15)),
                })
              }
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            />
            <p className="mt-1.5 text-[11px] text-sky-200/70 dark:text-slate-400">
              Utilisé dans les rapports mensuels pour signaler les postes en forte hausse.
            </p>
          </div>

          <div className="md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-sky-100 dark:text-slate-300">
              <input
                type="checkbox"
                checked={settings.includeEstimatedInTotals}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    includeEstimatedInTotals: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              Inclure les dépenses marquées « Estimation » dans les graphiques et totaux comparatifs
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-sky-800/40 pt-4 dark:border-sky-800/45">
          <div className="text-xs text-sky-200/70 dark:text-slate-400">
            Restaurer une sauvegarde JSON locale précédente (100 % hors ligne).
          </div>
          <div>
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleJsonRestore}
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-800/50 px-3 text-xs font-medium text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Importer sauvegarde JSON
            </button>
          </div>
        </div>
        {jsonFeedback && (
          <p className="mt-2 text-xs font-medium text-cyan-300 dark:text-sky-400">{jsonFeedback}</p>
        )}
      </section>
    </div>
  );
}
