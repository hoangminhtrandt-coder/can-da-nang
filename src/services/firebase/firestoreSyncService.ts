import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseServices } from '@/services/firebase/config';
import {
  mergeLocalAndCloudTickets,
  type CloudTicketDocument,
} from '@/services/firebase/mergeSync';
import type { SqliteWeighingRepository } from '@/services/local/sqliteRepository';
import type { CloudUserProfile } from '@/types/weighing';

export interface CloudSyncReport {
  pushedCount: number;
  pulledCount: number;
  deletedCount: number;
  syncTimestamp: number;
}

const FIRESTORE_BATCH_LIMIT = 400;

export async function syncWithFirestore(
  user: CloudUserProfile,
  repository: SqliteWeighingRepository,
  onProgress?: (message: string, progress: number) => void
): Promise<CloudSyncReport> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error(
      'Chưa cấu hình Firebase (.env). Vui lòng thêm thông số dự án Firebase.'
    );
  }

  const { db } = services;
  const now = Date.now();

  onProgress?.('Đang kết nối Cloud Firestore...', 0.15);
  const localTickets = await repository.getAllTicketsWithEntries(true);

  onProgress?.('Đang tải dữ liệu đối chiếu từ Firestore...', 0.35);
  const ticketsColRef = collection(db, 'users', user.uid, 'tickets');
  const snapshot = await getDocs(ticketsColRef);
  const cloudDocs = snapshot.docs.map(
    (d) => ({ ...d.data(), id: d.id }) as CloudTicketDocument
  );

  onProgress?.('Đang hợp nhất dữ liệu giữa máy và đám mây...', 0.55);
  const mergeResult = mergeLocalAndCloudTickets(
    localTickets,
    cloudDocs,
    user.uid,
    now
  );

  // 1. Apply remote changes locally
  for (const item of mergeResult.toUpsertLocal) {
    await repository.upsertTicketWithEntries(item);
  }
  for (const deletedId of mergeResult.toDeleteLocalIds) {
    await repository.hardDeleteTicket(deletedId);
  }

  // 2. Push local changes to Firestore in safe batches
  if (mergeResult.toPushCloud.length > 0) {
    onProgress?.(
      `Đang tải ${mergeResult.toPushCloud.length} phiếu cân lên Firestore...`,
      0.75
    );
    for (let i = 0; i < mergeResult.toPushCloud.length; i += FIRESTORE_BATCH_LIMIT) {
      const slice = mergeResult.toPushCloud.slice(i, i + FIRESTORE_BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const payload of slice) {
        const ticketRef = doc(db, 'users', user.uid, 'tickets', payload.id);
        batch.set(ticketRef, payload, { merge: true });
      }
      await batch.commit();
    }

    for (const payload of mergeResult.toPushCloud) {
      if (payload.isDeleted) {
        await repository.hardDeleteTicket(payload.id);
      } else {
        await repository.markTicketSynced(payload.id, user.uid, now);
      }
    }
  }

  // 3. Clean up any already-synced tombstones locally
  for (const item of localTickets) {
    if (item.ticket.isDeleted && item.ticket.isSynced) {
      await repository.hardDeleteTicket(item.ticket.id);
    }
  }

  // 4. Update user metadata document
  onProgress?.('Đang cập nhật trạng thái tài khoản...', 0.92);
  await setDoc(
    doc(db, 'users', user.uid),
    {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      lastSyncTime: now,
      updatedAt: now,
    },
    { merge: true }
  );

  onProgress?.('Hoàn tất đồng bộ Firestore!', 1.0);
  return {
    pushedCount: mergeResult.toPushCloud.length,
    pulledCount: mergeResult.toUpsertLocal.length,
    deletedCount: mergeResult.toDeleteLocalIds.length,
    syncTimestamp: now,
  };
}

export function subscribeFirestoreTickets(
  uid: string,
  onRemoteUpdate: () => void
): () => void {
  const services = getFirebaseServices();
  if (!services) return () => {};
  let isFirstSnapshot = true;
  const ticketsColRef = collection(services.db, 'users', uid, 'tickets');
  return onSnapshot(
    ticketsColRef,
    () => {
      if (isFirstSnapshot) {
        isFirstSnapshot = false;
        return;
      }
      onRemoteUpdate();
    },
    () => {
      // Offline / transient network errors are handled silently; SQLite remains source of truth
    }
  );
}
