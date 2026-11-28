import {
  buildTicketWithEntries,
  calculateTicketTotals,
  getCommodityCategory,
  type WeighEntry,
  type WeighingTicket,
} from '@/types/weighing';
import { buildTicketCsvContent } from '@/utils/csvContent';
import { CurrencyUtils } from '@/utils/currency';
import { numberToVietnameseWords } from '@/utils/numberToVietnameseWords';
import { buildTicketPrintHtml } from '@/utils/pdfHtmlTemplate';

function makeSampleTicket(overrides: Partial<WeighingTicket> = {}): WeighingTicket {
  return {
    id: 'tkt_test_1',
    userId: null,
    title: 'Cân lúa vụ Đông Xuân',
    customerName: 'Nguyễn Văn An',
    customerPhone: '0912345678',
    address: 'Đồng Tháp',
    commodityType: 'Lúa',
    variety: 'ST25',
    unitPrice: 8500,
    tarePerBag: 0.8,
    moisturePercent: 0,
    depositAmount: 500000,
    laborCost: 150000,
    bonusAmount: 0,
    note: '',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    isPaid: false,
    isSynced: false,
    cloudSyncTimestamp: 0,
    isDeleted: false,
    ...overrides,
  };
}

describe('Weighing calculations', () => {
  test('computes gross, tare, net, raw value, and final payment accurately', () => {
    const ticket = makeSampleTicket();
    const entries: WeighEntry[] = [50.5, 51.0, 49.8, 50.2, 52.0].map((w, idx) => ({
      id: `bag_${idx + 1}`,
      ticketId: ticket.id,
      bagIndex: idx + 1,
      weight: w,
      timestamp: 1700000000000 + idx,
    }));

    const totals = calculateTicketTotals(ticket, entries);
    expect(totals.bagCount).toBe(5);
    expect(totals.grossWeight).toBeCloseTo(253.5, 4);
    expect(totals.totalTareWeight).toBeCloseTo(4.0, 4);
    expect(totals.netWeight).toBeCloseTo(249.5, 4);
    expect(totals.rawGoodsValue).toBeCloseTo(2120750, 2);
    expect(totals.finalPaymentAmount).toBeCloseTo(1470750, 2);
  });

  test('applies moisture deduction and bonus, clamping payment at 0', () => {
    const ticket = makeSampleTicket({
      unitPrice: 10000,
      tarePerBag: 1.0,
      moisturePercent: 10,
      depositAmount: 100000,
      laborCost: 50000,
      bonusAmount: 25000,
    });
    const entries: WeighEntry[] = [
      { id: 'b1', ticketId: ticket.id, bagIndex: 1, weight: 51, timestamp: 1 },
    ];
    const totals = calculateTicketTotals(ticket, entries);
    // Gross 51 - Tare 1 = 50; Moisture 10% of 50 = 5 -> Net 45 kg -> 450,000
    // Final = 450,000 - 100,000 - 50,000 + 25,000 = 325,000
    expect(totals.netWeight).toBeCloseTo(45, 4);
    expect(totals.finalPaymentAmount).toBeCloseTo(325000, 2);

    const heavilyDeposited = makeSampleTicket({ depositAmount: 99999999 });
    const clamped = calculateTicketTotals(heavilyDeposited, entries);
    expect(clamped.finalPaymentAmount).toBe(0);
  });

  test('resolves commodity categories cleanly', () => {
    expect(getCommodityCategory('Lúa').defaultTare).toBe(0.8);
    expect(getCommodityCategory('COFFEE_PEPPER').displayName).toBe('Cà phê / Tiêu');
    expect(getCommodityCategory('Unknown').id).toBe('OTHER');
  });
});

describe('Vietnamese currency & formatting utilities', () => {
  test('converts numbers to Vietnamese currency words accurately', () => {
    expect(numberToVietnameseWords(0)).toBe('Không đồng');
    expect(numberToVietnameseWords(1470750)).toBe(
      'Một triệu bốn trăm bảy mươi nghìn bảy trăm năm mươi đồng'
    );
    expect(numberToVietnameseWords(2100005)).toBe(
      'Hai triệu một trăm nghìn không trăm lẻ năm đồng'
    );
    expect(numberToVietnameseWords(25000000)).toBe(
      'Hai mươi lăm triệu đồng'
    );
  });

  test('formats Vietnamese money and compact weights', () => {
    expect(CurrencyUtils.formatMoney(1500000)).toBe('1.500.000 đ');
    expect(CurrencyUtils.formatWeight(249.5)).toBe('249,5 kg');
    expect(CurrencyUtils.formatWeightCompact(1250)).toContain('Tấn');
    expect(CurrencyUtils.formatWeightCompact(250)).toContain('Tạ');
  });

  test('generates CSV and printable HTML receipts with 5-bag subtotals', () => {
    const ticket = makeSampleTicket();
    const entries: WeighEntry[] = [50, 50, 50, 50, 50].map((w, idx) => ({
      id: `b_${idx}`,
      ticketId: ticket.id,
      bagIndex: idx + 1,
      weight: w,
      timestamp: 1700000000000,
    }));
    const full = buildTicketWithEntries(ticket, entries);

    const csv = buildTicketCsvContent(full);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('TỔNG ĐỢT 1 (5 MÃ);250 kg');
    expect(csv).toContain('Nguyễn Văn An');

    const html = buildTicketPrintHtml(full);
    expect(html).toContain('TỔNG 5 MÃ (#1 - #5)');
    expect(html).toContain('CÂN ĐA NĂNG - Design by MinhDev');
  });
});
