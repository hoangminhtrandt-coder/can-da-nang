const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'] as const;
const UNITS = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'] as const;

function readTriplet(num: number, hasHigher: boolean): string {
  const tram = Math.floor(num / 100);
  const chuc = Math.floor((num % 100) / 10);
  const donvi = num % 10;
  const parts: string[] = [];

  if (tram > 0 || hasHigher) {
    parts.push(`${DIGITS[tram]} trăm`);
  }

  if (chuc > 0) {
    if (chuc === 1) {
      parts.push('mười');
    } else {
      parts.push(`${DIGITS[chuc]} mươi`);
    }
  } else if ((tram > 0 || hasHigher) && donvi > 0) {
    parts.push('lẻ');
  }

  if (donvi > 0) {
    if (donvi === 1 && chuc > 1) {
      parts.push('mốt');
    } else if (donvi === 5 && chuc > 0) {
      parts.push('lăm');
    } else {
      parts.push(DIGITS[donvi]!);
    }
  }

  return parts.join(' ').trim();
}

export function numberToVietnameseWords(amount: number): string {
  if (!Number.isFinite(amount)) return 'Không đồng';
  const longVal = Math.trunc(amount);
  if (longVal === 0) return 'Không đồng';
  if (longVal < 0) return `Âm ${numberToVietnameseWords(-longVal)}`;

  let n = longVal;
  let unitIndex = 0;
  const parts: string[] = [];

  while (n > 0) {
    const triplet = n % 1000;
    if (triplet > 0) {
      const tripletStr = readTriplet(triplet, n >= 1000);
      const unit = UNITS[unitIndex] ?? '';
      parts.unshift(unit ? `${tripletStr} ${unit}` : tripletStr);
    }
    n = Math.floor(n / 1000);
    unitIndex++;
  }

  const joined = parts.join(' ').replace(/\s+/g, ' ').trim();
  const capitalized =
    joined.length > 0 ? joined.charAt(0).toUpperCase() + joined.slice(1) : joined;
  return `${capitalized} đồng`;
}
