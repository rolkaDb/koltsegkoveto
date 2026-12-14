/**
 * Éves összesítő: egy év tételeiből havi bontás, kategóriák és átlag.
 *
 * Tiszta függvény, a Statisztika fül csak megjeleníti. Minden összeg
 * forintban, a beállított árfolyamokkal átváltva - ahogy a havi nézetben.
 */
import { BASE_CURRENCY, toBase, type Currency } from './money';
import type { Entry } from './types';

export type MonthTotal = { month: number; income: number; spent: number };

export type YearCategory = { name: string; sum: number; share: number };

export type YearSummary = {
  year: number;
  /** Mindig 12 elem, januártól decemberig. */
  months: MonthTotal[];
  income: number;
  spent: number;
  balance: number;
  /** A kiadások kategóriánként, csökkenő sorrendben. */
  byCategory: YearCategory[];
  /**
   * Hány hónappal osztunk az átlaghoz: lezárt évnél 12, a folyó évben az
   * eddig eltelt hónapok (a mostanival együtt), jövőbeli évnél 0.
   */
  monthsCounted: number;
  /** Átlagos havi kiadás, vagy `null`, ha nincs mivel osztani. */
  avgSpent: number | null;
  /** A legtöbb kiadású hónap; `null`, ha nem volt kiadás, vagy holtverseny van az élen. */
  topMonth: MonthTotal | null;
  /** Az előző év átlagos havi kiadása, ha abból az évből van tétel. */
  prevAvgSpent: number | null;
  hasData: boolean;
};

function monthsCountedFor(year: number, today: Date): number {
  if (year < today.getFullYear()) return 12;
  if (year > today.getFullYear()) return 0;
  return today.getMonth() + 1;
}

function totalsOf(
  entries: readonly Entry[],
  year: number,
  currencies: Currency[]
): { months: MonthTotal[]; categories: Map<string, number>; count: number } {
  const months: MonthTotal[] = Array.from({ length: 12 }, (_, month) => ({
    month,
    income: 0,
    spent: 0,
  }));
  const categories = new Map<string, number>();
  let count = 0;

  for (const e of entries) {
    const d = new Date(e.date);
    if (d.getFullYear() !== year) continue;
    count++;
    const value = toBase(e.amount, e.currency ?? BASE_CURRENCY, currencies);
    const slot = months[d.getMonth()];
    if (e.kind === 'income') {
      slot.income += value;
    } else {
      slot.spent += value;
      categories.set(e.category, (categories.get(e.category) ?? 0) + value);
    }
  }

  return { months, categories, count };
}

export function yearSummary(
  entries: readonly Entry[],
  year: number,
  currencies: Currency[],
  today: Date = new Date()
): YearSummary {
  const { months, categories, count } = totalsOf(entries, year, currencies);

  const income = months.reduce((sum, m) => sum + m.income, 0);
  const spent = months.reduce((sum, m) => sum + m.spent, 0);

  const byCategory = Array.from(categories, ([name, sum]) => ({
    name,
    sum,
    share: spent > 0 ? sum / spent : 0,
  })).sort((a, b) => b.sum - a.sum);

  const monthsCounted = monthsCountedFor(year, today);
  const avgSpent = monthsCounted > 0 ? spent / monthsCounted : null;

  // Holtversenynél nincs „legtöbbet költött hónap": egyenletes költésnél
  // (pl. csak a lakbér) félrevezető lenne az első ilyen hónapot kiemelni.
  const best = months.reduce<MonthTotal | null>(
    (top, m) => (m.spent > 0 && (top === null || m.spent > top.spent) ? m : top),
    null
  );
  const topMonth =
    best !== null && months.filter((m) => m.spent === best.spent).length === 1 ? best : null;

  // Az előző évet csak akkor vetjük össze, ha abból van adat - különben a
  // „100%-kal több, mint tavaly" félrevezető lenne egy új felhasználónál.
  const prev = totalsOf(entries, year - 1, currencies);
  const prevSpent = prev.months.reduce((sum, m) => sum + m.spent, 0);
  const prevCounted = monthsCountedFor(year - 1, today);
  const prevAvgSpent = prev.count > 0 && prevCounted > 0 ? prevSpent / prevCounted : null;

  return {
    year,
    months,
    income,
    spent,
    balance: income - spent,
    byCategory,
    monthsCounted,
    avgSpent,
    topMonth,
    prevAvgSpent,
    hasData: count > 0,
  };
}

/** Változás százalékban az előző értékhez képest, egészre kerekítve. */
export function changePercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
