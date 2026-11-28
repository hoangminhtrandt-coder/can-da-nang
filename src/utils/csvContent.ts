import type { TicketWithEntries, WeighEntry } from '@/types/weighing';
import { CurrencyUtils } from '@/utils/currency';
import { numberToVietnameseWords } from '@/utils/numberToVietnameseWords';

function sanitizeCsvField(value: string): string {
  return value.replace(/;/g, ',').replace(/\r?\n/g, ' ');
}

export function buildCsvFileName(data: TicketWithEntries): string {
  const sanitized = data.ticket.title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 40);
  return `PhieuCan_${sanitized || 'Phieu'}_${data.ticket.id.slice(-6)}.csv`;
}

export function buildTicketCsvContent(data: TicketWithEntries): string {
  const { ticket: t, sortedEntries } = data;
  const lines: string[] = [
    'CÂN ĐA NĂNG - Design by MinhDev',
    'PHIẾU CÂN NÔNG SẢN VÀ HÀNG HÓA',
    '',
    `Tiêu đề:;${sanitizeCsvField(t.title)}`,
    `Khách hàng:;${sanitizeCsvField(t.customerName)}`,
    `Điện thoại:;${sanitizeCsvField(t.customerPhone)}`,
    `Địa chỉ:;${sanitizeCsvField(t.address)}`,
    `Loại hàng:;${sanitizeCsvField(t.commodityType)}`,
    `Giống / Quy cách:;${sanitizeCsvField(t.variety)}`,
    `Ngày cân:;${CurrencyUtils.formatDate(t.createdAt)}`,
    `Đơn giá:;${CurrencyUtils.formatMoneyRaw(t.unitPrice)} đ/kg`,
    `Trừ bì:;${t.tarePerBag} kg/bao`,
    '',
    'STT;Mã bao;Khối lượng (kg);Thời gian',
  ];

  const groups: WeighEntry[][] = [];
  for (let i = 0; i < sortedEntries.length; i += 5) {
    groups.push(sortedEntries.slice(i, i + 5));
  }

  groups.forEach((group, gIndex) => {
    for (const entry of group) {
      lines.push(
        `${entry.bagIndex};Mã #${entry.bagIndex};${entry.weight};${CurrencyUtils.formatDate(entry.timestamp)}`
      );
    }
    const groupSum = group.reduce((sum, item) => sum + item.weight, 0);
    lines.push(`;==> TỔNG ĐỢT ${gIndex + 1} (${group.length} MÃ);${groupSum} kg;`);
  });

  lines.push('');
  lines.push('TỔNG KẾT');
  lines.push(`Tổng số bao:;${data.bagCount} bao`);
  lines.push(`Tổng khối lượng thô:;${data.grossWeight} kg`);
  lines.push(`Tổng trừ bì:;${data.totalTareWeight} kg`);
  lines.push(`Khối lượng tịnh thực tế:;${data.netWeight} kg`);
  lines.push(`Thành tiền hàng:;${CurrencyUtils.formatMoneyRaw(data.rawGoodsValue)} đ`);
  lines.push(`Tiền đã cọc:;${CurrencyUtils.formatMoneyRaw(t.depositAmount)} đ`);
  lines.push(`Tiền công / Bốc xếp:;${CurrencyUtils.formatMoneyRaw(t.laborCost)} đ`);
  lines.push(`Thưởng thêm:;${CurrencyUtils.formatMoneyRaw(t.bonusAmount)} đ`);
  lines.push(`Thực thanh toán:;${CurrencyUtils.formatMoneyRaw(data.finalPaymentAmount)} đ`);
  lines.push(`Bằng chữ:;"${numberToVietnameseWords(data.finalPaymentAmount)}"`);
  lines.push(`Trạng thái:;${t.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}`);

  return '\uFEFF' + lines.join('\r\n');
}
