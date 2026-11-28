import * as SQLite from 'expo-sqlite';
import { buildInitialSampleTickets } from '@/data/seedData';
import type { TicketWithEntries, WeighEntry, WeighingTicket } from '@/types/weighing';
import { buildTicketWithEntries } from '@/types/weighing';
import { generateId } from '@/utils/id';

interface TicketRow {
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
  isPaid: number;
  isSynced: number;
  cloudSyncTimestamp: number;
  isDeleted: number;
}

interface EntryRow {
  id: string;
  ticketId: string;
  bagIndex: number;
  weight: number;
  timestamp: number;
}

function rowToTicket(row: TicketRow): WeighingTicket {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    address: row.address,
    commodityType: row.commodityType,
    variety: row.variety,
    unitPrice: row.unitPrice,
    tarePerBag: row.tarePerBag,
    moisturePercent: row.moisturePercent,
    depositAmount: row.depositAmount,
    laborCost: row.laborCost,
    bonusAmount: row.bonusAmount,
    note: row.note,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    isPaid: row.isPaid === 1,
    isSynced: row.isSynced === 1,
    cloudSyncTimestamp: row.cloudSyncTimestamp,
    isDeleted: row.isDeleted === 1,
  };
}

function rowToEntry(row: EntryRow): WeighEntry {
  return {
    id: row.id,
    ticketId: row.ticketId,
    bagIndex: row.bagIndex,
    weight: row.weight,
    timestamp: row.timestamp,
  };
}

export class SqliteWeighingRepository {
  private dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
  private initialized = false;

