import type { TicketWithEntries, WeighEntry, WeighingTicket } from '@/types/weighing';
import { buildTicketWithEntries } from '@/types/weighing';

export interface CloudTicketDocument {
  id: string;
  userId: string;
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
  cloudSyncTimestamp: number;
  isDeleted: boolean;
  entries: WeighEntry[];
}

export interface MergeResult {
  toUpsertLocal: TicketWithEntries[];
  toDeleteLocalIds: string[];
  toPushCloud: CloudTicketDocument[];
}

export function toCloudTicketDocument(
  item: TicketWithEntries,
  userId: string,
  syncTimestamp: number
): CloudTicketDocument {
  return {
    id: item.ticket.id,
    userId,
    title: item.ticket.title,
    customerName: item.ticket.customerName,
    customerPhone: item.ticket.customerPhone,
    address: item.ticket.address,
    commodityType: item.ticket.commodityType,
    variety: item.ticket.variety,
    unitPrice: item.ticket.unitPrice,
    tarePerBag: item.ticket.tarePerBag,
    moisturePercent: item.ticket.moisturePercent,
    depositAmount: item.ticket.depositAmount,
    laborCost: item.ticket.laborCost,
    bonusAmount: item.ticket.bonusAmount,
    note: item.ticket.note,
    createdAt: item.ticket.createdAt,
    updatedAt: item.ticket.updatedAt,
    isPaid: item.ticket.isPaid,
    cloudSyncTimestamp: syncTimestamp,
    isDeleted: item.ticket.isDeleted,
    entries: item.sortedEntries.map((entry) => ({
      id: entry.id,
      ticketId: item.ticket.id,
      bagIndex: entry.bagIndex,
      weight: entry.weight,
      timestamp: entry.timestamp,
    })),
  };
}

export function fromCloudTicketDocument(
  doc: CloudTicketDocument,
  syncTimestamp: number
): TicketWithEntries {
  const ticket: WeighingTicket = {
    id: doc.id,
    userId: doc.userId,
    title: doc.title,
    customerName: doc.customerName,
    customerPhone: doc.customerPhone ?? '',
    address: doc.address ?? '',
    commodityType: doc.commodityType || 'Lúa',
    variety: doc.variety ?? '',
    unitPrice: Number(doc.unitPrice) || 0,
    tarePerBag: Number(doc.tarePerBag) || 0,
    moisturePercent: Number(doc.moisturePercent) || 0,
    depositAmount: Number(doc.depositAmount) || 0,
    laborCost: Number(doc.laborCost) || 0,
    bonusAmount: Number(doc.bonusAmount) || 0,
    note: doc.note ?? '',
    createdAt: Number(doc.createdAt) || syncTimestamp,
    updatedAt: Number(doc.updatedAt) || syncTimestamp,
    isPaid: Boolean(doc.isPaid),
    isSynced: true,
    cloudSyncTimestamp: syncTimestamp,
    isDeleted: Boolean(doc.isDeleted),
  };

  const entries: WeighEntry[] = Array.isArray(doc.entries)
    ? doc.entries.map((entry, idx) => ({
        id: entry.id || `${doc.id}_entry_${idx + 1}`,
        ticketId: doc.id,
        bagIndex: Number(entry.bagIndex) || idx + 1,
        weight: Number(entry.weight) || 0,
        timestamp: Number(entry.timestamp) || syncTimestamp,
      }))
    : [];

  return buildTicketWithEntries(ticket, entries);
}

/**
 * Bidirectional LWW (Last-Write-Wins) reconciliation between local SQLite tickets
 * (including soft-delete tombstones) and Firestore cloud documents.
 */
export function mergeLocalAndCloudTickets(
  localItems: readonly TicketWithEntries[],
  cloudDocs: readonly CloudTicketDocument[],
  userId: string,
  now = Date.now()
): MergeResult {
  const localById = new Map<string, TicketWithEntries>();
  for (const item of localItems) {
    localById.set(item.ticket.id, item);
  }

  const cloudById = new Map<string, CloudTicketDocument>();
  for (const doc of cloudDocs) {
    cloudById.set(doc.id, doc);
  }

  const toUpsertLocal: TicketWithEntries[] = [];
  const toDeleteLocalIds: string[] = [];
  const toPushCloud: CloudTicketDocument[] = [];

  // 1. Inspect every cloud document
  for (const cloudDoc of cloudDocs) {
    const localItem = localById.get(cloudDoc.id);

    if (!localItem) {
      if (!cloudDoc.isDeleted) {
        toUpsertLocal.push(fromCloudTicketDocument(cloudDoc, now));
      }
      continue;
    }

    if (cloudDoc.updatedAt > localItem.ticket.updatedAt) {
      if (cloudDoc.isDeleted) {
        toDeleteLocalIds.push(cloudDoc.id);
      } else {
        toUpsertLocal.push(fromCloudTicketDocument(cloudDoc, now));
      }
    } else if (
      localItem.ticket.updatedAt > cloudDoc.updatedAt ||
      !localItem.ticket.isSynced
    ) {
      toPushCloud.push(toCloudTicketDocument(localItem, userId, now));
    }
  }

  // 2. Inspect local tickets that don't exist in cloud yet
  for (const localItem of localItems) {
    if (!cloudById.has(localItem.ticket.id)) {
      if (!localItem.ticket.isDeleted) {
        toPushCloud.push(toCloudTicketDocument(localItem, userId, now));
      }
    }
  }

  return {
    toUpsertLocal,
    toDeleteLocalIds,
    toPushCloud,
  };
}
