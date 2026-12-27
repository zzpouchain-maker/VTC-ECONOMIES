import React, { useMemo, useRef, useState } from 'react';
import { Copy, Download, Pencil, Search, Trash2, Upload } from 'lucide-react';
import {
  CATEGORY_LIST,
  CATEGORY_META,
  CSV_PROFILE_META,
  type AppState,
  type CsvImportProfile,
  type EntryKind,
  type Expense,
  type ExpenseCategory,
  type Vehicle,
} from '../types/vtc';
import {
  filterExpensesByVehicle,
  formatDateFR,
  formatEUR,
  formatMonthLabel,
  getAvailableMonths,
  getMonthKey,
} from '../utils/calculations';
import { exportExpensesToCsv, exportStateToJson, parseCsvExpenses } from '../utils/storage';
import { CategoryIcon } from './CategoryIcon';

interface HistoryViewProps {
  state: AppState;
  vehicles: Vehicle[];
  activeVehicleId: string;
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDuplicate: (expense: Expense) => void;
  onDelete: (id: string) => void;
  onImportExpenses: (items: Expense[]) => void;
}

type SortField = 'date' | 'amount' | 'category' | 'odometer';

export function HistoryView({
  state,
  vehicles,
  activeVehicleId,
  expenses,
  onEdit,
  onDuplicate,
  onDelete,
  onImportExpenses,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<ExpenseCategory | 'all'>('all');
  const [kindFilter, setKindFilter] = useState<EntryKind | 'all'>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [csvProfile, setCsvProfile] = useState<CsvImportProfile>('auto');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scoped = filterExpensesByVehicle(expenses, activeVehicleId);
  const availableMonths = getAvailableMonths(scoped);
  const vehicleNames = useMemo(
    () => Object.fromEntries(vehicles.map((v) => [v.id, v.name])),
    [vehicles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scoped
      .filter((e) => {
        if (catFilter !== 'all' && e.category !== catFilter) return false;
        if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
        if (monthFilter !== 'all' && getMonthKey(e.date) !== monthFilter) return false;
        if (q) {
          const hay = `${e.label} ${e.station ?? ''} ${e.subType ?? ''} ${e.notes ?? ''} ${CATEGORY_META[e.category].label}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'date') cmp = a.date.localeCompare(b.date);
        else if (sortField === 'amount') cmp = a.amount - b.amount;
        else if (sortField === 'category') cmp = a.category.localeCompare(b.category);
        else cmp = (a.odometer ?? 0) - (b.odometer ?? 0);
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [scoped, search, catFilter, kindFilter, monthFilter, sortField, sortDir]);

  const totalActual = filtered
    .filter((e) => e.kind === 'actual')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalEstimated = filtered
    .filter((e) => e.kind === 'estimated')
    .reduce((sum, e) => sum + e.amount, 0);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'category' ? 'asc' : 'desc');
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetVehicleId = activeVehicleId !== 'all' ? activeVehicleId : vehicles[0]?.id;
    if (!targetVehicleId) {
      setImportFeedback('Créez d’abord un véhicule avant d’importer un relevé CSV.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const { imported, skipped } = parseCsvExpenses(text, targetVehicleId, csvProfile);
      if (imported.length === 0) {
        setImportFeedback('Aucune ligne valide détectée pour ce profil. Vérifiez le format du fichier CSV.');
      } else {
        onImportExpenses(imported);
        setImportFeedback(
          `${imported.length} dépense(s) importée(s) (${CSV_PROFILE_META[csvProfile].label})${skipped > 0 ? ` · ${skipped} ligne(s) ignorée(s)` : ''}.`
        );
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search, Filters, Import/Export */}
      <div className="rounded-xl border border-sky-700/50 bg-[#091A3C]/90 p-4 dark:border-sky-800/45 dark:bg-[#091A3C]/90">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher station, libellé, note..."
              className="h-10 w-full rounded-lg border border-sky-800/50 bg-[#061431]/80 pr-3 pl-9 text-sm text-white focus:border-sky-600 focus:bg-[#091A3C]/90 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrer par catégorie"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as ExpenseCategory | 'all')}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-sky-100 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              <option value="all">Toutes les catégories</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrer par mois"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-sky-100 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              <option value="all">Toutes les périodes</option>
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrer par statut"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as EntryKind | 'all')}
              className="h-10 w-full rounded-lg border border-sky-700/50 bg-[#091A3C]/90 px-3 text-sm text-sky-100 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-100"
            >
              <option value="all">Réel &amp; estimé</option>
              <option value="actual">Réel uniquement</option>
              <option value="estimated">Estimations</option>
            </select>
          </div>
        </div>

        {/* Summary & Local Import/Export Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sky-800/40 pt-3.5 text-xs dark:border-sky-800/45">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sky-200/85 dark:text-slate-300">
            <span>{filtered.length} ligne(s)</span>
            <span aria-hidden="true">·</span>
            <span>
              Réel : <strong className="font-mono text-white tabular-nums dark:text-white">{formatEUR(totalActual)}</strong>
            </span>
            {totalEstimated > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Estimé : <strong className="font-mono text-sky-100 tabular-nums dark:text-slate-200">{formatEUR(totalEstimated)}</strong>
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Profil d'import bancaire CSV"
              value={csvProfile}
              onChange={(e) => setCsvProfile(e.target.value as CsvImportProfile)}
              className="h-8 rounded-md border border-sky-700/55 bg-[#07183B] px-2.5 text-xs text-sky-100 focus:border-cyan-400 focus:outline-none"
            >
              {(Object.keys(CSV_PROFILE_META) as CsvImportProfile[]).map((key) => (
                <option key={key} value={key}>
                  {CSV_PROFILE_META[key].label}
                </option>
              ))}
            </select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileImport}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-700/50 bg-[#091A3C]/90 px-3 text-xs font-medium whitespace-nowrap text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Importer CSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportExpensesToCsv(
                  filtered,
                  vehicleNames,
                  `vtc-economies-depenses-${new Date().toISOString().slice(0, 10)}.csv`
                )
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-700/50 bg-[#091A3C]/90 px-3 text-xs font-medium whitespace-nowrap text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Exporter CSV
            </button>
            <button
              type="button"
              onClick={() => exportStateToJson(state)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-700/50 bg-[#091A3C]/90 px-3 text-xs font-medium whitespace-nowrap text-sky-100 hover:bg-[#061431]/80 dark:border-slate-700 dark:bg-[#07183B] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sauvegarde JSON
            </button>
          </div>
        </div>

        <p className="mt-2 text-[11px] text-sky-200/65">
          Format CSV sélectionné : {CSV_PROFILE_META[csvProfile].hint}
        </p>

        {importFeedback && (
          <p className="mt-2 text-xs font-medium text-cyan-300 dark:text-sky-400">{importFeedback}</p>
        )}
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-sky-700/50 bg-[#091A3C]/90 dark:border-sky-800/50 dark:bg-[#091A3C]/90">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-sky-200/70 dark:text-slate-400">
            Aucune dépense ne correspond à vos filtres.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-sky-800/50 text-xs font-medium text-sky-200/70 dark:border-sky-800/45 dark:text-slate-400">
                  <th className="px-5 py-3">
                    <button type="button" onClick={() => toggleSort('date')} className="hover:text-white dark:hover:text-white">
                      Date {sortField === 'date' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button type="button" onClick={() => toggleSort('category')} className="hover:text-white dark:hover:text-white">
                      Catégorie &amp; détail {sortField === 'category' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                    </button>
                  </th>
                  {activeVehicleId === 'all' && <th className="px-3 py-3">Véhicule</th>}
                  <th className="px-3 py-3 text-right">
                    <button type="button" onClick={() => toggleSort('odometer')} className="hover:text-white dark:hover:text-white">
                      Kilométrage {sortField === 'odometer' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                    </button>
                  </th>
                  <th className="px-3 py-3">Statut</th>
                  <th className="px-3 py-3 text-right">
                    <button type="button" onClick={() => toggleSort('amount')} className="hover:text-white dark:hover:text-white">
                      Montant {sortField === 'amount' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                    </button>
                  </th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.map((e) => (
                  <tr key={e.id} className="transition-colors hover:bg-[#061431]/80 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 font-mono text-xs whitespace-nowrap text-sky-200/70 tabular-nums dark:text-slate-400">
                      {formatDateFR(e.date)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <CategoryIcon category={e.category} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-white dark:text-slate-100">{e.label}</div>
                          <div className="text-xs text-sky-200/70 dark:text-slate-400">
                            {CATEGORY_META[e.category].label}
                            {e.liters ? ` · ${e.liters.toFixed(2).replace('.', ',')} L` : ''}
                            {e.kwh ? ` · ${e.kwh.toFixed(1).replace('.', ',')} kWh` : ''}
                            {e.unitPrice ? ` à ${e.unitPrice.toFixed(3).replace('.', ',')} €` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    {activeVehicleId === 'all' && (
                      <td className="px-3 py-3 text-xs text-sky-200/85 dark:text-slate-300">
                        {vehicleNames[e.vehicleId] ?? '—'}
                      </td>
                    )}
                    <td className="px-3 py-3 text-right font-mono text-xs text-sky-200/85 tabular-nums dark:text-slate-300">
                      {e.odometer ? `${e.odometer.toLocaleString('fr-FR')} km` : '—'}
                    </td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap text-sky-200/70 dark:text-slate-400">
                      {e.kind === 'actual' ? 'Réel' : 'Estimation'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium whitespace-nowrap text-white tabular-nums dark:text-slate-100">
                      {formatEUR(e.amount)}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {confirmDeleteId === e.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(e.id);
                              setConfirmDeleteId(null);
                            }}
                            className="font-medium text-red-400 hover:underline dark:text-red-400"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-sky-200/70 hover:underline dark:text-slate-400"
                          >
                            Non
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Dupliquer cette dépense"
                            aria-label={`Dupliquer ${e.label}`}
                            onClick={() => onDuplicate(e)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sky-200/70 hover:bg-[#0B224D]/80 hover:text-cyan-300"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Modifier cette dépense"
                            aria-label={`Modifier ${e.label}`}
                            onClick={() => onEdit(e)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sky-200/70 hover:bg-[#0B224D]/80 hover:text-white dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Supprimer cette dépense"
                            aria-label={`Supprimer ${e.label}`}
                            onClick={() => setConfirmDeleteId(e.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sky-200/70 hover:bg-red-950/50 hover:text-red-400 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
