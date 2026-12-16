import { applyDeposit, goalStatus, monthsBetween, normalizeGoals, type Goal } from '../goals';
import { normalizeSettings } from '../storage';

const base: Goal = {
  id: 'g1',
  name: 'Nyaralás',
  target: 300_000,
  saved: 60_000,
  deadline: null,
};

const dec2026 = { year: 2026, month: 11 };

describe('monthsBetween', () => {
  it('éven belül és évhatáron át is számol', () => {
    expect(monthsBetween({ year: 2026, month: 0 }, { year: 2026, month: 2 })).toBe(2);
    expect(monthsBetween(dec2026, { year: 2027, month: 5 })).toBe(6);
    expect(monthsBetween(dec2026, { year: 2026, month: 10 })).toBe(-1);
  });
});

describe('goalStatus', () => {
  it('határidő nélkül csak a hiányt mondja', () => {
    const s = goalStatus(base, dec2026);
    expect(s.remaining).toBe(240_000);
    expect(s.share).toBeCloseTo(0.2);
    expect(s.monthsLeft).toBeNull();
    expect(s.perMonth).toBeNull();
    expect(s.overdue).toBe(false);
  });

  it('a határidő hónapja is beleszámít, és felfelé kerekít', () => {
    // dec 2026 → jún 2027: dec, jan, feb, márc, ápr, máj, jún = 7 hónap
    const s = goalStatus({ ...base, deadline: { year: 2027, month: 5 } }, dec2026);
    expect(s.monthsLeft).toBe(7);
    expect(s.perMonth).toBe(Math.ceil(240_000 / 7));
  });

  it('a határidő hónapjában az egész hiány esedékes', () => {
    const s = goalStatus({ ...base, deadline: dec2026 }, dec2026);
    expect(s.monthsLeft).toBe(1);
    expect(s.perMonth).toBe(240_000);
    expect(s.overdue).toBe(false);
  });

  it('lejárt határidő: késésben', () => {
    const s = goalStatus({ ...base, deadline: { year: 2026, month: 10 } }, dec2026);
    expect(s.monthsLeft).toBe(0);
    expect(s.perMonth).toBeNull();
    expect(s.overdue).toBe(true);
  });

  it('teljesült cél: nincs hiány, nem késik, a sáv 100%-on áll meg', () => {
    const s = goalStatus({ ...base, saved: 350_000, deadline: { year: 2026, month: 10 } }, dec2026);
    expect(s.done).toBe(true);
    expect(s.remaining).toBe(0);
    expect(s.share).toBe(1);
    expect(s.overdue).toBe(false);
    expect(s.perMonth).toBeNull();
  });
});

describe('applyDeposit', () => {
  it('hozzáad és kivesz', () => {
    expect(applyDeposit(base, 15_000).saved).toBe(75_000);
    expect(applyDeposit(base, -10_000).saved).toBe(50_000);
  });

  it('nem megy nulla alá', () => {
    expect(applyDeposit(base, -100_000).saved).toBe(0);
  });

  it('a cél fölé mehet', () => {
    expect(applyDeposit(base, 500_000).saved).toBe(560_000);
  });

  it('érvénytelen összegnél változatlan', () => {
    expect(applyDeposit(base, NaN)).toBe(base);
    expect(applyDeposit(base, 0)).toBe(base);
  });
});

describe('normalizeGoals', () => {
  it('a sérült célt eldobja, a jót megtartja', () => {
    const goals = normalizeGoals([
      {
        id: 'a',
        name: ' Telefon ',
        target: '200000',
        saved: 5000,
        deadline: { year: 2027, month: 2 },
      },
      { id: 'b', name: '', target: 1000 },
      { id: 'c', name: 'Semmi', target: 0 },
      null,
      'szöveg',
      {
        id: 'd',
        name: 'Tartalék',
        target: 100_000,
        saved: -50,
        deadline: { year: 2027, month: 12 },
      },
    ]);
    expect(goals).toEqual([
      {
        id: 'a',
        name: 'Telefon',
        target: 200_000,
        saved: 5000,
        deadline: { year: 2027, month: 2 },
      },
      { id: 'd', name: 'Tartalék', target: 100_000, saved: 0, deadline: null },
    ]);
  });

  it('nem tömbből üres lista', () => {
    expect(normalizeGoals(undefined)).toEqual([]);
    expect(normalizeGoals({})).toEqual([]);
  });

  it('a régi beállításokba üres célistát tesz', () => {
    expect(normalizeSettings({ monthlyBudget: 100_000 }).goals).toEqual([]);
  });
});
