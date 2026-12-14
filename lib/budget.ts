/**
 * Kategóriánkénti keretek kiértékelése.
 *
 * Tiszta függvények, hogy tesztelhetők legyenek: a store csak a havi
 * kategóriaösszegeket és a beállított kereteket adja át.
 */

/** Ettől az aránytól jelzünk, hogy a keret a vége felé jár. */
export const NEAR_LIMIT = 0.8;

export type BudgetLevel = 'ok' | 'near' | 'over';

export type CategoryBudgetStatus = {
  name: string;
  limit: number;
  spent: number;
  /** Elköltött / keret. 1 fölött túllépés. */
  share: number;
  /** Ennyi fér még bele; túllépésnél negatív. */
  remaining: number;
  level: BudgetLevel;
};

export function budgetLevel(spent: number, limit: number): BudgetLevel {
  if (spent > limit) return 'over';
  if (spent >= limit * NEAR_LIMIT) return 'near';
  return 'ok';
}

/**
 * Minden kerettel rendelkező kategória állapota, a legszorultabb elöl.
 *
 * A keretes, de még üres kategória is megjelenik (0%-kal): a hónap elején is
 * lássa a felhasználó, mire figyel. Amelyik kategóriának nincs kerete, az
 * itt nem szerepel - azt a Statisztika fül mutatja.
 */
export function categoryBudgetStatus(
  spentByCategory: ReadonlyArray<{ name: string; sum: number }>,
  limits: Readonly<Record<string, number>>
): CategoryBudgetStatus[] {
  const spentOf = new Map(spentByCategory.map((c) => [c.name, c.sum]));

  return Object.entries(limits)
    .filter(([, limit]) => Number.isFinite(limit) && limit > 0)
    .map(([name, limit]) => {
      const spent = spentOf.get(name) ?? 0;
      return {
        name,
        limit,
        spent,
        share: spent / limit,
        remaining: limit - spent,
        level: budgetLevel(spent, limit),
      };
    })
    .sort((a, b) => b.share - a.share || a.name.localeCompare(b.name, 'hu'));
}

/**
 * Tárolt érték ellenőrzése: csak szöveges kulcs és pozitív, véges szám marad.
 * A hibás bejegyzést eldobjuk, nem az egészet.
 */
export function normalizeCategoryBudgets(raw: unknown): Record<string, number> {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};

  const out: Record<string, number> = {};
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    const limit = Number(value);
    if (name.trim() === '' || !Number.isFinite(limit) || limit <= 0) continue;
    out[name] = Math.round(limit);
  }
  return out;
}
