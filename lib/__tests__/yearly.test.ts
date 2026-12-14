import { changePercent, yearSummary } from '../yearly';
import type { Entry } from '../types';

let seq = 0;
function e(date: string, amount: number, over: Partial<Entry> = {}): Entry {
  return {
    id: String(++seq),
    amount,
    category: 'Élelmiszer',
    note: '',
    date: `${date}T12:00:00.000Z`,
    kind: 'expense',
    ...over,
  };
}

const TODAY = new Date(2026, 11, 14, 12); // 2026. december 14.

const entries: Entry[] = [
  e('2026-01-10', 100000),
  e('2026-01-15', 20000, { category: 'Szórakozás' }),
  e('2026-03-02', 300000, { category: 'Utazás' }),
  e('2026-03-05', 500000, { kind: 'income', category: 'Fizetés' }),
  e('2026-12-01', 50, { currency: 'EUR', category: 'Étterem' }),
  e('2025-05-05', 120000),
  e('2024-02-02', 999999),
];

describe('yearSummary', () => {
  const s = yearSummary(entries, 2026, [{ code: 'EUR', rate: 400 }], TODAY);

  it('havi bontás 12 hónapra', () => {
    expect(s.months).toHaveLength(12);
    expect(s.months[0]).toEqual({ month: 0, income: 0, spent: 120000 });
    expect(s.months[2]).toEqual({ month: 2, income: 500000, spent: 300000 });
    expect(s.months[11].spent).toBe(20000); // 50 EUR × 400
  });

  it('éves összegek forintban', () => {
    expect(s.income).toBe(500000);
    expect(s.spent).toBe(440000);
    expect(s.balance).toBe(60000);
  });

  it('kategóriák csökkenő sorrendben, csak a kiadások', () => {
    expect(s.byCategory.map((c) => c.name)).toEqual(['Utazás', 'Élelmiszer', 'Szórakozás', 'Étterem']);
    expect(s.byCategory[0].share).toBeCloseTo(300000 / 440000);
  });

  it('a folyó évben az eltelt hónapokkal átlagol', () => {
    expect(s.monthsCounted).toBe(12);
    expect(s.avgSpent).toBeCloseTo(440000 / 12);
    const mid = yearSummary(entries, 2026, [], new Date(2026, 2, 20));
    expect(mid.monthsCounted).toBe(3);
  });

  it('a legdrágább hónap', () => {
    expect(s.topMonth?.month).toBe(2);
  });

  it('holtversenynél nincs legdrágább hónap', () => {
    const even = [e('2025-01-05', 1000), e('2025-02-05', 1000), e('2025-03-05', 500)];
    expect(yearSummary(even, 2025, [], TODAY).topMonth).toBeNull();
  });

  it('az előző év átlaga, ha van adat', () => {
    expect(s.prevAvgSpent).toBeCloseTo(120000 / 12);
    expect(yearSummary(entries, 2024, [], TODAY).prevAvgSpent).toBeNull();
  });

  it('üres év', () => {
    const empty = yearSummary(entries, 2023, [], TODAY);
    expect(empty.hasData).toBe(false);
    expect(empty.topMonth).toBeNull();
    expect(empty.spent).toBe(0);
  });

  it('jövőbeli évnél nincs átlag', () => {
    expect(yearSummary(entries, 2027, [], TODAY).avgSpent).toBeNull();
  });
});

describe('changePercent', () => {
  it('kerekített változás', () => {
    expect(changePercent(110, 100)).toBe(10);
    expect(changePercent(75, 100)).toBe(-25);
  });

  it('nulla előzménynél nincs érték', () => {
    expect(changePercent(100, 0)).toBeNull();
  });
});
