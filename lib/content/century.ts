const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

/** First year written in a timeline year ("1690–1737" → 1690, "XIV век" → 1350). */
export function firstYear(year: number | string): number {
  const m = String(year).match(/\d{3,4}/);
  if (m) return Number(m[0]);
  const roman = String(year).match(/^([IVXL]+)/);
  const i = roman ? ROMAN.indexOf(roman[1]) : -1;
  return i > 0 ? (i - 1) * 100 + 50 : 0;
}

export function centuryOf(year: number | string): { n: number; label: string } {
  const n = Math.floor((firstYear(year) - 1) / 100) + 1;
  return { n, label: `${ROMAN[n] ?? n}. век` };
}
