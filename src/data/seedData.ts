import type { TicketWithEntries, WeighEntry, WeighingTicket } from '@/types/weighing';
import { buildTicketWithEntries } from '@/types/weighing';

export function buildInitialSampleTickets(now = Date.now()): TicketWithEntries[] {
  const ticket1Id = 'seed_ticket_rice_01';
  const ticket1: WeighingTicket = {
    id: ticket1Id,
    userId: null,
    title: 'Cân lúa vụ Đông Xuân',
    customerName: 'Nguyễn Văn An',
    customerPhone: '0912345678',
    address: 'Ấp Tân Thành, Huyện Tháp Mười, Đồng Tháp',
    commodityType: 'Lúa',
    variety: 'ST25',
    unitPrice: 8500,
    tarePerBag: 0.8,
    moisturePercent: 0,
    depositAmount: 500000,
    laborCost: 150000,
    bonusAmount: 0,
    note: 'Lúa hạt đẹp, giao tại ruộng',
    createdAt: now - 3600_000,
    updatedAt: now - 3600_000,
    isPaid: false,
    isSynced: false,
    cloudSyncTimestamp: 0,
    isDeleted: false,
  };
  const entries1: WeighEntry[] = [50.5, 51.0, 49.8, 50.2, 52.0].map((weight, idx) => ({
    id: `${ticket1Id}_bag_${idx + 1}`,
    ticketId: ticket1Id,
    bagIndex: idx + 1,
    weight,
    timestamp: now - 3600_000 + idx * 1000,
  }));

  const ticket2Id = 'seed_ticket_coffee_02';
  const ticket2: WeighingTicket = {
    id: ticket2Id,
    userId: null,
    title: 'Cân cà phê Robusta tươi',
    customerName: 'Trần Thị Mai',
    customerPhone: '0987654321',
    address: "Xã Đắk Wer, Đắk R'lấp, Đắk Nông",
    commodityType: 'Cà phê / Tiêu',
    variety: 'Robusta TR4',
    unitPrice: 12500,
    tarePerBag: 0.5,
    moisturePercent: 0,
    depositAmount: 1000000,
    laborCost: 200000,
    bonusAmount: 50000,
    note: 'Cà hái chín 95%, đã trừ cọc',
    createdAt: now - 7200_000,
    updatedAt: now - 7200_000,
    isPaid: true,
    isSynced: false,
    cloudSyncTimestamp: 0,
    isDeleted: false,
  };
  const entries2: WeighEntry[] = [60.5, 61.2, 59.8, 62.0].map((weight, idx) => ({
    id: `${ticket2Id}_bag_${idx + 1}`,
    ticketId: ticket2Id,
    bagIndex: idx + 1,
    weight,
    timestamp: now - 7200_000 + idx * 1000,
  }));

  return [
    buildTicketWithEntries(ticket1, entries1),
    buildTicketWithEntries(ticket2, entries2),
  ];
}
