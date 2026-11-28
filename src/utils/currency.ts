function formatNumberVi(value: number, maxFractionDigits: number, minFractionDigits = 0): string {
  if (!Number.isFinite(value)) return '0';
  const factor = Math.pow(10, maxFractionDigits);
  const rounded = Math.round(value * factor) / factor;
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);

  const fixed = abs.toFixed(maxFractionDigits);
  const [rawInt = '0', rawDec = ''] = fixed.split('.');

  const intWithDots = rawInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  let dec = rawDec.replace(/0+$/, '');
  if (dec.length < minFractionDigits) {
    dec = dec.padEnd(minFractionDigits, '0');
  }

  const sign = isNegative ? '-' : '';
  return dec.length > 0 ? `${sign}${intWithDots},${dec}` : `${sign}${intWithDots}`;
}

export const CurrencyUtils = {
  formatMoney(amount: number): string {
    return `${formatNumberVi(Math.round(amount), 0)} đ`;
  },

  formatMoneyRaw(amount: number): string {
    return formatNumberVi(Math.round(amount), 0);
  },

  formatWeight(kg: number): string {
    return `${formatNumberVi(kg, 2)} kg`;
  },

  formatWeightRaw(kg: number): string {
    return formatNumberVi(kg, 2);
  },

  formatWeightPrecise(kg: number): string {
    return `${formatNumberVi(kg, 1, 1)} kg`;
  },

  formatWeightCompact(kg: number): string {
    if (kg >= 1000) {
      return `${formatNumberVi(kg / 1000, 2)} Tấn (${formatNumberVi(kg, 2)} kg)`;
    }
    if (kg >= 100) {
      return `${formatNumberVi(kg / 100, 2)} Tạ (${formatNumberVi(kg, 2)} kg)`;
    }
    return `${formatNumberVi(kg, 2)} kg`;
  },

  formatDate(timestamp: number): string {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  formatDateOnly(timestamp: number): string {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  },
};
