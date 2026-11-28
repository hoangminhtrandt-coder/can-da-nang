import type { TicketWithEntries, WeighEntry } from '@/types/weighing';
import { CurrencyUtils } from '@/utils/currency';
import { numberToVietnameseWords } from '@/utils/numberToVietnameseWords';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function chunkIntoFives(entries: readonly WeighEntry[]): WeighEntry[][] {
  const groups: WeighEntry[][] = [];
  for (let i = 0; i < entries.length; i += 5) {
    groups.push(entries.slice(i, i + 5));
  }
  return groups;
}

export function buildTicketPrintHtml(data: TicketWithEntries): string {
  const { ticket: t, sortedEntries } = data;
  const groups = chunkIntoFives(sortedEntries);
  const amountWords = numberToVietnameseWords(data.finalPaymentAmount);

  const groupRowsHtml =
    groups.length === 0
      ? '<p style="color:#666;text-align:center;padding:12px 0;">Chưa có mã cân nào trong phiếu này.</p>'
      : groups
          .map((group) => {
            const firstBag = group[0]?.bagIndex ?? 0;
            const lastBag = group[group.length - 1]?.bagIndex ?? 0;
            const groupSum = group.reduce((sum, item) => sum + item.weight, 0);
            const isFull5 = group.length === 5;
            const cells = Array.from({ length: 5 }, (_, idx) => {
              const entry = group[idx];
              if (!entry) {
                return '<td class="bag-cell empty">-</td>';
              }
              return `<td class="bag-cell"><span class="bag-idx">#${entry.bagIndex}:</span> <strong>${entry.weight} kg</strong></td>`;
            }).join('');

            const subTitle = isFull5
              ? `👉 TỔNG 5 MÃ (#${firstBag} - #${lastBag}):`
              : `👉 TỔNG ${group.length} MÃ (#${firstBag} - #${lastBag}):`;

            return `
              <table class="group-table">
                <tr>${cells}</tr>
                <tr class="subtotal-row ${isFull5 ? 'full-group' : ''}">
                  <td colspan="4" class="subtotal-label">${subTitle}</td>
                  <td class="subtotal-val">${CurrencyUtils.formatWeight(groupSum)}</td>
                </tr>
              </table>
            `;
          })
          .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Phiếu cân - ${escapeHtml(t.title)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1f2937;
      margin: 0;
      padding: 16px;
      font-size: 13px;
      line-height: 1.4;
    }
    .header {
      border-bottom: 2px solid #1b5e20;
      padding-bottom: 8px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand { color: #1b5e20; font-size: 18px; font-weight: 800; margin: 0; }
    .subtitle { font-size: 13px; font-weight: 700; color: #374151; margin-top: 2px; }
    .status-badge {
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      background: ${t.isPaid ? '#d6f5d8' : '#fef3c7'};
      color: ${t.isPaid ? '#1b5e20' : '#b45309'};
    }
    .info-grid {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    .info-grid td {
      padding: 3px 6px;
      vertical-align: top;
      width: 50%;
    }
    .section-title {
      font-size: 13px;
      font-weight: 800;
      color: #1b5e20;
      margin: 10px 0 8px 0;
      text-transform: uppercase;
    }
    .group-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
      border: 1px solid #d1d5db;
    }
    .bag-cell {
      width: 20%;
      padding: 6px;
      border: 1px solid #e5e7eb;
      background: #f9fafb;
      text-align: center;
      font-size: 12px;
    }
    .bag-cell.empty { color: #9ca3af; }
    .bag-idx { color: #6b7280; font-size: 11px; }
    .subtotal-row td {
      background: #fef3c7;
      padding: 5px 8px;
      font-weight: 700;
      font-size: 12px;
    }
    .subtotal-row.full-group td {
      background: #dcfce7;
      color: #166534;
    }
    .subtotal-val { text-align: right; font-weight: 800; }
    .summary-box {
      border: 1.5px solid #1b5e20;
      border-radius: 8px;
      padding: 12px 14px;
      background: #f4fbf4;
      margin-top: 12px;
    }
    .summary-table { width: 100%; border-collapse: collapse; }
    .summary-table td { padding: 3px 0; }
    .summary-table td.val { text-align: right; font-weight: 600; }
    .total-line td {
      border-top: 1.5px solid #86efac;
      padding-top: 8px;
      margin-top: 6px;
      font-size: 16px;
      font-weight: 800;
    }
    .total-money { color: #b45309; font-size: 18px; }
    .words { margin-top: 6px; font-weight: 700; color: #1b5e20; }
    .signatures {
      width: 100%;
      margin-top: 24px;
      text-align: center;
    }
    .signatures td { width: 50%; vertical-align: top; }
    .sig-hint { font-size: 11px; color: #6b7280; }
    .footer {
      margin-top: 40px;
      border-top: 1px solid #e5e7eb;
      padding-top: 6px;
      font-size: 10px;
      color: #6b7280;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">CÂN ĐA NĂNG - Design by MinhDev</div>
      <div class="subtitle">PHIẾU CÂN NÔNG SẢN &amp; HÀNG HÓA</div>
    </div>
    <div class="status-badge">${t.isPaid ? 'ĐÃ THANH TOÁN' : 'CHƯA THANH TOÁN'}</div>
  </div>

  <table class="info-grid">
    <tr>
      <td><strong>Phiếu cân:</strong> ${escapeHtml(t.title)}</td>
      <td><strong>Ngày lập:</strong> ${escapeHtml(CurrencyUtils.formatDate(t.createdAt))}</td>
    </tr>
    <tr>
      <td><strong>Khách hàng:</strong> ${escapeHtml(t.customerName)}</td>
      <td><strong>Điện thoại:</strong> ${escapeHtml(t.customerPhone || '—')}</td>
    </tr>
    <tr>
      <td><strong>Hàng hóa:</strong> ${escapeHtml(t.commodityType)}${t.variety ? ` (${escapeHtml(t.variety)})` : ''}</td>
      <td><strong>Đơn giá:</strong> ${escapeHtml(CurrencyUtils.formatMoney(t.unitPrice))} / kg</td>
    </tr>
    <tr>
      <td><strong>Địa chỉ:</strong> ${escapeHtml(t.address || '—')}</td>
      <td><strong>Mức trừ bì:</strong> ${t.tarePerBag} kg / bao</td>
    </tr>
    ${t.note ? `<tr><td colspan="2"><strong>Ghi chú:</strong> ${escapeHtml(t.note)}</td></tr>` : ''}
  </table>

  <div class="section-title">Bảng kê chi tiết các mã cân (Tổng số: ${data.bagCount} mã)</div>
  ${groupRowsHtml}

  <div class="summary-box">
    <div class="section-title" style="margin-top:0;">Tổng kết tính tiền thanh toán</div>
    <table class="summary-table">
      <tr>
        <td>1. Tổng khối lượng thô:</td>
        <td class="val">${escapeHtml(CurrencyUtils.formatWeight(data.grossWeight))}</td>
      </tr>
      <tr>
        <td>2. Tổng trừ bì (${data.bagCount} bao × ${t.tarePerBag} kg):</td>
        <td class="val">- ${escapeHtml(CurrencyUtils.formatWeight(data.totalTareWeight))}</td>
      </tr>
      ${
        t.moisturePercent > 0
          ? `<tr><td>Trừ độ ẩm (${t.moisturePercent}%):</td><td class="val">- ${escapeHtml(CurrencyUtils.formatWeight(data.moistureDeductionWeight))}</td></tr>`
          : ''
      }
      <tr>
        <td><strong>3. Khối lượng tịnh thực tế:</strong></td>
        <td class="val"><strong>${escapeHtml(CurrencyUtils.formatWeight(data.netWeight))}</strong></td>
      </tr>
      <tr>
        <td>4. Thành tiền hàng (${escapeHtml(CurrencyUtils.formatMoneyRaw(t.unitPrice))} đ/kg):</td>
        <td class="val">${escapeHtml(CurrencyUtils.formatMoney(data.rawGoodsValue))}</td>
      </tr>
      ${
        t.depositAmount > 0
          ? `<tr><td>5. Trừ tiền đặt cọc trước:</td><td class="val">- ${escapeHtml(CurrencyUtils.formatMoney(t.depositAmount))}</td></tr>`
          : ''
      }
      ${
        t.laborCost > 0
          ? `<tr><td>6. Trừ tiền công bốc xếp:</td><td class="val">- ${escapeHtml(CurrencyUtils.formatMoney(t.laborCost))}</td></tr>`
          : ''
      }
      ${
        t.bonusAmount > 0
          ? `<tr><td>7. Cộng tiền thưởng thêm:</td><td class="val">+ ${escapeHtml(CurrencyUtils.formatMoney(t.bonusAmount))}</td></tr>`
          : ''
      }
      <tr class="total-line">
        <td>THỰC THANH TOÁN:</td>
        <td class="val total-money">${escapeHtml(CurrencyUtils.formatMoney(data.finalPaymentAmount))}</td>
      </tr>
    </table>
    <div class="words">Bằng chữ: ${escapeHtml(amountWords)}</div>
  </div>

  <table class="signatures">
    <tr>
      <td><strong>BÊN GIAO HÀNG / BÁN</strong><br /><span class="sig-hint">(Ký, ghi rõ họ tên)</span></td>
      <td><strong>BÊN NHẬN HÀNG / MUA</strong><br /><span class="sig-hint">(Ký, ghi rõ họ tên)</span></td>
    </tr>
  </table>

  <div class="footer">
    CÂN ĐA NĂNG - Design by MinhDev • Ứng dụng quản lý phiếu cân nông sản chuyên nghiệp
  </div>
</body>
</html>`;
}
