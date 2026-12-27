import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  CATEGORY_META,
  REMINDER_TYPE_LABELS,
  type ExpenseCategory,
  type MaintenanceReminder,
  type RecurringTemplate,
  type ReminderType,
  type Vehicle,
} from '../types/vtc';
import {
  computeReminderStatus,
  formatDateFR,
  formatEUR,
  formatMonthLabel,
  getCurrentMonthKey,
} from '../utils/calculations';
import { CategoryIcon } from './CategoryIcon';

interface RemindersViewProps {
  vehicles: Vehicle[];
  activeVehicleId: string;
  reminders: MaintenanceReminder[];
  recurringTemplates: RecurringTemplate[];
  onAddReminder: (r: Omit<MaintenanceReminder, 'id' | 'completed'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onAddRecurring: (t: Omit<RecurringTemplate, 'id'>) => void;
  onToggleRecurring: (id: string) => void;
  onDeleteRecurring: (id: string) => void;
  onGenerateRecurringMonth: (monthKey: string) => number;
}

export function RemindersView({
  vehicles,
  activeVehicleId,
  reminders,
  recurringTemplates,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onAddRecurring,
  onToggleRecurring,
  onDeleteRecurring,
  onGenerateRecurringMonth,
}: RemindersViewProps) {
  const [subTab, setSubTab] = useState<'reminders' | 'recurring'>('reminders');
  const [showRemForm, setShowRemForm] = useState(false);
  const [showRecForm, setShowRecForm] = useState(false);
  const [feedback, setFeedback] = useState('');

  const defaultVeh = activeVehicleId !== 'all' ? activeVehicleId : vehicles[0]?.id ?? '';
  const currentMonth = getCurrentMonthKey();

  // Reminder form state
  const [remVeh, setRemVeh] = useState(defaultVeh);
  const [remType, setRemType] = useState<ReminderType>('revision');
  const [remTitle, setRemTitle] = useState('');
  const [remDueOdo, setRemDueOdo] = useState('');
  const [remDueDate, setRemDueDate] = useState('');
  const [remBeforeKm, setRemBeforeKm] = useState(1500);
  const [remBeforeDays, setRemBeforeDays] = useState(30);
  const [remNotes, setRemNotes] = useState('');

  // Recurring form state
  const [recVeh, setRecVeh] = useState(defaultVeh);
  const [recCat, setRecCat] = useState<ExpenseCategory>('insurance');
  const [recLabel, setRecLabel] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recDay, setRecDay] = useState(5);

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));

  const scopedReminders = reminders
    .filter((r) => activeVehicleId === 'all' || r.vehicleId === activeVehicleId)
    .map((r) => {
      const veh = vehicleMap.get(r.vehicleId);
      const status = computeReminderStatus(r, veh?.currentOdometer);
      return { reminder: r, vehicle: veh, status };
    })
    .sort((a, b) => {
      const order = { overdue: 0, soon: 1, ok: 2, done: 3 };
      return order[a.status.severity] - order[b.status.severity];
    });

  const scopedRecurring = recurringTemplates.filter(
    (t) => activeVehicleId === 'all' || t.vehicleId === activeVehicleId
  );

  const pendingRecurringCount = scopedRecurring.filter(
    (t) => t.active && t.lastGeneratedMonth !== currentMonth
  ).length;

  const urgentCount = scopedReminders.filter(
    (x) => x.status.severity === 'overdue' || x.status.severity === 'soon'
  ).length;

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remVeh) return;
    const dueOdoNum = remDueOdo.trim() ? Number.parseInt(remDueOdo, 10) : undefined;
    if (!dueOdoNum && !remDueDate) {
      setFeedback('Indiquez au moins un kilométrage cible ou une date d’échéance.');
      return;
    }
    onAddReminder({
      vehicleId: remVeh,
      type: remType,
      title: remTitle.trim() || REMINDER_TYPE_LABELS[remType],
      dueOdometer: dueOdoNum && dueOdoNum > 0 ? dueOdoNum : undefined,
      dueDate: remDueDate || undefined,
      remindBeforeKm: remBeforeKm,
      remindBeforeDays: remBeforeDays,
      notes: remNotes.trim() || undefined,
    });
    setRemTitle('');
    setRemDueOdo('');
    setRemDueDate('');
    setRemNotes('');
    setShowRemForm(false);
    setFeedback('Rappel enregistré localement.');
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleCreateRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = Number.parseFloat(recAmount.replace(',', '.'));
    if (!recVeh || !Number.isFinite(numAmt) || numAmt <= 0) return;
    onAddRecurring({
      vehicleId: recVeh,
      category: recCat,
      label: recLabel.trim() || CATEGORY_META[recCat].label,
      amount: Math.round(numAmt * 100) / 100,
      dayOfMonth: Math.max(1, Math.min(28, recDay)),
      active: true,
    });
    setRecLabel('');
    setRecAmount('');
    setShowRecForm(false);
    setFeedback('Modèle récurrent ajouté.');
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleGenerate = () => {
    const count = onGenerateRecurringMonth(currentMonth);
    setFeedback(
      count > 0
        ? `${count} dépense(s) récurrente(s) générée(s) pour ${formatMonthLabel(currentMonth)}.`
        : `Toutes les dépenses récurrentes actives sont déjà enregistrées pour ${formatMonthLabel(currentMonth)}.`
    );
    setTimeout(() => setFeedback(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-1">
          <button
            type="button"
            onClick={() => setSubTab('reminders')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm ${
              subTab === 'reminders'
                ? 'bg-sky-700 text-white'
                : 'text-sky-200/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Bell className="h-4 w-4 shrink-0" />
            Rappels &amp; échéances
            {urgentCount > 0 && (
              <span className="font-mono text-xs text-amber-300">({urgentCount})</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('recurring')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm ${
              subTab === 'recurring'
                ? 'bg-sky-700 text-white'
                : 'text-sky-200/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Repeat className="h-4 w-4 shrink-0" />
            Frais récurrents
            {pendingRecurringCount > 0 && (
              <span className="font-mono text-xs text-cyan-300">({pendingRecurringCount})</span>
            )}
          </button>
        </div>

        {subTab === 'reminders' ? (
          <button
            type="button"
            disabled={vehicles.length === 0}
            onClick={() => setShowRemForm((s) => !s)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#0266B8] to-[#0891B2] px-4 text-sm font-medium whitespace-nowrap text-white hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Nouveau rappel
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pendingRecurringCount === 0}
              onClick={handleGenerate}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-medium whitespace-nowrap text-white hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CalendarClock className="h-4 w-4" />
              Générer le mois ({pendingRecurringCount})
            </button>
            <button
              type="button"
              disabled={vehicles.length === 0}
              onClick={() => setShowRecForm((s) => !s)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-700 px-4 text-sm font-medium whitespace-nowrap text-white hover:bg-sky-600 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Nouveau modèle
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div className="inline-flex items-center gap-2 text-sm font-medium text-cyan-300">
          <Check className="h-4 w-4" />
          {feedback}
        </div>
      )}

      {/* TAB 1: MAINTENANCE REMINDERS */}
      {subTab === 'reminders' && (
        <div className="space-y-5">
          {showRemForm && (
            <form
              onSubmit={handleCreateReminder}
              className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5"
            >
              <h2 className="font-display text-base font-semibold text-white">
                Ajouter un rappel d&apos;entretien ou d&apos;échéance
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Véhicule</label>
                  <select
                    value={remVeh}
                    onChange={(e) => setRemVeh(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Type d&apos;échéance</label>
                  <select
                    value={remType}
                    onChange={(e) => setRemType(e.target.value as ReminderType)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  >
                    {Object.entries(REMINDER_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Libellé</label>
                  <input
                    type="text"
                    placeholder="ex. Vidange 80 000 km"
                    value={remTitle}
                    onChange={(e) => setRemTitle(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Kilométrage cible (optionnel)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="ex. 75000"
                    value={remDueOdo}
                    onChange={(e) => setRemDueOdo(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 font-mono text-sm text-white tabular-nums focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Date d&apos;échéance (optionnel)</label>
                  <input
                    type="date"
                    value={remDueDate}
                    onChange={(e) => setRemDueDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Alerte avant (km / jours)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="100"
                      value={remBeforeKm}
                      onChange={(e) => setRemBeforeKm(Number(e.target.value) || 1000)}
                      title="Alerter X km avant"
                      className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-2.5 font-mono text-xs text-white tabular-nums"
                    />
                    <input
                      type="number"
                      min="1"
                      value={remBeforeDays}
                      onChange={(e) => setRemBeforeDays(Number(e.target.value) || 30)}
                      title="Alerter X jours avant"
                      className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-2.5 font-mono text-xs text-white tabular-nums"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Note</label>
                  <input
                    type="text"
                    placeholder="Garage habituel, pièces à vérifier..."
                    value={remNotes}
                    onChange={(e) => setRemNotes(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRemForm(false)}
                  className="h-9 rounded-lg border border-sky-700/60 px-4 text-xs font-medium text-sky-100 hover:bg-sky-900/40"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-sky-700 px-5 text-xs font-medium text-white hover:bg-sky-600"
                >
                  Enregistrer le rappel
                </button>
              </div>
            </form>
          )}

          {scopedReminders.length === 0 ? (
            <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 px-6 py-12 text-center text-sm text-sky-200/75">
              Aucun rappel configuré. Ajoutez vos échéances de révision, contrôle technique ou assurance pour ne rien oublier.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {scopedReminders.map(({ reminder, vehicle, status }) => {
                const statusColor =
                  status.severity === 'overdue'
                    ? 'text-red-400'
                    : status.severity === 'soon'
                      ? 'text-amber-300'
                      : status.severity === 'done'
                        ? 'text-teal-300'
                        : 'text-cyan-300';
                const barColor =
                  status.severity === 'overdue'
                    ? 'bg-red-500'
                    : status.severity === 'soon'
                      ? 'bg-amber-400'
                      : status.severity === 'done'
                        ? 'bg-teal-400'
                        : 'bg-cyan-400';

                return (
                  <article
                    key={reminder.id}
                    className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className={`flex items-center gap-1.5 text-xs font-medium ${statusColor}`}>
                          {status.severity === 'overdue' || status.severity === 'soon' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{status.label}</span>
                        </div>
                        <h3 className={`mt-1 font-display text-base font-semibold ${reminder.completed ? 'text-sky-200/50 line-through' : 'text-white'}`}>
                          {reminder.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-sky-200/70">
                          {REMINDER_TYPE_LABELS[reminder.type]}
                          {vehicle ? ` · ${vehicle.name}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Supprimer ${reminder.title}`}
                        onClick={() => onDeleteReminder(reminder.id)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sky-300/70 hover:bg-red-950/50 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-sky-100 tabular-nums">
                      {reminder.dueOdometer && (
                        <span>
                          Cible : {reminder.dueOdometer.toLocaleString('fr-FR')} km
                          {status.remainingKm !== null && (
                            <span className={`ml-1.5 ${statusColor}`}>
                              ({status.remainingKm >= 0 ? `dans ${status.remainingKm.toLocaleString('fr-FR')} km` : `dépassé de ${Math.abs(status.remainingKm).toLocaleString('fr-FR')} km`})
                            </span>
                          )}
                        </span>
                      )}
                      {reminder.dueDate && (
                        <span>
                          Date : {formatDateFR(reminder.dueDate)}
                          {status.remainingDays !== null && (
                            <span className={`ml-1.5 ${statusColor}`}>
                              ({status.remainingDays >= 0 ? `J-${status.remainingDays}` : `retard ${Math.abs(status.remainingDays)} j`})
                            </span>
                          )}
                        </span>
                      )}
                    </div>

                    {status.progressPercent !== null && (
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#061431]">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${Math.min(100, Math.max(4, status.progressPercent))}%` }}
                        />
                      </div>
                    )}

                    {reminder.notes && (
                      <p className="mt-3 text-xs text-sky-200/70">{reminder.notes}</p>
                    )}

                    <div className="mt-4 border-t border-sky-800/45 pt-3">
                      <button
                        type="button"
                        onClick={() => onToggleReminder(reminder.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {reminder.completed ? 'Marquer comme à faire' : 'Marquer comme effectué'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RECURRING EXPENSE TEMPLATES */}
      {subTab === 'recurring' && (
        <div className="space-y-5">
          {showRecForm && (
            <form
              onSubmit={handleCreateRecurring}
              className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-5"
            >
              <h2 className="font-display text-base font-semibold text-white">
                Ajouter une dépense mensuelle récurrente
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Véhicule</label>
                  <select
                    value={recVeh}
                    onChange={(e) => setRecVeh(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Catégorie</label>
                  <select
                    value={recCat}
                    onChange={(e) => setRecCat(e.target.value as ExpenseCategory)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white"
                  >
                    {CATEGORY_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Libellé</label>
                  <input
                    type="text"
                    required
                    placeholder="ex. Abonnement lavage"
                    value={recLabel}
                    onChange={(e) => setRecLabel(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Montant (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="ex. 39,90"
                    value={recAmount}
                    onChange={(e) => setRecAmount(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 font-mono text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-sky-200/85">Jour du mois</label>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    value={recDay}
                    onChange={(e) => setRecDay(Number(e.target.value) || 5)}
                    className="h-10 w-full rounded-lg border border-sky-700/60 bg-[#07183B] px-3 font-mono text-sm text-white tabular-nums"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecForm(false)}
                  className="h-9 rounded-lg border border-sky-700/60 px-4 text-xs font-medium text-sky-100 hover:bg-sky-900/40"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-sky-700 px-5 text-xs font-medium text-white hover:bg-sky-600"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          )}

          <div className="overflow-hidden rounded-xl border border-sky-700/50 bg-[#091A3C]/90">
            <div className="border-b border-sky-800/45 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-white">
                Modèles mensuels ({formatMonthLabel(currentMonth)})
              </h2>
              <p className="mt-0.5 text-xs text-sky-200/70">
                Cliquez sur « Générer le mois » pour ajouter en une seule fois vos frais fixes sans doublon.
              </p>
            </div>
            {scopedRecurring.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-sky-200/75">
                Aucun frais récurrent enregistré (assurance, badge télépéage, forfait téléphone…).
              </div>
            ) : (
              <ul className="divide-y divide-sky-800/40">
                {scopedRecurring.map((t) => {
                  const isDoneThisMonth = t.lastGeneratedMonth === currentMonth;
                  const veh = vehicleMap.get(t.vehicleId);
                  return (
                    <li key={t.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <input
                          type="checkbox"
                          checked={t.active}
                          onChange={() => onToggleRecurring(t.id)}
                          aria-label={`Activer ${t.label}`}
                          className="h-4 w-4 rounded border-sky-600 text-cyan-500"
                        />
                        <CategoryIcon category={t.category} size="sm" />
                        <div className="min-w-0">
                          <div className={`truncate text-sm font-medium ${t.active ? 'text-white' : 'text-sky-200/45 line-through'}`}>
                            {t.label}
                          </div>
                          <div className="text-xs text-sky-200/70">
                            Le {t.dayOfMonth} de chaque mois
                            {veh ? ` · ${veh.name}` : ''}
                            {' · '}
                            {isDoneThisMonth ? (
                              <span className="text-teal-300">Ajouté ce mois</span>
                            ) : (
                              <span className="text-amber-300">En attente ce mois</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold text-white tabular-nums">
                          {formatEUR(t.amount)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Supprimer ${t.label}`}
                          onClick={() => onDeleteRecurring(t.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sky-300/70 hover:bg-red-950/50 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