  private async getDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = SQLite.openDatabaseAsync('cannongsan_v2.db');
    }
    const db = await this.dbPromise;
    if (!this.initialized) {
      await db.execAsync(`
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS app_meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS weighing_tickets (
          id TEXT PRIMARY KEY NOT NULL,
          userId TEXT,
          title TEXT NOT NULL,
          customerName TEXT NOT NULL,
          customerPhone TEXT NOT NULL DEFAULT '',
          address TEXT NOT NULL DEFAULT '',
          commodityType TEXT NOT NULL DEFAULT 'Lúa',
          variety TEXT NOT NULL DEFAULT '',
          unitPrice REAL NOT NULL DEFAULT 0.0,
          tarePerBag REAL NOT NULL DEFAULT 0.8,
          moisturePercent REAL NOT NULL DEFAULT 0.0,
          depositAmount REAL NOT NULL DEFAULT 0.0,
          laborCost REAL NOT NULL DEFAULT 0.0,
          bonusAmount REAL NOT NULL DEFAULT 0.0,
          note TEXT NOT NULL DEFAULT '',
          createdAt INTEGER NOT NULL,
          updatedAt INTEGER NOT NULL,
          isPaid INTEGER NOT NULL DEFAULT 0,
          isSynced INTEGER NOT NULL DEFAULT 0,
          cloudSyncTimestamp INTEGER NOT NULL DEFAULT 0,
          isDeleted INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS weigh_entries (
          id TEXT PRIMARY KEY NOT NULL,
          ticketId TEXT NOT NULL,
          bagIndex INTEGER NOT NULL,
          weight REAL NOT NULL,
          timestamp INTEGER NOT NULL,
          FOREIGN KEY (ticketId) REFERENCES weighing_tickets(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_entries_ticket ON weigh_entries(ticketId, bagIndex);
      `);
      this.initialized = true;
    }
    return db;
  }

  async seedInitialDataIfEmpty(): Promise<void> {
    const db = await this.getDb();
    const meta = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_meta WHERE key = ?',
      ['has_ever_seeded_v1']
    );
    if (meta?.value === '1') {
      return;
    }

    await db.runAsync(
      'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
      ['has_ever_seeded_v1', '1']
    );

    const existing = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM weighing_tickets'
    );
    if ((existing?.cnt ?? 0) > 0) {
      return;
    }

    const samples = buildInitialSampleTickets();
    for (const item of samples) {
      await this.upsertTicketWithEntries(item);
    }
  }

  private async markSeededFlag(db: SQLite.SQLiteDatabase): Promise<void> {
    await db.runAsync(
      'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
      ['has_ever_seeded_v1', '1']
    );
  }

  async getAllTicketsWithEntries(includeDeleted = false): Promise<TicketWithEntries[]> {
    const db = await this.getDb();
    const ticketRows = await db.getAllAsync<TicketRow>(
      includeDeleted
        ? 'SELECT * FROM weighing_tickets ORDER BY createdAt DESC'
        : 'SELECT * FROM weighing_tickets WHERE isDeleted = 0 ORDER BY createdAt DESC'
    );
    const entryRows = await db.getAllAsync<EntryRow>(
      'SELECT * FROM weigh_entries ORDER BY bagIndex ASC'
    );

    const entriesByTicket = new Map<string, WeighEntry[]>();
    for (const row of entryRows) {
      const entry = rowToEntry(row);
      const bucket = entriesByTicket.get(entry.ticketId);
      if (bucket) {
        bucket.push(entry);
      } else {
        entriesByTicket.set(entry.ticketId, [entry]);
      }
    }

    return ticketRows.map((row) => {
      const ticket = rowToTicket(row);
      const entries = entriesByTicket.get(ticket.id) ?? [];
      return buildTicketWithEntries(ticket, entries);
    });
  }

  async getTicketOnce(ticketId: string): Promise<TicketWithEntries | null> {
    const db = await this.getDb();
    const row = await db.getFirstAsync<TicketRow>(
      'SELECT * FROM weighing_tickets WHERE id = ? AND isDeleted = 0',
      [ticketId]
    );
    if (!row) return null;
    const entryRows = await db.getAllAsync<EntryRow>(
      'SELECT * FROM weigh_entries WHERE ticketId = ? ORDER BY bagIndex ASC',
      [ticketId]
    );
    return buildTicketWithEntries(rowToTicket(row), entryRows.map(rowToEntry));
  }

  async insertTicket(ticket: WeighingTicket): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `INSERT INTO weighing_tickets (
        id, userId, title, customerName, customerPhone, address,
        commodityType, variety, unitPrice, tarePerBag, moisturePercent,
        depositAmount, laborCost, bonusAmount, note,
        createdAt, updatedAt, isPaid, isSynced, cloudSyncTimestamp, isDeleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ticket.id,
        ticket.userId,
        ticket.title,
        ticket.customerName,
        ticket.customerPhone,
        ticket.address,
        ticket.commodityType,
        ticket.variety,
        ticket.unitPrice,
        ticket.tarePerBag,
        ticket.moisturePercent,
        ticket.depositAmount,
        ticket.laborCost,
        ticket.bonusAmount,
        ticket.note,
        ticket.createdAt,
        ticket.updatedAt,
        ticket.isPaid ? 1 : 0,
        ticket.isSynced ? 1 : 0,
        ticket.cloudSyncTimestamp,
        ticket.isDeleted ? 1 : 0,
      ]
    );
  }

  async updateTicket(ticket: WeighingTicket): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `UPDATE weighing_tickets SET
        userId = ?, title = ?, customerName = ?, customerPhone = ?, address = ?,
        commodityType = ?, variety = ?, unitPrice = ?, tarePerBag = ?, moisturePercent = ?,
        depositAmount = ?, laborCost = ?, bonusAmount = ?, note = ?,
        updatedAt = ?, isPaid = ?, isSynced = ?, cloudSyncTimestamp = ?, isDeleted = ?
       WHERE id = ?`,
      [
        ticket.userId,
        ticket.title,
        ticket.customerName,
        ticket.customerPhone,
        ticket.address,
        ticket.commodityType,
        ticket.variety,
        ticket.unitPrice,
        ticket.tarePerBag,
        ticket.moisturePercent,
        ticket.depositAmount,
        ticket.laborCost,
        ticket.bonusAmount,
        ticket.note,
        ticket.updatedAt,
        ticket.isPaid ? 1 : 0,
        ticket.isSynced ? 1 : 0,
        ticket.cloudSyncTimestamp,
        ticket.isDeleted ? 1 : 0,
        ticket.id,
      ]
    );
  }

  async upsertTicketWithEntries(item: TicketWithEntries): Promise<void> {
    const db = await this.getDb();
    const t = item.ticket;
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        `INSERT OR REPLACE INTO weighing_tickets (
          id, userId, title, customerName, customerPhone, address,
          commodityType, variety, unitPrice, tarePerBag, moisturePercent,
          depositAmount, laborCost, bonusAmount, note,
          createdAt, updatedAt, isPaid, isSynced, cloudSyncTimestamp, isDeleted
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id,
          t.userId,
          t.title,
          t.customerName,
          t.customerPhone,
          t.address,
          t.commodityType,
          t.variety,
          t.unitPrice,
          t.tarePerBag,
          t.moisturePercent,
          t.depositAmount,
          t.laborCost,
          t.bonusAmount,
          t.note,
          t.createdAt,
          t.updatedAt,
          t.isPaid ? 1 : 0,
          t.isSynced ? 1 : 0,
          t.cloudSyncTimestamp,
          t.isDeleted ? 1 : 0,
        ]
      );
      await txn.runAsync('DELETE FROM weigh_entries WHERE ticketId = ?', [t.id]);
      for (const entry of item.sortedEntries) {
        await txn.runAsync(
          'INSERT INTO weigh_entries (id, ticketId, bagIndex, weight, timestamp) VALUES (?, ?, ?, ?, ?)',
          [entry.id, t.id, entry.bagIndex, entry.weight, entry.timestamp]
        );
      }
    });
  }

  async softDeleteTicket(ticketId: string): Promise<void> {
    const db = await this.getDb();
    await this.markSeededFlag(db);
    const now = Date.now();
    await db.runAsync(
      'UPDATE weighing_tickets SET isDeleted = 1, isSynced = 0, updatedAt = ? WHERE id = ?',
      [now, ticketId]
    );
  }

  async hardDeleteTicket(ticketId: string): Promise<void> {
    const db = await this.getDb();
    await this.markSeededFlag(db);
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync('DELETE FROM weigh_entries WHERE ticketId = ?', [ticketId]);
      await txn.runAsync('DELETE FROM weighing_tickets WHERE id = ?', [ticketId]);
    });
  }

  async deleteAllTicketsPermanently(): Promise<void> {
    const db = await this.getDb();
    await this.markSeededFlag(db);
    const now = Date.now();
    // Soft-delete synced cloud tickets so deletion propagates to Firestore; hard-delete local-only tickets
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        'DELETE FROM weigh_entries WHERE ticketId IN (SELECT id FROM weighing_tickets WHERE cloudSyncTimestamp = 0)'
      );
      await txn.runAsync(
        'DELETE FROM weighing_tickets WHERE cloudSyncTimestamp = 0'
      );
      await txn.runAsync(
        'UPDATE weighing_tickets SET isDeleted = 1, isSynced = 0, updatedAt = ?',
        [now]
      );
    });
  }

  async addWeighEntry(ticketId: string, weight: number): Promise<WeighEntry> {
    const db = await this.getDb();
    const now = Date.now();
    let createdEntry: WeighEntry | null = null;

    await db.withExclusiveTransactionAsync(async (txn) => {
      const maxRow = await txn.getFirstAsync<{ maxIdx: number | null }>(
        'SELECT MAX(bagIndex) as maxIdx FROM weigh_entries WHERE ticketId = ?',
        [ticketId]
      );
      const nextBagIndex = (maxRow?.maxIdx ?? 0) + 1;
      const entry: WeighEntry = {
        id: generateId('bag'),
        ticketId,
        bagIndex: nextBagIndex,
        weight,
        timestamp: now,
      };
      await txn.runAsync(
        'INSERT INTO weigh_entries (id, ticketId, bagIndex, weight, timestamp) VALUES (?, ?, ?, ?, ?)',
        [entry.id, entry.ticketId, entry.bagIndex, entry.weight, entry.timestamp]
      );
      await txn.runAsync(
        'UPDATE weighing_tickets SET isSynced = 0, updatedAt = ? WHERE id = ?',
        [now, ticketId]
      );
      createdEntry = entry;
    });

    if (!createdEntry) {
      throw new Error('Không thể lưu mã cân mới');
    }
    return createdEntry;
  }

  async undoLastEntry(ticketId: string): Promise<WeighEntry | null> {
    const db = await this.getDb();
    const last = await db.getFirstAsync<EntryRow>(
      'SELECT * FROM weigh_entries WHERE ticketId = ? ORDER BY bagIndex DESC LIMIT 1',
      [ticketId]
    );
    if (!last) return null;
    await this.deleteEntry(rowToEntry(last));
    return rowToEntry(last);
  }

  async updateEntry(entry: WeighEntry): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        'UPDATE weigh_entries SET weight = ?, timestamp = ? WHERE id = ?',
        [entry.weight, now, entry.id]
      );
      await txn.runAsync(
        'UPDATE weighing_tickets SET isSynced = 0, updatedAt = ? WHERE id = ?',
        [now, entry.ticketId]
      );
    });
  }

  async deleteEntry(entry: WeighEntry): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync('DELETE FROM weigh_entries WHERE id = ?', [entry.id]);
      // Re-index remaining entries cleanly so bagIndex remains sequential (#1, #2, #3...)
      const remaining = await txn.getAllAsync<EntryRow>(
        'SELECT * FROM weigh_entries WHERE ticketId = ? ORDER BY bagIndex ASC',
        [entry.ticketId]
      );
      for (let idx = 0; idx < remaining.length; idx++) {
        const row = remaining[idx]!;
        const targetIndex = idx + 1;
        if (row.bagIndex !== targetIndex) {
          await txn.runAsync('UPDATE weigh_entries SET bagIndex = ? WHERE id = ?', [
            targetIndex,
            row.id,
          ]);
        }
      }
      await txn.runAsync(
        'UPDATE weighing_tickets SET isSynced = 0, updatedAt = ? WHERE id = ?',
        [now, entry.ticketId]
      );
    });
  }

  async togglePaidStatus(ticketId: string, nextPaid: boolean): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.runAsync(
      'UPDATE weighing_tickets SET isPaid = ?, isSynced = 0, updatedAt = ? WHERE id = ?',
      [nextPaid ? 1 : 0, now, ticketId]
    );
  }

  async markTicketSynced(
    ticketId: string,
    userId: string,
    syncTimestamp: number
  ): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      'UPDATE weighing_tickets SET userId = ?, isSynced = 1, cloudSyncTimestamp = ? WHERE id = ?',
      [userId, syncTimestamp, ticketId]
    );
  }
}

export const weighingRepository = new SqliteWeighingRepository();
