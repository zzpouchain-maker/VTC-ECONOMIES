export type ExpenseCategory =
  | 'fuel'
  | 'ev_charge'
  | 'maintenance'
  | 'insurance'
  | 'wash'
  | 'toll'
  | 'other';

export type PowertrainType = 'diesel' | 'petrol' | 'hybrid' | 'electric';

export type EntryKind = 'actual' | 'estimated';

export type RecurrenceType = 'once' | 'monthly' | 'annual';

export type ChargeLocation = 'home' | 'public_ac' | 'public_fast';

export type NavScreen =
  | 'dashboard'
  | 'add'
  | 'history'
  | 'reminders'
  | 'stats'
  | 'vehicle'
  | 'simulator'
  | 'reports';

export type ReminderType =
  | 'revision'
  | 'oil'
  | 'tires'
  | 'ct'
  | 'insurance'
  | 'vtc_card'
  | 'medical'
  | 'other';

export type CsvImportProfile = 'auto' | 'qonto' | 'boursorama' | 'revolut' | 'banque_fr';

export interface MaintenanceReminder {
  id: string;
  vehicleId: string;
  type: ReminderType;
  title: string;
  dueOdometer?: number;
  dueDate?: string; // YYYY-MM-DD
  remindBeforeKm: number;
  remindBeforeDays: number;
  completed: boolean;
  notes?: string;
}

export interface RecurringTemplate {
  id: string;
  vehicleId: string;
  category: ExpenseCategory;
  label: string;
  amount: number;
  dayOfMonth: number; // 1-28
  subType?: string;
  active: boolean;
  lastGeneratedMonth?: string; // YYYY-MM
}

export interface QuickFavorite {
  id: string;
  vehicleId: string;
  category: ExpenseCategory;
  label: string;
  amount: number;
  liters?: number;
  kwh?: number;
  unitPrice?: number;
  station?: string;
  chargeLocation?: ChargeLocation;
  subType?: string;
}

export type AnnualProjectionMethod = 'monthly_avg_x12' | 'last_3_months_x4' | 'current_month_x12';

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  powertrain: PowertrainType;
  currentOdometer: number;
  estimatedMonthlyKm: number;
  targetConsumption: number; // L/100km or kWh/100km
  homeElectricityRate: number; // €/kWh
  monthlyBudget: number; // €
  businessUsePercent: number; // 0-100 % usage professionnel
  notes?: string;
}

export interface Expense {
  id: string;
  vehicleId: string;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  amount: number; // € TTC
  kind: EntryKind;
  recurrence: RecurrenceType;
  label: string;
  odometer?: number; // km
  // Fuel specific
  liters?: number;
  unitPrice?: number; // €/L or €/kWh
  station?: string;
  isFullTank?: boolean;
  // EV specific
  kwh?: number;
  chargeLocation?: ChargeLocation;
  // Maintenance / Other specific
  subType?: string;
  notes?: string;
}

export type SimulatorKind =
  | 'stations'
  | 'thermal_vs_ev'
  | 'home_charging'
  | 'eco_driving'
  | 'contracts';

export interface SavingsGoal {
  id: string;
  simulator: SimulatorKind;
  title: string;
  summary: string;
  monthlySaving: number;
  annualSaving: number;
  assumptions: string;
  createdAt: string; // YYYY-MM-DD
  active: boolean;
}

export interface CalculationSettings {
  projectionMethod: AnnualProjectionMethod;
  includeEstimatedInTotals: boolean;
  alertThresholdPercent: number; // Variation vs previous month triggering an observation
  currencySymbol: string;
}

