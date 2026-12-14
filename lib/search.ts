/**
 * Keresés és szűrés a tételek között.
 *
 * Tiszta függvények: a Tételek fül csak a feltételeket adja át. A kérdés,
 * amire válaszolni akarunk: „mennyit költöttem idén a Tescóban?" - ezért a
 * találatok mellé az összegüket is kiszámoljuk.
 */
import { BASE_CURRENCY, toBase, type Currency } from './money';
import type { Entry, MonthRef } from './types';

/** Melyik időszakban keresünk. A `month` és a `year` a nézett hónaphoz igazodik. */
export type SearchPeriod = 'month' | 'year' | 'all';

export type SearchQuery = {
  text: string;
  period: SearchPeriod;
  /** Kategórianév, vagy `null` = bármelyik. */
  category: string | null;
};

export const EMPTY_QUERY: SearchQuery = { text: '', period: 'month', category: null };

/**
 * Kézi ékezettérkép, nem `normalize('NFD')`: a Hermes Unicode-normalizálása
 * nem minden RN-verzióban megbízható. A magyar betűk mellé a gyakoribb
 * idegen ékezeteket is felvettük (boltnevek, külföldi út).
 */
const ACCENTS: Record<string, string> = {
  á: 'a', à: 'a', â: 'a', ä: 'a', ã: 'a', å: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  í: 'i', ì: 'i', î: 'i', ï: 'i',
  ó: 'o', ò: 'o', ô: 'o', ö: 'o', ő: 'o', õ: 'o', ø: 'o',
  ú: 'u', ù: 'u', û: 'u', ü: 'u', ű: 'u',
  ç: 'c', ñ: 'n', ß: 's',
};

/** Kisbetűs, ékezet nélküli alak: a „tesco" így a „Tescó"-t is megtalálja. */
export function fold(text: string): string {
  let out = '';
  for (const ch of text.toLowerCase()) out += ACCENTS[ch] ?? ch;
  return out;
}

/** Van-e egyáltalán szűrési feltétel. Ha nincs, a fül a megszokott havi listát mutatja. */
export function isActive(query: SearchQuery): boolean {
  return query.text.trim() !== '' || query.category !== null || query.period !== 'month';
}

function inPeriod(iso: string, period: SearchPeriod, month: MonthRef): boolean {
  if (period === 'all') return true;
  const d = new Date(iso);
  if (d.getFullYear() !== month.year) return false;
  return period === 'year' || d.getMonth() === month.month;
}

/**
 * Egy szó akkor illik a tételre, ha benne van a megjegyzésben vagy a
 * kategória nevében. A csupa számjegyből álló szó az összegre is illik
 * („12500" vagy „12 500" szóközzel - az utóbbit a hívó egyben adja át).
 */
function wordMatches(word: string, entry: Entry, haystack: string): boolean {
  if (haystack.includes(word)) return true;
  return /^\d+$/.test(word) && String(Math.round(entry.amount)) === word;
}

/**
 * A szöveget szavakra bontjuk, és **minden** szónak illenie kell (ÉS
 * kapcsolat): a „tesco kenyér" csak a mindkettőt tartalmazó tételt adja.
 * A számok közti szóközt előbb eltüntetjük, hogy a „12 500" egy szó legyen.
 */
export function searchEntries(
  entries: readonly Entry[],
  query: SearchQuery,
  month: MonthRef
): Entry[] {
  const words = fold(query.text)
    .replace(/(\d)\s+(?=\d)/g, '$1')
    .split(/\s+/)
    .filter(Boolean);

  return entries
    .filter((entry) => {
      if (query.category !== null && entry.category !== query.category) return false;
      if (!inPeriod(entry.date, query.period, month)) return false;
      if (words.length === 0) return true;
      const haystack = fold(`${entry.note} ${entry.category}`);
      return words.every((word) => wordMatches(word, entry, haystack));
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** A találatok összege forintban, kiadás és bevétel külön. */
export function sumEntries(
  entries: readonly Entry[],
  currencies: Currency[]
): { income: number; spent: number } {
  let income = 0;
  let spent = 0;
  for (const e of entries) {
    const value = toBase(e.amount, e.currency ?? BASE_CURRENCY, currencies);
    if (e.kind === 'income') income += value;
    else spent += value;
  }
  return { income, spent };
}
