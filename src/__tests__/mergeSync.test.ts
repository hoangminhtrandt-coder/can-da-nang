import {
  mergeLocalAndCloudTickets,
  toCloudTicketDocument,
  type CloudTicketDocument,
} from '@/services/firebase/mergeSync';
import { buildTicketWithEntries, type WeighingTicket } from '@/types/weighing';

function createTicket(
  id: string,
  updatedAt: number,
  overrides: Partial<WeighingTicket> = {}
) {
  const base: WeighingTicket = {
    id,
    userId: 'uid_1',
    title: `Phiếu ${id}`,
    customerName: 'Bác Ba',
    customerPhone: '',
    address: '',
    commodityType: 'Lúa',
    variety: 'ST25',
    unitPrice: 8500,
    tarePerBag: 0.8,
    moisturePercent: 0,
    depositAmount: 0,
    laborCost: 0,
    bonusAmount: 0,
    note: '',
    createdAt: 1000,
    updatedAt,
    isPaid: false,
    isSynced: false,
    cloudSyncTimestamp: 0,
    isDeleted: false,
    ...overrides,
  };
  return buildTicketWithEntries(base, [
    { id: `${id}_b1`, ticketId: id, bagIndex: 1, weight: 50, timestamp: 1000 },
  ]);
}

describe('Firestore bidirectional LWW sync reconciliation', () => {
  test('pushes unsynced local tickets and pulls missing cloud tickets', () => {
    const localOnly = createTicket('local_1', 2000, { isSynced: false });
    const cloudOnlyItem = createTicket('cloud_1', 3000, { isSynced: true });
    const cloudDocs: CloudTicketDocument[] = [
      toCloudTicketDocument(cloudOnlyItem, 'uid_1', 3000),
    ];

    const result = mergeLocalAndCloudTickets(
      [localOnly],
      cloudDocs,
      'uid_1',
      5000
    );

    expect(result.toPushCloud.map((d) => d.id)).toEqual(['local_1']);
    expect(result.toUpsertLocal.map((d) => d.ticket.id)).toEqual(['cloud_1']);
    expect(result.toDeleteLocalIds).toEqual([]);
  });

  test('resolves updates by newest updatedAt timestamp and honors tombstones', () => {
    const localNewer = createTicket('t1', 5000, {
      title: 'Local Updated',
      isSynced: false,
    });
    const localOlder = createTicket('t2', 2000, {
      title: 'Local Stale',
      isSynced: true,
    });
    const localToDelete = createTicket('t3', 1500, { isSynced: true });

    const cloudDocs: CloudTicketDocument[] = [
      toCloudTicketDocument(
        createTicket('t1', 3000, { title: 'Cloud Stale' }),
        'uid_1',
        3000
      ),
      toCloudTicketDocument(
        createTicket('t2', 6000, { title: 'Cloud Newer' }),
        'uid_1',
        6000
      ),
      toCloudTicketDocument(
        createTicket('t3', 4000, { isDeleted: true }),
        'uid_1',
        4000
      ),
    ];

    const result = mergeLocalAndCloudTickets(
      [localNewer, localOlder, localToDelete],
      cloudDocs,
      'uid_1',
      7000
    );

    expect(result.toPushCloud.map((d) => d.id)).toEqual(['t1']);
    expect(result.toUpsertLocal.map((d) => d.ticket.id)).toEqual(['t2']);
    expect(result.toUpsertLocal[0]?.ticket.title).toBe('Cloud Newer');
    expect(result.toDeleteLocalIds).toEqual(['t3']);
  });
});
