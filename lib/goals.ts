/**
 * Megtakarítási célok.
 *
 * A cél egy név, egy célösszeg és a már félretett összeg, opcionális
 * határidővel. A félretett összeget a felhasználó maga vezeti („félretettem"
 * / „kivettem"): ez nem tétel, nem jelenik meg a kiadások vagy a bevételek
 * között, hiszen a pénz nem ment el, csak máshol van.
 *
 * Tiszta függvények, hogy tesztelhetők legyenek.
 */
import type { MonthRef } from './types';

export type Goal = {
  id: string;
  name: string;
  /** Célösszeg forintban. */
  target: number;
  /** Eddig félretett összeg forintban. */
  saved: number;
  /** Az a hónap, amelynek a végéig össze kell gyűlnie; `null` = nincs határidő. */
  deadline: MonthRef | null;
};

export type GoalStatus = {
  /** Félretett / célösszeg, 0 és 1 közé szorítva. */
  share: number;
  /** Ennyi hiányzik még; teljesült célnál 0. */
  remaining: number;
  done: boolean;
  /**
   * Hány hónap van még a határidőig, a mostanit is beleszámolva.
   * `null`, ha nincs határidő; 0, ha már lejárt.
   */
  monthsLeft: number | null;
  /** Havonta ennyit kell félretenni, hogy meglegyen; `null`, ha nem értelmezhető. */
  perMonth: number | null;
  /** Lejárt a határidő, és még nincs meg az összeg. */
  overdue: boolean;
};

/** Két hónap távolsága hónapokban: jan → márc = 2. */
export function monthsBetween(from: MonthRef, to: MonthRef): number {
  return (to.year - from.year) * 12 + (to.month - from.month);
}

export function goalStatus(goal: Goal, now: MonthRef): GoalStatus {
  const remaining = Math.max(goal.target - goal.saved, 0);
  const done = remaining === 0;
  const share = goal.target > 0 ? Math.min(goal.saved / goal.target, 1) : 0;

  if (!goal.deadline) {
    return { share, remaining, done, monthsLeft: null, perMonth: null, overdue: false };
  }

  // A határidő hónapja még belefér, ezért +1: decemberi határidő decemberben 1 hónap.
  const monthsLeft = Math.max(monthsBetween(now, goal.deadline) + 1, 0);
  const perMonth = !done && monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : null;

  return {
    share,
    remaining,
    done,
    monthsLeft,
    perMonth,
    overdue: !done && monthsLeft === 0,
  };
}

/**
 * Befizetés (pozitív) vagy kivét (negatív). A félretett összeg nem mehet
 * nulla alá, a célösszeg fölé viszont igen: ha valaki többet tett félre,
 * az az ő pénze, nem vágjuk le.
 */
export function applyDeposit(goal: Goal, amount: number): Goal {
  if (!Number.isFinite(amount) || amount === 0) return goal;
  return { ...goal, saved: Math.max(Math.round(goal.saved + amount), 0) };
}

/** Tárolt érték ellenőrzése: a sérült cél kiesik, nem viszi magával a többit. */
export function normalizeGoals(raw: unknown): Goal[] {
  if (!Array.isArray(raw)) return [];

  const out: Goal[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const g = item as Record<string, unknown>;

    const name = typeof g.name === 'string' ? g.name.trim() : '';
    const target = Math.round(Number(g.target));
    const saved = Math.round(Number(g.saved));
    if (name === '' || !Number.isFinite(target) || target <= 0) continue;

    let deadline: MonthRef | null = null;
    if (g.deadline && typeof g.deadline === 'object') {
      const d = g.deadline as Record<string, unknown>;
      const year = Number(d.year);
      const month = Number(d.month);
      if (Number.isInteger(year) && Number.isInteger(month) && month >= 0 && month <= 11) {
        deadline = { year, month };
      }
    }

    out.push({
      id: String(g.id ?? `${Date.now()}-${Math.random()}`),
      name,
      target,
      saved: Number.isFinite(saved) && saved > 0 ? saved : 0,
      deadline,
    });
  }
  return out;
}
