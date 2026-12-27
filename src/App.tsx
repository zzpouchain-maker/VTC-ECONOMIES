import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AddExpenseView } from './components/AddExpenseView';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { RemindersView } from './components/RemindersView';
import { ReportsView } from './components/ReportsView';
import { SimulatorView } from './components/SimulatorView';
import { StatsView } from './components/StatsView';
import { VehicleView } from './components/VehicleView';
import { createBlankState, createSeedState } from './data/seed';
import type {
  AppState,
  CalculationSettings,
  Expense,
  MaintenanceReminder,
  NavScreen,
  QuickFavorite,
  RecurringTemplate,
  SavingsGoal,
  Vehicle,
} from './types/vtc';
import { computeReminderStatus, getCurrentMonthKey } from './utils/calculations';
import { loadAppState, saveAppState } from './utils/storage';

const VALID_SCREENS: NavScreen[] = [
  'dashboard',
  'add',
  'history',
  'reminders',
  'stats',
  'vehicle',
  'simulator',
  'reports',
];

function getInitialScreen(): NavScreen {
  if (typeof window === 'undefined') return 'dashboard';
  const param = new URLSearchParams(window.location.search).get('screen') as NavScreen | null;
  return param && VALID_SCREENS.includes(param) ? param : 'dashboard';
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeScreen, setActiveScreen] = useState<NavScreen>(() => getInitialScreen());
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [prefillExpense, setPrefillExpense] = useState<Omit<Expense, 'id'> | null>(null);

  // Always keep logo-matched midnight-navy theme active (no white background)
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Persist locally in browser (zero server cost)
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const handleNavigate = (screen: NavScreen) => {
    if (screen !== 'add') {
      setEditingExpense(null);
      setPrefillExpense(null);
    }
    setActiveScreen(screen);
  };

  const handleSelectVehicle = (vehicleId: string) => {
    setState((prev) => ({ ...prev, activeVehicleId: vehicleId }));
  };

  const handleClearDemo = () => {
    setState((prev) => ({ ...createBlankState(), theme: prev.theme }));
    setEditingExpense(null);
    setPrefillExpense(null);
    setActiveScreen('vehicle');
  };

  const handleRestoreDemo = () => {
    setState((prev) => ({ ...createSeedState(), theme: prev.theme }));
    setEditingExpense(null);
    setPrefillExpense(null);
    setActiveScreen('dashboard');
  };

  const handleSaveExpense = (expense: Expense, isEdit: boolean) => {
    setState((prev) => {
      const nextExpenses = isEdit
        ? prev.expenses.map((item) => (item.id === expense.id ? expense : item))
        : [expense, ...prev.expenses];

      // Auto-advance vehicle odometer if higher than current stored value
      const nextVehicles = prev.vehicles.map((v) => {
        if (v.id === expense.vehicleId && expense.odometer && expense.odometer > v.currentOdometer) {
          return { ...v, currentOdometer: expense.odometer };
        }
        return v;
      });

      return {
        ...prev,
        expenses: nextExpenses,
        vehicles: nextVehicles,
        isDemoData: false,
      };
    });
    setEditingExpense(null);
    setPrefillExpense(null);
    setSelectedMonth(expense.date.slice(0, 7));
    setActiveScreen('dashboard');
  };

  const handleEditExpense = (expense: Expense) => {
    setPrefillExpense(null);
    setEditingExpense(expense);
    setActiveScreen('add');
  };

  const handleDuplicateExpense = (expense: Expense) => {
    const { id: _id, ...rest } = expense;
    setEditingExpense(null);
    setPrefillExpense({
      ...rest,
      date: new Date().toISOString().slice(0, 10),
    });
    setActiveScreen('add');
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  const handleImportExpenses = (items: Expense[]) => {
    setState((prev) => ({
      ...prev,
      expenses: [...items, ...prev.expenses],
      isDemoData: false,
    }));
  };

  const handleSaveVehicle = (vehicle: Vehicle, isEdit: boolean) => {
    setState((prev) => {
      const nextVehicles = isEdit
        ? prev.vehicles.map((v) => (v.id === vehicle.id ? vehicle : v))
        : [...prev.vehicles, vehicle];
      return {
        ...prev,
        vehicles: nextVehicles,
        activeVehicleId: isEdit ? prev.activeVehicleId : vehicle.id,
        isDemoData: false,
      };
    });
  };

  const handleDeleteVehicle = (id: string) => {
    setState((prev) => {
      const nextVehicles = prev.vehicles.filter((v) => v.id !== id);
      const nextExpenses = prev.expenses.filter((e) => e.vehicleId !== id);
      const nextReminders = prev.reminders.filter((r) => r.vehicleId !== id);
      const nextRecurring = prev.recurringTemplates.filter((t) => t.vehicleId !== id);
      const nextFavorites = prev.quickFavorites.filter((f) => f.vehicleId !== id);
      const nextActive =
        prev.activeVehicleId === id ? (nextVehicles[0]?.id ?? 'all') : prev.activeVehicleId;
      return {
        ...prev,
        vehicles: nextVehicles,
        expenses: nextExpenses,
        reminders: nextReminders,
        recurringTemplates: nextRecurring,
        quickFavorites: nextFavorites,
        activeVehicleId: nextActive,
      };
    });
  };

  const handleUpdateSettings = (next: CalculationSettings) => {
    setState((prev) => ({ ...prev, settings: next }));
  };

  const handleSaveGoal = (goalInput: Omit<SavingsGoal, 'id' | 'createdAt' | 'active'>) => {
    const goal: SavingsGoal = {
      id: `goal-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      active: true,
      ...goalInput,
    };
    setState((prev) => ({
      ...prev,
      savingsGoals: [goal, ...prev.savingsGoals],
    }));
  };

  const handleToggleGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.map((g) => (g.id === id ? { ...g, active: !g.active } : g)),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
    }));
  };

  // Reminders handlers
  const handleAddReminder = (input: Omit<MaintenanceReminder, 'id' | 'completed'>) => {
    const item: MaintenanceReminder = {
      id: `rem-${Date.now()}`,
      completed: false,
      ...input,
    };
    setState((prev) => ({
      ...prev,
      reminders: [item, ...prev.reminders],
      isDemoData: false,
    }));
  };

  const handleToggleReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  // Recurring templates handlers
  const handleAddRecurring = (input: Omit<RecurringTemplate, 'id'>) => {
    const tpl: RecurringTemplate = {
      id: `rec-${Date.now()}`,
      ...input,
    };
    setState((prev) => ({
      ...prev,
      recurringTemplates: [tpl, ...prev.recurringTemplates],
      isDemoData: false,
    }));
  };

  const handleToggleRecurring = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurringTemplates: prev.recurringTemplates.map((t) =>
        t.id === id ? { ...t, active: !t.active } : t
      ),
    }));
  };

  const handleDeleteRecurring = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurringTemplates: prev.recurringTemplates.filter((t) => t.id !== id),
    }));
  };

  const handleGenerateRecurringMonth = (monthKey: string): number => {
    const scopedTemplates = state.recurringTemplates.filter(
      (t) =>
        t.active &&
        t.lastGeneratedMonth !== monthKey &&
        (state.activeVehicleId === 'all' || t.vehicleId === state.activeVehicleId)
    );
    if (scopedTemplates.length === 0) return 0;

    const now = Date.now();
    const generatedExpenses: Expense[] = scopedTemplates.map((t, idx) => {
      const dayStr = String(Math.max(1, Math.min(28, t.dayOfMonth))).padStart(2, '0');
      return {
        id: `exp-rec-${now}-${idx}`,
        vehicleId: t.vehicleId,
        category: t.category,
        date: `${monthKey}-${dayStr}`,
        amount: t.amount,
        kind: 'actual',
        recurrence: 'monthly',
        label: t.label,
        subType: t.subType,
        notes: 'Généré depuis vos frais récurrents.',
      };
    });

    const generatedIds = new Set(scopedTemplates.map((t) => t.id));
    setState((prev) => ({
      ...prev,
      expenses: [...generatedExpenses, ...prev.expenses],
      recurringTemplates: prev.recurringTemplates.map((t) =>
        generatedIds.has(t.id) ? { ...t, lastGeneratedMonth: monthKey } : t
      ),
      isDemoData: false,
    }));

    return generatedExpenses.length;
  };

  // Quick favorites handlers
  const handleQuickAddFavorite = (fav: QuickFavorite) => {
    const today = new Date().toISOString().slice(0, 10);
    const expense: Expense = {
      id: `exp-fav-${Date.now()}`,
      vehicleId: fav.vehicleId,
      category: fav.category,
      date: today,
      amount: fav.amount,
      kind: 'actual',
      recurrence: 'once',
      label: fav.label,
      liters: fav.liters,
      kwh: fav.kwh,
      unitPrice: fav.unitPrice,
      station: fav.station,
      chargeLocation: fav.chargeLocation,
      subType: fav.subType,
      notes: 'Ajout rapide depuis vos favoris.',
    };
    setState((prev) => ({
      ...prev,
      expenses: [expense, ...prev.expenses],
      isDemoData: false,
    }));
    setSelectedMonth(today.slice(0, 7));
  };

  const handleSaveFavorite = (input: Omit<QuickFavorite, 'id'>) => {
    const fav: QuickFavorite = {
      id: `fav-${Date.now()}`,
      ...input,
    };
    setState((prev) => ({
      ...prev,
      quickFavorites: [fav, ...prev.quickFavorites],
    }));
  };

  const handleDeleteFavorite = (id: string) => {
    setState((prev) => ({
      ...prev,
      quickFavorites: prev.quickFavorites.filter((f) => f.id !== id),
    }));
  };

  const handleImportJsonState = (imported: AppState) => {
    setState((prev) => ({
      ...imported,
      vehicles: (imported.vehicles ?? []).map((v) => ({
        ...v,
        businessUsePercent:
          typeof v.businessUsePercent === 'number' && Number.isFinite(v.businessUsePercent)
            ? Math.max(0, Math.min(100, v.businessUsePercent))
            : 100,
      })),
      settings: { ...prev.settings, ...(imported.settings ?? {}) },
      savingsGoals: Array.isArray(imported.savingsGoals) ? imported.savingsGoals : [],
      reminders: Array.isArray(imported.reminders) ? imported.reminders : [],
      recurringTemplates: Array.isArray(imported.recurringTemplates) ? imported.recurringTemplates : [],
      quickFavorites: Array.isArray(imported.quickFavorites) ? imported.quickFavorites : [],
      theme: 'dark',
      isDemoData: false,
    }));
  };

  const activeVehicle = state.vehicles.find((v) => v.id === state.activeVehicleId);
  const vehicleMap = new Map(state.vehicles.map((v) => [v.id, v]));
  const currentMonth = getCurrentMonthKey();

  const urgentReminderCount = state.reminders
    .filter((r) => state.activeVehicleId === 'all' || r.vehicleId === state.activeVehicleId)
    .filter((r) => {
      const status = computeReminderStatus(r, vehicleMap.get(r.vehicleId)?.currentOdometer);
      return status.severity === 'overdue' || status.severity === 'soon';
    }).length;

  const pendingRecurringCount = state.recurringTemplates.filter(
    (t) =>
      t.active &&
      t.lastGeneratedMonth !== currentMonth &&
      (state.activeVehicleId === 'all' || t.vehicleId === state.activeVehicleId)
  ).length;

  return (
    <AppShell
      activeScreen={activeScreen}
      onNavigate={handleNavigate}
      vehicles={state.vehicles}
      activeVehicleId={state.activeVehicleId}
      onSelectVehicle={handleSelectVehicle}
      isDemoData={state.isDemoData}
      onClearDemo={handleClearDemo}
      onRestoreDemo={handleRestoreDemo}
      urgentReminderCount={urgentReminderCount}
    >
      {activeScreen === 'dashboard' && (
        <DashboardView
          vehicles={state.vehicles}
          activeVehicleId={state.activeVehicleId}
          expenses={state.expenses}
          savingsGoals={state.savingsGoals}
          quickFavorites={state.quickFavorites}
          urgentReminderCount={urgentReminderCount}
          pendingRecurringCount={pendingRecurringCount}
          settings={state.settings}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          onNavigate={handleNavigate}
          onEditExpense={handleEditExpense}
          onQuickAddFavorite={handleQuickAddFavorite}
          onGenerateRecurringMonth={() => handleGenerateRecurringMonth(currentMonth)}
          theme="dark"
        />
      )}

      {activeScreen === 'add' && (
        <AddExpenseView
          vehicles={state.vehicles}
          defaultVehicleId={state.activeVehicleId}
          expenses={state.expenses}
          editingExpense={editingExpense}
          prefillExpense={prefillExpense}
          quickFavorites={state.quickFavorites}
          onSave={handleSaveExpense}
          onSaveFavorite={handleSaveFavorite}
          onDeleteFavorite={handleDeleteFavorite}
          onCancel={() => {
            setEditingExpense(null);
            setPrefillExpense(null);
            setActiveScreen('dashboard');
          }}
          onGoToVehicles={() => setActiveScreen('vehicle')}
        />
      )}

      {activeScreen === 'history' && (
        <HistoryView
          state={state}
          vehicles={state.vehicles}
          activeVehicleId={state.activeVehicleId}
          expenses={state.expenses}
          onEdit={handleEditExpense}
          onDuplicate={handleDuplicateExpense}
          onDelete={handleDeleteExpense}
          onImportExpenses={handleImportExpenses}
        />
      )}

      {activeScreen === 'reminders' && (
        <RemindersView
          vehicles={state.vehicles}
          activeVehicleId={state.activeVehicleId}
          reminders={state.reminders}
          recurringTemplates={state.recurringTemplates}
          onAddReminder={handleAddReminder}
          onToggleReminder={handleToggleReminder}
          onDeleteReminder={handleDeleteReminder}
          onAddRecurring={handleAddRecurring}
          onToggleRecurring={handleToggleRecurring}
          onDeleteRecurring={handleDeleteRecurring}
          onGenerateRecurringMonth={handleGenerateRecurringMonth}
        />
      )}

      {activeScreen === 'stats' && (
        <StatsView
          vehicles={state.vehicles}
          activeVehicleId={state.activeVehicleId}
          expenses={state.expenses}
          settings={state.settings}
          theme="dark"
        />
      )}

      {activeScreen === 'vehicle' && (
        <VehicleView
          vehicles={state.vehicles}
          activeVehicleId={state.activeVehicleId}
          settings={state.settings}
          onSelectVehicle={handleSelectVehicle}
          onSaveVehicle={handleSaveVehicle}
          onDeleteVehicle={handleDeleteVehicle}
          onUpdateSettings={handleUpdateSettings}
          onImportJsonState={handleImportJsonState}
        />
      )}

      {activeScreen === 'simulator' && (
        <SimulatorView
          activeVehicle={activeVehicle}
          savingsGoals={state.savingsGoals}
          onSaveGoal={handleSaveGoal}
          onToggleGoal={handleToggleGoal}
          onDeleteGoal={handleDeleteGoal}
        />
      )}

      {activeScreen === 'reports' && (
        <ReportsView
          vehicles={state.vehicles}
          activeVehicleId={state.activeVehicleId}
          expenses={state.expenses}
          savingsGoals={state.savingsGoals}
          settings={state.settings}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
        />
      )}
    </AppShell>
  );
}
