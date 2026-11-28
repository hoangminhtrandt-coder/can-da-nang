export type CommodityCategoryId =
  | 'RICE'
  | 'FISH'
  | 'FIREWOOD'
  | 'FRUIT'
  | 'COFFEE_PEPPER'
  | 'OTHER';

export interface CommodityCategory {
  id: CommodityCategoryId;
  displayName: string;
  icon: string;
  defaultTare: number;
  defaultUnit: string;
  defaultVariety: string;
  defaultPrice: number;
}

export const COMMODITY_CATEGORIES: readonly CommodityCategory[] = [
  {
    id: 'RICE',
    displayName: 'Lúa',
    icon: '🌾',
    defaultTare: 0.8,
    defaultUnit: 'kg',
    defaultVariety: 'ST25',
    defaultPrice: 8500,
  },
  {
    id: 'FISH',
    displayName: 'Cá',
    icon: '🐟',
    defaultTare: 1.0,
    defaultUnit: 'kg',
    defaultVariety: 'Cá tra',
    defaultPrice: 32000,
  },
  {
    id: 'FIREWOOD',
    displayName: 'Củi',
    icon: '🪵',
    defaultTare: 0.0,
    defaultUnit: 'kg',
    defaultVariety: 'Củi tràm',
    defaultPrice: 1500,
  },
  {
    id: 'FRUIT',
    displayName: 'Trái cây',
    icon: '🍎',
    defaultTare: 1.2,
    defaultUnit: 'kg',
    defaultVariety: 'Sầu riêng',
    defaultPrice: 75000,
  },
  {
    id: 'COFFEE_PEPPER',
    displayName: 'Cà phê / Tiêu',
    icon: '☕',
    defaultTare: 0.5,
    defaultUnit: 'kg',
    defaultVariety: 'Robusta',
    defaultPrice: 110000,
  },
  {
    id: 'OTHER',
    displayName: 'Nông sản khác',
    icon: '📦',
    defaultTare: 0.0,
    defaultUnit: 'kg',
    defaultVariety: 'Nông sản',
    defaultPrice: 10000,
  },
] as const;

export function getCommodityCategory(value: string): CommodityCategory {
  const normalized = value.trim().toLowerCase();
  const found = COMMODITY_CATEGORIES.find(
    (cat) =>
      cat.displayName.toLowerCase() === normalized ||
      cat.id.toLowerCase() === normalized
  );
  return found ?? COMMODITY_CATEGORIES[5]!;
}

export interface WeighingTicket {
  id: string;
  userId: string | null;
  title: string;
  customerName: string;
  customerPhone: string;
  address: string;
  commodityType: string;
  variety: string;
  unitPrice: number;
  tarePerBag: number;
  moisturePercent: number;
  depositAmount: number;
  laborCost: number;
  bonusAmount: number;
  note: string;
  createdAt: number;
  updatedAt: number;
  isPaid: boolean;
  isSynced: boolean;
  cloudSyncTimestamp: number;
  isDeleted: boolean;
}

export interface WeighEntry {
  id: string;
  ticketId: string;
  bagIndex: number;
  weight: number;
  timestamp: number;
}

export interface TicketTotals {
  sortedEntries: WeighEntry[];
  bagCount: number;
  grossWeight: number;
  totalTareWeight: number;
  moistureDeductionWeight: number;
  netWeight: number;
  rawGoodsValue: number;
  finalPaymentAmount: number;
}

export interface TicketWithEntries extends TicketTotals {
  ticket: WeighingTicket;
  entries: WeighEntry[];
}

export function calculateTicketTotals(
  ticket: WeighingTicket,
  entries: readonly WeighEntry[]
): TicketTotals {
  const sortedEntries = [...entries].sort((a, b) => a.bagIndex - b.bagIndex);
  const bagCount = sortedEntries.length;
  const grossWeight = sortedEntries.reduce((sum, entry) => sum + entry.weight, 0);
  const totalTareWeight = bagCount * ticket.tarePerBag;
  const afterTare = Math.max(0, grossWeight - totalTareWeight);
  const moistureDeductionWeight = afterTare * (ticket.moisturePercent / 100);
  const netWeight = Math.max(0, afterTare - moistureDeductionWeight);
  const rawGoodsValue = netWeight * ticket.unitPrice;
  const finalPaymentAmount = Math.max(
    0,
    rawGoodsValue - ticket.depositAmount - ticket.laborCost + ticket.bonusAmount
  );

  return {
    sortedEntries,
    bagCount,
    grossWeight,
    totalTareWeight,
    moistureDeductionWeight,
    netWeight,
    rawGoodsValue,
    finalPaymentAmount,
  };
}

export function buildTicketWithEntries(
  ticket: WeighingTicket,
  entries: readonly WeighEntry[]
): TicketWithEntries {
  const totals = calculateTicketTotals(ticket, entries);
  return {
    ticket,
    entries: totals.sortedEntries,
    ...totals,
  };
}

export interface CloudUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string | null;
  lastSyncTime: number;
  autoSync: boolean;
  provider: 'password' | 'google';
}

export type SyncState =
  | { status: 'idle' }
  | { status: 'syncing'; message: string; progress: number }
  | { status: 'success'; message: string; timestamp: number }
  | { status: 'error'; errorMessage: string };

export interface CreateTicketInput {
  title: string;
  customerName: string;
  customerPhone: string;
  address: string;
  commodityCategory: CommodityCategory;
  variety: string;
  unitPrice: number;
  tarePerBag: number;
  moisturePercent: number;
  depositAmount: number;
  laborCost: number;
  bonusAmount: number;
  note: string;
}
