import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Check, X } from 'lucide-react';
import {
  CATEGORY_LIST,
  CATEGORY_META,
  CHARGE_LOCATION_LABELS,
  type ChargeLocation,
  type EntryKind,
  type Expense,
  type ExpenseCategory,
  type QuickFavorite,
  type RecurrenceType,
  type Vehicle,
} from '../types/vtc';
import { formatEUR, formatNumber, getMonthKey } from '../utils/calculations';
import { CategoryIcon } from './CategoryIcon';

interface AddExpenseViewProps {
  vehicles: Vehicle[];
  defaultVehicleId: string;
  expenses: Expense[];
  editingExpense: Expense | null;
  prefillExpense: Omit<Expense, 'id'> | null;
  quickFavorites: QuickFavorite[];
  onSave: (expense: Expense, isEdit: boolean) => void;
  onSaveFavorite: (fav: Omit<QuickFavorite, 'id'>) => void;
  onDeleteFavorite: (id: string) => void;
  onCancel: () => void;
  onGoToVehicles: () => void;
}

export function AddExpenseView({
  vehicles,
  defaultVehicleId,
  expenses,
  editingExpense,
  prefillExpense,
  quickFavorites,
  onSave,
  onSaveFavorite,
  onDeleteFavorite,
  onCancel,
  onGoToVehicles,
}: AddExpenseViewProps) {
  const source = editingExpense ?? prefillExpense;
  const initialVehicleId =
    source?.vehicleId ??
    (defaultVehicleId !== 'all' ? defaultVehicleId : vehicles[0]?.id ?? '');

  const [vehicleId, setVehicleId] = useState(initialVehicleId);
  const [category, setCategory] = useState<ExpenseCategory>(() => {
    if (source) return source.category;
    const v = vehicles.find((item) => item.id === initialVehicleId);
    return v?.powertrain === 'electric' ? 'ev_charge' : 'fuel';
  });
  const [date, setDate] = useState(source?.date ?? new Date().toISOString().slice(0, 10));
  const [kind, setKind] = useState<EntryKind>(source?.kind ?? 'actual');
  const [recurrence, setRecurrence] = useState<RecurrenceType>(source?.recurrence ?? 'once');
  const [label, setLabel] = useState(source?.label ?? '');
  const [subType, setSubType] = useState(source?.subType ?? '');
  const [amount, setAmount] = useState(source ? String(source.amount) : '');
  const [odometer, setOdometer] = useState(source?.odometer ? String(source.odometer) : '');
  const [liters, setLiters] = useState(source?.liters ? String(source.liters) : '');
  const [kwh, setKwh] = useState(source?.kwh ? String(source.kwh) : '');
  const [unitPrice, setUnitPrice] = useState(source?.unitPrice ? String(source.unitPrice) : '');
  const [station, setStation] = useState(source?.station ?? '');
  const [isFullTank, setIsFullTank] = useState(source?.isFullTank ?? true);
  const [chargeLocation, setChargeLocation] = useState<ChargeLocation>(source?.chargeLocation ?? 'home');
  const [notes, setNotes] = useState(source?.notes ?? '');
  const [errorMsg, setErrorMsg] = useState('');
  const [favFeedback, setFavFeedback] = useState('');

  useEffect(() => {
    const item = editingExpense ?? prefillExpense;
    if (item) {
      setVehicleId(item.vehicleId);
      setCategory(item.category);
      setDate(item.date);
      setKind(item.kind);
      setRecurrence(item.recurrence);
      setLabel(item.label);
      setSubType(item.subType ?? '');
      setAmount(String(item.amount));
      setOdometer(item.odometer ? String(item.odometer) : '');
      setLiters(item.liters ? String(item.liters) : '');
      setKwh(item.kwh ? String(item.kwh) : '');
      setUnitPrice(item.unitPrice ? String(item.unitPrice) : '');
      setStation(item.station ?? '');
      setIsFullTank(item.isFullTank ?? true);
      setChargeLocation(item.chargeLocation ?? 'home');
      setNotes(item.notes ?? '');
    }
  }, [editingExpense, prefillExpense]);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId);
  const numericAmount = Number.parseFloat(amount.replace(',', '.')) || 0;
  const numericLiters = Number.parseFloat(liters.replace(',', '.')) || 0;
  const numericKwh = Number.parseFloat(kwh.replace(',', '.')) || 0;
  const numericUnit = Number.parseFloat(unitPrice.replace(',', '.')) || 0;

  const handleVolumeOrUnitChange = (nextVol: string, nextUnit: string, mode: 'fuel' | 'ev_charge') => {
    if (mode === 'fuel') {
      setLiters(nextVol);
    } else {
      setKwh(nextVol);
    }
    setUnitPrice(nextUnit);
    const v = Number.parseFloat(nextVol.replace(',', '.'));
    const u = Number.parseFloat(nextUnit.replace(',', '.'));
    if (Number.isFinite(v) && Number.isFinite(u) && v > 0 && u > 0) {
      setAmount((v * u).toFixed(2));
    }
  };

  const handleCategorySelect = (cat: ExpenseCategory) => {
    setCategory(cat);
    setSubType('');
    if (cat === 'ev_charge' && selectedVehicle && !unitPrice) {
      setUnitPrice(String(selectedVehicle.homeElectricityRate));
    }
  };

  const handleChargeLocationChange = (loc: ChargeLocation) => {
    setChargeLocation(loc);
    if (loc === 'home' && selectedVehicle) {
      handleVolumeOrUnitChange(kwh, String(selectedVehicle.homeElectricityRate), 'ev_charge');
    } else if (loc === 'public_ac') {
      handleVolumeOrUnitChange(kwh, '0.32', 'ev_charge');
    } else {
      handleVolumeOrUnitChange(kwh, '0.45', 'ev_charge');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!vehicleId) {
      setErrorMsg('Veuillez sélectionner un véhicule.');
      return;
    }
    if (!date) {
      setErrorMsg('Veuillez indiquer une date.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Veuillez saisir un montant supérieur à 0 €.');
      return;
    }

    const defaultLabel =
      label.trim() ||
      (subType
        ? subType
        : category === 'fuel'
          ? `Plein carburant${station ? ` — ${station}` : ''}`
          : category === 'ev_charge'
            ? `Recharge ${CHARGE_LOCATION_LABELS[chargeLocation]}`
            : CATEGORY_META[category].label);

    const parsedOdo = odometer.trim() ? Number.parseInt(odometer.replace(/\s/g, ''), 10) : undefined;

    const record: Expense = {
      id: editingExpense?.id ?? `exp-${Date.now()}`,
      vehicleId,
      category,
      date,
      amount: Math.round(numericAmount * 100) / 100,
      kind,
      recurrence,
      label: defaultLabel,
      subType: subType || undefined,
      odometer: parsedOdo && Number.isFinite(parsedOdo) && parsedOdo > 0 ? parsedOdo : undefined,
      liters: category === 'fuel' && numericLiters > 0 ? numericLiters : undefined,
      kwh: category === 'ev_charge' && numericKwh > 0 ? numericKwh : undefined,
      unitPrice: (category === 'fuel' || category === 'ev_charge') && numericUnit > 0 ? numericUnit : undefined,
      station: category === 'fuel' && station.trim() ? station.trim() : undefined,
      isFullTank: category === 'fuel' || category === 'ev_charge' ? isFullTank : undefined,
      chargeLocation: category === 'ev_charge' ? chargeLocation : undefined,
      notes: notes.trim() || undefined,
    };

    onSave(record, Boolean(editingExpense));
  };

  const applyFavorite = (fav: QuickFavorite) => {
    setVehicleId(fav.vehicleId);
    setCategory(fav.category);
    setLabel(fav.label);
    setAmount(String(fav.amount));
    setLiters(fav.liters ? String(fav.liters) : '');
    setKwh(fav.kwh ? String(fav.kwh) : '');
    setUnitPrice(fav.unitPrice ? String(fav.unitPrice) : '');
    setStation(fav.station ?? '');
    if (fav.chargeLocation) setChargeLocation(fav.chargeLocation);
    setSubType(fav.subType ?? '');
    setKind('actual');
  };

  const handleSaveAsFavorite = () => {
    setErrorMsg('');
    if (!vehicleId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Renseignez un véhicule et un montant > 0 € avant de créer un favori.');
      return;
    }
    const favLabel =
      label.trim() ||
      (subType
        ? subType
        : category === 'fuel'
          ? `Plein${station ? ` ${station}` : ''}`
          : category === 'ev_charge'
            ? `Recharge ${CHARGE_LOCATION_LABELS[chargeLocation]}`
            : CATEGORY_META[category].label);
    onSaveFavorite({
      vehicleId,
      category,
      label: favLabel,
      amount: Math.round(numericAmount * 100) / 100,
      liters: category === 'fuel' && numericLiters > 0 ? numericLiters : undefined,
      kwh: category === 'ev_charge' && numericKwh > 0 ? numericKwh : undefined,
      unitPrice: (category === 'fuel' || category === 'ev_charge') && numericUnit > 0 ? numericUnit : undefined,
      station: category === 'fuel' && station.trim() ? station.trim() : undefined,
      chargeLocation: category === 'ev_charge' ? chargeLocation : undefined,
      subType: subType || undefined,
    });
    setFavFeedback('Enregistré dans vos favoris rapides.');
    setTimeout(() => setFavFeedback(''), 3000);
  };

  if (vehicles.length === 0) {
    return (
      <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 px-6 py-14 text-center dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        <h2 className="font-display text-lg font-semibold text-white dark:text-white">
          Aucun véhicule enregistré
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-sky-200/70 dark:text-slate-400">
          Créez d&apos;abord une fiche véhicule pour associer vos dépenses et calculer votre coût au kilomètre.
        </p>
        <button
          type="button"
          onClick={onGoToVehicles}
          className="mt-5 h-10 rounded-lg bg-sky-700 px-5 text-sm font-medium text-white hover:bg-sky-800 dark:bg-sky-600"
        >
          Créer une fiche véhicule
        </button>
      </div>
    );
  }

  // Live impact preview for the selected month
  const targetMonth = getMonthKey(date);
  const currentMonthTotal = expenses
    .filter(
      (item) =>
        item.vehicleId === vehicleId &&
        getMonthKey(item.date) === targetMonth &&
        item.kind === 'actual' &&
        item.id !== editingExpense?.id
    )
    .reduce((s, item) => s + item.amount, 0);

  const projectedMonthTotal =
    kind === 'actual' ? currentMonthTotal + numericAmount : currentMonthTotal;
  const estKm = selectedVehicle?.estimatedMonthlyKm ?? 0;
  const projectedCostPerKm = estKm > 0 ? projectedMonthTotal / estKm : null;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-6 dark:border-sky-800/45 dark:bg-[#091A3C]/90 lg:col-span-8"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-sky-800/40 pb-4 dark:border-sky-800/45">
          <div>
            <h2 className="font-display text-lg font-semibold text-white dark:text-white">
              {editingExpense ? 'Modifier la dépense' : 'Nouvelle dépense professionnelle'}
            </h2>
            <p className="mt-0.5 text-xs text-sky-200/70 dark:text-slate-400">
              Distinguez vos dépenses réelles des provisions estimées pour garder des calculs fiables.
            </p>
          </div>
          {/* Actual vs Estimated toggle */}
          <div className="flex rounded-lg bg-[#0B224D]/80 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setKind('actual')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                kind === 'actual'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-sky-200/85 hover:text-white dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Dépense réelle
            </button>
            <button
              type="button"
              onClick={() => setKind('estimated')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                kind === 'estimated'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-sky-200/85 hover:text-white dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Estimation
            </button>
          </div>
        </div>

        {/* Quick Favorites Prefill Chips */}
        {!editingExpense && quickFavorites.length > 0 && (
          <div className="mb-5 rounded-lg border border-sky-800/45 bg-[#061431]/75 p-3">
            <div className="mb-2 text-[11px] font-medium text-sky-200/75">
              Pré-remplir depuis un favori rapide
            </div>
            <div className="flex flex-wrap gap-2">
              {quickFavorites.map((fav) => (
                <div
                  key={fav.id}
                  className="inline-flex items-center overflow-hidden rounded-lg border border-sky-700/55 bg-[#091A3C]"
                >
                  <button
                    type="button"
                    onClick={() => applyFavorite(fav)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-sky-100 hover:bg-[#0B224D] hover:text-white"
                  >
                    <CategoryIcon category={fav.category} size="xs" />
                    <span>{fav.label}</span>
                    <span className="font-mono text-cyan-300 tabular-nums">{formatEUR(fav.amount)}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Retirer le favori ${fav.label}`}
                    onClick={() => onDeleteFavorite(fav.id)}
                    className="inline-flex h-full items-center border-l border-sky-800/60 px-1.5 text-sky-300/65 hover:bg-red-950/50 hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Category Selector */}
        <div className="mb-5">
          <span className="mb-2 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
            Catégorie
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CATEGORY_LIST.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'border-sky-600 bg-sky-950/70 text-sky-100 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-200'
                      : 'border-sky-800/50 bg-[#091A3C]/90 text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:bg-[#07183B]/50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <CategoryIcon category={cat.id} size="xs" />
                  <span className="truncate">{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row: Vehicle, Date, Recurrence */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="exp-vehicle" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
              Véhicule
            </label>
            <select
              id="exp-vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-white focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="exp-date" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-white focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="exp-recurrence" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
              Fréquence
            </label>
            <select
              id="exp-recurrence"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-white focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              <option value="once">Ponctuelle</option>
              <option value="monthly">Mensuelle</option>
              <option value="annual">Annuelle</option>
            </select>
          </div>
        </div>

        {/* Category-specific fields */}
        {category === 'fuel' && (
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg bg-[#061431]/80 p-4 dark:bg-[#061431]/75 sm:grid-cols-3">
            <div>
              <label htmlFor="exp-liters" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Volume (Litres)
              </label>
              <input
                id="exp-liters"
                type="number"
                step="0.01"
                min="0"
                placeholder="ex. 52,40"
                value={liters}
                onChange={(e) => handleVolumeOrUnitChange(e.target.value, unitPrice, 'fuel')}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exp-unit-fuel" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Prix au litre (€/L)
              </label>
              <input
                id="exp-unit-fuel"
                type="number"
                step="0.001"
                min="0"
                placeholder="ex. 1,799"
                value={unitPrice}
                onChange={(e) => handleVolumeOrUnitChange(liters, e.target.value, 'fuel')}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exp-station" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Station-service
              </label>
              <input
                id="exp-station"
                type="text"
                placeholder="ex. TotalEnergies Access"
                value={station}
                onChange={(e) => setStation(e.target.value)}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-sky-200/85 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isFullTank}
                  onChange={(e) => setIsFullTank(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600"
                />
                Plein complet (améliore la précision du calcul de consommation moyenne)
              </label>
            </div>
          </div>
        )}

        {category === 'ev_charge' && (
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg bg-[#061431]/80 p-4 dark:bg-[#061431]/75 sm:grid-cols-3">
            <div>
              <label htmlFor="exp-charge-loc" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Lieu de recharge
              </label>
              <select
                id="exp-charge-loc"
                value={chargeLocation}
                onChange={(e) => handleChargeLocationChange(e.target.value as ChargeLocation)}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="home">Domicile (heures creuses / pleines)</option>
                <option value="public_ac">Borne publique AC</option>
                <option value="public_fast">Borne rapide DC / Superchargeur</option>
              </select>
            </div>
            <div>
              <label htmlFor="exp-kwh" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Énergie (kWh)
              </label>
              <input
                id="exp-kwh"
                type="number"
                step="0.1"
                min="0"
                placeholder="ex. 62"
                value={kwh}
                onChange={(e) => handleVolumeOrUnitChange(e.target.value, unitPrice, 'ev_charge')}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exp-unit-ev" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
                Tarif (€/kWh)
              </label>
              <input
                id="exp-unit-ev"
                type="number"
                step="0.01"
                min="0"
                placeholder="ex. 0,16"
                value={unitPrice}
                onChange={(e) => handleVolumeOrUnitChange(kwh, e.target.value, 'ev_charge')}
                className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Sub-type quick suggestions for non-energy categories */}
        {category !== 'fuel' && category !== 'ev_charge' && (
          <div className="mt-4">
            <label htmlFor="exp-subtype" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
              Nature de la dépense
            </label>
            <select
              id="exp-subtype"
              value={subType}
              onChange={(e) => {
                setSubType(e.target.value);
                if (!label) setLabel(e.target.value);
              }}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-white focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              <option value="">Sélectionner (optionnel)</option>
              {CATEGORY_META[category].subTypes.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Amount, Odometer, Label */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-amount" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
              Montant total TTC (€) *
            </label>
            <input
              id="exp-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="ex. 94,50"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-11 w-full rounded-lg border border-sky-600/60 bg-[#07183B] px-3 font-mono text-base font-medium text-white tabular-nums focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="exp-odo" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
              Kilométrage compteur (km)
            </label>
            <input
              id="exp-odo"
              type="number"
              min="0"
              placeholder={
                selectedVehicle
                  ? `Dernier : ${selectedVehicle.currentOdometer.toLocaleString('fr-FR')} km`
                  : 'Optionnel'
              }
              value={odometer}
              onChange={(e) => setOdometer(e.target.value)}
              className="h-11 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 font-mono text-sm tabular-nums focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="exp-label" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
            Libellé personnalisé
          </label>
          <input
            id="exp-label"
            type="text"
            placeholder={`ex. ${CATEGORY_META[category].description}`}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
          />
        </div>

        <div className="mt-4">
          <label htmlFor="exp-notes" className="mb-1.5 block text-xs font-medium text-sky-200/85 dark:text-slate-300">
            Note / précision (optionnel)
          </label>
          <textarea
            id="exp-notes"
            rows={2}
            placeholder="Référence facture, commentaire sur le tarif ou l'entretien..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
          />
        </div>

        {errorMsg && (
          <p className="mt-4 text-sm font-medium text-red-400 dark:text-red-400" role="alert">
            {errorMsg}
          </p>
        )}

        {favFeedback && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-teal-300">
            <Check className="h-3.5 w-3.5" />
            {favFeedback}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-sky-800/40 pt-4 dark:border-sky-800/45">
          {!editingExpense ? (
            <button
              type="button"
              onClick={handleSaveAsFavorite}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-sky-700/60 bg-[#07183B] px-3.5 text-xs font-medium whitespace-nowrap text-cyan-200 hover:border-cyan-400/70 hover:text-white"
            >
              <BookmarkPlus className="h-4 w-4" />
              Enregistrer comme favori
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="h-10 rounded-lg border border-sky-800/50 px-4 text-sm font-medium text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-sky-700 px-6 text-sm font-medium text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              {editingExpense ? 'Enregistrer les modifications' : 'Ajouter la dépense'}
            </button>
          </div>
        </div>
      </form>

      {/* Transparent Live Impact Panel */}
      <aside className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5 dark:border-sky-800/45 dark:bg-[#091A3C]/90 lg:col-span-4">
        <h3 className="font-display text-sm font-semibold text-white dark:text-white">
          Impact sur votre mois
        </h3>
        <p className="mt-1 text-xs text-sky-200/70 dark:text-slate-400">
          Aperçu transparent avant enregistrement pour {selectedVehicle?.name ?? 'ce véhicule'}.
        </p>

        <dl className="mt-5 space-y-3 border-t border-sky-800/40 pt-4 text-sm dark:border-sky-800/45">
          <div className="flex items-center justify-between">
            <dt className="text-sky-200/70 dark:text-slate-400">Réel déjà enregistré</dt>
            <dd className="font-mono text-white tabular-nums dark:text-slate-100">
              {formatEUR(currentMonthTotal)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-sky-200/70 dark:text-slate-400">
              Cette saisie ({kind === 'actual' ? 'réel' : 'estimation'})
            </dt>
            <dd className="font-mono font-medium text-cyan-300 tabular-nums dark:text-sky-400">
              +{formatEUR(numericAmount)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-sky-800/40 pt-3 font-medium dark:border-sky-800/45">
            <dt className="text-white dark:text-white">Nouveau total réel</dt>
            <dd className="font-mono text-base text-white tabular-nums dark:text-white">
              {formatEUR(projectedMonthTotal)}
            </dd>
          </div>
          <div className="flex items-center justify-between text-xs">
            <dt className="text-sky-200/70 dark:text-slate-400">Coût/km estimé ({estKm.toLocaleString('fr-FR')} km)</dt>
            <dd className="font-mono text-sky-100 tabular-nums dark:text-slate-300">
              {projectedCostPerKm !== null ? `${formatNumber(projectedCostPerKm, 3)} €/km` : '—'}
            </dd>
          </div>
        </dl>

        {category === 'fuel' && numericLiters > 0 && numericUnit > 0 && (
          <div className="mt-4 rounded-lg bg-[#061431]/80 p-3 text-xs text-sky-200/85 dark:bg-[#061431]/80 dark:text-slate-300">
            Calcul automatique : {formatNumber(numericLiters, 2)} L × {formatNumber(numericUnit, 3)} €/L ={' '}
            <span className="font-mono font-medium">{formatEUR(numericLiters * numericUnit)}</span>
          </div>
        )}
        {category === 'ev_charge' && numericKwh > 0 && numericUnit > 0 && (
          <div className="mt-4 rounded-lg bg-[#061431]/80 p-3 text-xs text-sky-200/85 dark:bg-[#061431]/80 dark:text-slate-300">
            Calcul automatique : {formatNumber(numericKwh, 1)} kWh × {formatNumber(numericUnit, 3)} €/kWh ={' '}
            <span className="font-mono font-medium">{formatEUR(numericKwh * numericUnit)}</span>
          </div>
        )}

        <p className="mt-5 text-[11px] leading-relaxed text-sky-200/70 dark:text-slate-400">
          Les dépenses marquées « Estimation » sont conservées séparément afin de ne pas fausser vos totaux réels ni votre historique fiscal.
        </p>
      </aside>
    </div>
  );
}