export interface AppState {
  vehicles: Vehicle[];
  activeVehicleId: string; // 'all' or specific vehicle id
  expenses: Expense[];
  savingsGoals: SavingsGoal[];
  reminders: MaintenanceReminder[];
  recurringTemplates: RecurringTemplate[];
  quickFavorites: QuickFavorite[];
  settings: CalculationSettings;
  isDemoData: boolean;
  theme: 'light' | 'dark';
}

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  shortLabel: string;
  color: string;
  darkColor: string;
  description: string;
  subTypes: string[];
}

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  fuel: {
    id: 'fuel',
    label: 'Carburant',
    shortLabel: 'Carburant',
    color: '#0284C7',
    darkColor: '#38BDF8',
    description: 'Pleins essence, diesel ou E85',
    subTypes: ['Gazole (B7)', 'SP95-E10', 'SP98', 'Superéthanol E85'],
  },
  ev_charge: {
    id: 'ev_charge',
    label: 'Recharge électrique',
    shortLabel: 'Recharge',
    color: '#0D9488',
    darkColor: '#2DD4BF',
    description: 'Domicile, bornes publiques et rapides',
    subTypes: ['Domicile (heures creuses)', 'Domicile (heures pleines)', 'Borne publique AC', 'Charge rapide DC / Superchargeur'],
  },
  maintenance: {
    id: 'maintenance',
    label: 'Entretien',
    shortLabel: 'Entretien',
    color: '#D97706',
    darkColor: '#FBBF24',
    description: 'Pneus, vidanges, révisions, freins',
    subTypes: ['Révision périodique', 'Vidange', 'Pneumatiques', 'Freinage', 'Contrôle technique', 'Essuie-glaces / ampoules'],
  },
  insurance: {
    id: 'insurance',
    label: 'Assurance',
    shortLabel: 'Assurance',
    color: '#4F46E5',
    darkColor: '#818CF8',
    description: 'RC Pro VTC, tous risques, assistance',
    subTypes: ['Assurance VTC tous risques', 'RC Pro exploitant', 'Assistance dépannage', 'Protection juridique'],
  },
  wash: {
    id: 'wash',
    label: 'Lavage',
    shortLabel: 'Lavage',
    color: '#0891B2',
    darkColor: '#22D3EE',
    description: 'Rouleaux, haute pression, intérieur',
    subTypes: ['Lavage extérieur', 'Nettoyage intérieur', 'Pack complet VTC', 'Abonnement lavage'],
  },
  toll: {
    id: 'toll',
    label: 'Péages',
    shortLabel: 'Péages',
    color: '#64748B',
    darkColor: '#94A3B8',
    description: 'Autoroutes, parkings aéroport, télépéage',
    subTypes: ['Péage autoroute', 'Parking aéroport / gare', 'Badge télépéage'],
  },
  other: {
    id: 'other',
    label: 'Autres frais',
    shortLabel: 'Autres',
    color: '#7C3AED',
    darkColor: '#A78BFA',
    description: 'Dépenses personnalisées d’exploitation',
    subTypes: ['Eau & confiseries clients', 'Accessoires cabine', 'Forfait téléphone / GPS', 'Amendes / stationnement', 'Autre dépense'],
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  CATEGORY_META.fuel,
  CATEGORY_META.ev_charge,
  CATEGORY_META.maintenance,
  CATEGORY_META.insurance,
  CATEGORY_META.wash,
  CATEGORY_META.toll,
  CATEGORY_META.other,
];

export const POWERTRAIN_LABELS: Record<PowertrainType, string> = {
  diesel: 'Diesel',
  petrol: 'Essence',
  hybrid: 'Hybride',
  electric: 'Électrique',
};

export const CHARGE_LOCATION_LABELS: Record<ChargeLocation, string> = {
  home: 'Domicile',
  public_ac: 'Borne publique AC',
  public_fast: 'Borne rapide DC',
};

export const PROJECTION_METHOD_LABELS: Record<AnnualProjectionMethod, { label: string; formula: string }> = {
  last_3_months_x4: {
    label: 'Moyenne des 3 derniers mois × 12',
    formula: '(Somme des 3 derniers mois actifs ÷ 3) × 12',
  },
  monthly_avg_x12: {
    label: 'Moyenne mensuelle globale × 12',
    formula: '(Total réel ÷ nombre de mois enregistrés) × 12',
  },
  current_month_x12: {
    label: 'Mois sélectionné × 12',
    formula: 'Total réel du mois sélectionné × 12',
  },
};

export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  revision: 'Révision périodique',
  oil: 'Vidange',
  tires: 'Pneumatiques',
  ct: 'Contrôle technique',
  insurance: 'Échéance assurance',
  vtc_card: 'Carte pro VTC',
  medical: 'Visite médicale',
  other: 'Autre échéance',
};

export const CSV_PROFILE_META: Record<CsvImportProfile, { label: string; hint: string }> = {
  auto: {
    label: 'Automatique (universel)',
    hint: 'Détecte séparateur (, ou ;) et colonnes Date, Libellé, Montant.',
  },
  qonto: {
    label: 'Qonto (CSV)',
    hint: 'Format export Qonto : colonnes operation_date / settlement_date, counterpart_name, amount_ttc / total_amount.',
  },
  boursorama: {
    label: 'BoursoBank (CSV)',
    hint: 'Format export BoursoBank : séparateur point-virgule, dateOp, label, amount (dépenses négatives).',
  },
  revolut: {
    label: 'Revolut (CSV)',
    hint: 'Format export Revolut : Completed Date / Started Date, Description, Amount (dépenses négatives).',
  },
  banque_fr: {
    label: 'Crédit Agricole / BNP / SG',
    hint: 'Relevé classique FR : Date, Libellé, Débit (€) avec virgule décimale.',
  },
};
