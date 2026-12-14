import { EMPTY_QUERY, fold, isActive, searchEntries, sumEntries, type SearchQuery } from '../search';
import type { Entry } from '../types';

function entry(id: string, over: Partial<Entry>): Entry {
  return {
    id,
    amount: 1000,
    category: 'Élelmiszer',
    note: '',
    date: '2026-12-10T12:00:00.000Z',
    kind: 'expense',
    ...over,
  };
}

const DEC = { year: 2026, month: 11 };

const entries: Entry[] = [
  entry('1', { note: 'Tescó, heti bevásárlás', amount: 18500, date: '2026-12-03T12:00:00.000Z' }),
  entry('2', { note: 'TESCO kenyér', amount: 890, date: '2026-11-20T12:00:00.000Z' }),
  entry('3', { note: 'Aldi', amount: 12500, date: '2026-12-08T12:00:00.000Z' }),
  entry('4', { note: 'mozi', category: 'Szórakozás', amount: 4200, date: '2026-12-09T12:00:00.000Z' }),
  entry('5', { note: 'Tesco', amount: 7000, date: '2025-06-01T12:00:00.000Z' }),
  entry('6', { note: 'decemberi fizetés', category: 'Fizetés', kind: 'income', amount: 450000, date: '2026-12-05T12:00:00.000Z' }),
  entry('7', { note: 'vacsora', category: 'Étterem', amount: 30, currency: 'EUR', date: '2026-12-11T12:00:00.000Z' }),
];

const q = (over: Partial<SearchQuery>): SearchQuery => ({ ...EMPTY_QUERY, ...over });
const ids = (list: Entry[]) => list.map((e) => e.id);

describe('fold', () => {
  it('kisbetűs, ékezet nélküli alakot ad', () => {
    expect(fold('Tescó ŐSZI Étterem')).toBe('tesco oszi etterem');
  });
});

describe('isActive', () => {
  it('üres feltétel nem aktív', () => {
    expect(isActive(EMPTY_QUERY)).toBe(false);
    expect(isActive(q({ text: '   ' }))).toBe(false);
  });

  it('szöveg, kategória vagy más időszak aktív', () => {
    expect(isActive(q({ text: 'tesco' }))).toBe(true);
    expect(isActive(q({ category: 'Étterem' }))).toBe(true);
    expect(isActive(q({ period: 'year' }))).toBe(true);
  });
});

describe('searchEntries', () => {
  it('ékezettől és kis-nagybetűtől függetlenül talál', () => {
    expect(ids(searchEntries(entries, q({ text: 'tesco', period: 'all' }), DEC))).toEqual(['1', '2', '5']);
    expect(ids(searchEntries(entries, q({ text: 'TESCÓ', period: 'all' }), DEC))).toEqual(['1', '2', '5']);
  });

  it('az időszak a nézett hónaphoz igazodik', () => {
    expect(ids(searchEntries(entries, q({ text: 'tesco' }), DEC))).toEqual(['1']);
    expect(ids(searchEntries(entries, q({ text: 'tesco', period: 'year' }), DEC))).toEqual(['1', '2']);
  });

  it('minden szónak illenie kell', () => {
    expect(ids(searchEntries(entries, q({ text: 'tesco kenyer', period: 'all' }), DEC))).toEqual(['2']);
  });

  it('a kategória nevében is keres', () => {
    expect(ids(searchEntries(entries, q({ text: 'szorakozas' }), DEC))).toEqual(['4']);
  });

  it('kategóriára szűr', () => {
    expect(ids(searchEntries(entries, q({ category: 'Étterem' }), DEC))).toEqual(['7']);
  });

  it('az összegre is keres, szóközzel írva is', () => {
    expect(ids(searchEntries(entries, q({ text: '12500' }), DEC))).toEqual(['3']);
    expect(ids(searchEntries(entries, q({ text: '12 500' }), DEC))).toEqual(['3']);
  });

  it('feltétel nélkül a hónap összes tétele, legfrissebb elöl', () => {
    expect(ids(searchEntries(entries, EMPTY_QUERY, DEC))).toEqual(['7', '4', '3', '6', '1']);
  });
});

describe('sumEntries', () => {
  it('kiadást és bevételt külön, forintra váltva összegez', () => {
    const found = searchEntries(entries, EMPTY_QUERY, DEC);
    const { income, spent } = sumEntries(found, [{ code: 'EUR', rate: 400 }]);
    expect(income).toBe(450000);
    expect(spent).toBe(18500 + 12500 + 4200 + 30 * 400);
  });
});
