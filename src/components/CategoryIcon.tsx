import type { ComponentType } from 'react';
import {
  Droplets,
  Fuel,
  ReceiptText,
  Route,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import type { ExpenseCategory } from '../types/vtc';

export const APP_LOGO_SRC = '/assets/aistudio/image_d7c7f139.png';

export const APP_IMAGES = {
  heroBanner: '/src/assets/images/vtc_hero_banner_1798040395824.jpg',
  vehicleHybrid: '/src/assets/images/vehicle_berline_hybrid_1798040397977.jpg',
  vehicleElectric: '/src/assets/images/vehicle_berline_electric_1798040396719.jpg',
  simFuel: '/src/assets/images/sim_fuel_station_1798040396898.jpg',
  simEv: '/src/assets/images/sim_ev_charging_1798040397626.jpg',
} as const;

const ICON_COMPONENTS: Record<ExpenseCategory, ComponentType<{ className?: string }>> = {
  fuel: Fuel,
  ev_charge: Zap,
  maintenance: Wrench,
  insurance: ShieldCheck,
  wash: Droplets,
  toll: Route,
  other: ReceiptText,
};

const ICON_STYLES: Record<ExpenseCategory, string> = {
  fuel: 'bg-sky-950/70 text-cyan-300 dark:bg-sky-950/70 dark:text-sky-300',
  ev_charge: 'bg-teal-950/70 text-teal-300 dark:bg-teal-950/70 dark:text-teal-300',
  maintenance: 'bg-amber-950/70 text-amber-300 dark:bg-amber-950/70 dark:text-amber-300',
  insurance: 'bg-indigo-950/70 text-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-300',
  wash: 'bg-cyan-950/70 text-cyan-300 dark:bg-cyan-950/70 dark:text-cyan-300',
  toll: 'bg-[#0B224D]/80 text-sky-100 dark:bg-slate-800 dark:text-slate-300',
  other: 'bg-violet-950/70 text-violet-300 dark:bg-violet-950/70 dark:text-violet-300',
};

export function CategoryIcon({
  category,
  size = 'sm',
  bare = false,
}: {
  category: ExpenseCategory;
  size?: 'xs' | 'sm' | 'md';
  bare?: boolean;
}) {
  const Icon = ICON_COMPONENTS[category];
  if (bare) {
    const dim = size === 'xs' ? 'h-3.5 w-3.5' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4';
    return <Icon className={dim} />;
  }
  const box = size === 'xs' ? 'h-6 w-6 rounded-md' : size === 'md' ? 'h-9 w-9 rounded-lg' : 'h-8 w-8 rounded-lg';
  const dim = size === 'xs' ? 'h-3.5 w-3.5' : size === 'md' ? 'h-4 w-4' : 'h-4 w-4';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${box} ${ICON_STYLES[category]}`}>
      <Icon className={dim} />
    </span>
  );
}
