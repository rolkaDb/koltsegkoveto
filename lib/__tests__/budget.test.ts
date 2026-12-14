import {
  budgetLevel,
  categoryBudgetStatus,
  normalizeCategoryBudgets,
  NEAR_LIMIT,
} from '../budget';
import { normalizeSettings } from '../storage';

describe('budgetLevel', () => {
  it('80% alatt rendben', () => {
    expect(budgetLevel(79_999, 100_000)).toBe('ok');
  });

  it('80%-tól a vége felé jár', () => {
    expect(budgetLevel(100_000 * NEAR_LIMIT, 100_000)).toBe('near');
    expect(budgetLevel(100_000, 100_000)).toBe('near');
  });

  it('a keret fölött túllépés', () => {
    expect(budgetLevel(100_001, 100_000)).toBe('over');
  });
});

describe('categoryBudgetStatus', () => {
  const spent = [
    { name: 'Élelmiszer', sum: 90_000 },
    { name: 'Szórakozás', sum: 25_000 },
    { name: 'Rezsi', sum: 40_000 },
  ];

  it('csak a kerettel rendelkező kategóriák kerülnek bele', () => {
    const result = categoryBudgetStatus(spent, { Élelmiszer: 100_000 });
    expect(result.map((r) => r.name)).toEqual(['Élelmiszer']);
  });

  it('a keretes, de még üres kategória is megjelenik 0%-kal', () => {
    const [item] = categoryBudgetStatus(spent, { Utazás: 50_000 });
    expect(item).toMatchObject({ name: 'Utazás', spent: 0, share: 0, remaining: 50_000, level: 'ok' });
  });

  it('a legszorultabb elöl', () => {
    const result = categoryBudgetStatus(spent, {
      Élelmiszer: 100_000, // 90%
      Szórakozás: 20_000, // 125%
      Rezsi: 80_000, // 50%
    });
    expect(result.map((r) => [r.name, r.level])).toEqual([
      ['Szórakozás', 'over'],
      ['Élelmiszer', 'near'],
      ['Rezsi', 'ok'],
    ]);
    expect(result[0].remaining).toBe(-5_000);
  });

  it('az érvénytelen keretet kihagyja', () => {
    expect(categoryBudgetStatus(spent, { Élelmiszer: 0, Rezsi: Number.NaN })).toEqual([]);
  });
});

describe('normalizeCategoryBudgets', () => {
  it('nem objektumból üres keretet ad', () => {
    expect(normalizeCategoryBudgets(undefined)).toEqual({});
    expect(normalizeCategoryBudgets(null)).toEqual({});
    expect(normalizeCategoryBudgets([1, 2])).toEqual({});
    expect(normalizeCategoryBudgets('x')).toEqual({});
  });

  it('a hibás bejegyzést eldobja, a többit megtartja', () => {
    expect(
      normalizeCategoryBudgets({
        Élelmiszer: 80_000,
        Szórakozás: '20000',
        Rezsi: -5,
        Utazás: 'sok',
        '': 1000,
        Egyéb: 1234.6,
      })
    ).toEqual({ Élelmiszer: 80_000, Szórakozás: 20_000, Egyéb: 1235 });
  });

  it('a régi, keret nélküli beállítás üres kerettel töltődik be', () => {
    expect(normalizeSettings({ monthlyBudget: 200_000 }).categoryBudgets).toEqual({});
  });

  it('a beállításokban megmarad', () => {
    expect(
      normalizeSettings({ categoryBudgets: { Élelmiszer: 80_000 } }).categoryBudgets
    ).toEqual({ Élelmiszer: 80_000 });
  });
});
