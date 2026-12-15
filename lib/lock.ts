import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Alkalmazászár: a telefon saját azonosítása (ujjlenyomat, arc, vagy a
 * képernyőzár PIN-kódja / mintája) kell az app megnyitásához.
 *
 * Saját PIN-kódot szándékosan nem tárolunk: a telefon zárja erősebb, és nem
 * lehet úgy elfelejteni, hogy közben a telefon nyitva marad. Ha valaki
 * mégis kikapcsolja a telefon képernyőzárát, a mi zárunk sem tud mit kérni -
 * ilyenkor beengedünk, mert a másik út az adatok végleges elvesztése lenne.
 *
 * A beállítás ehhez a készülékhez tartozik, ezért külön kulcson van, és nem
 * kerül bele a biztonsági mentésbe: egy másik telefonon lehet, hogy nincs is
 * képernyőzár.
 */

const LOCK_KEY = 'koltsegkoveto.lock.v1';

/** Ennyi idő a háttérben még nem zárja le az appot (megosztás, mappaválasztás). */
export const LOCK_GRACE_MS = 60_000;

export type LockSettings = { enabled: boolean };

export const DEFAULT_LOCK: LockSettings = { enabled: false };

export function normalizeLock(raw: unknown): LockSettings {
  const s = (raw ?? {}) as Record<string, unknown>;
  return { enabled: s.enabled === true };
}

export async function loadLock(): Promise<LockSettings> {
  try {
    const raw = await AsyncStorage.getItem(LOCK_KEY);
    return raw === null ? DEFAULT_LOCK : normalizeLock(JSON.parse(raw));
  } catch {
    // Sérült vagy olvashatatlan beállításnál inkább nyitva induljunk:
    // zárva maradni úgy, hogy nem tudjuk, mi a helyzet, rosszabb.
    return DEFAULT_LOCK;
  }
}

export async function saveLock(value: LockSettings): Promise<void> {
  await AsyncStorage.setItem(LOCK_KEY, JSON.stringify(value));
}

/**
 * Le kell-e zárni, amikor az app visszajön az előtérbe.
 * `backgroundedAt` = mikor ment a háttérbe; `null`, ha nem ment.
 */
export function shouldLockOnResume(
  backgroundedAt: number | null,
  now: number,
  graceMs: number = LOCK_GRACE_MS
): boolean {
  if (backgroundedAt === null) return false;
  return now - backgroundedAt >= graceMs;
}

/** Mivel tud azonosítani a telefon. */
export type LockCapability = 'biometric' | 'passcode' | 'none';

/** Az expo-local-authentication `SecurityLevel` értékéből (0 = nincs, 1 = csak PIN). */
export function capabilityFromLevel(level: number): LockCapability {
  if (level >= 2) return 'biometric';
  if (level === 1) return 'passcode';
  return 'none';
}

export type AuthOutcome =
  /** Sikerült az azonosítás. */
  | { kind: 'unlocked' }
  /** A telefonon már nincs képernyőzár, így nincs mit kérni - beengedjük. */
  | { kind: 'unprotected' }
  /** Nem sikerült (mégse, hiba); a zár marad, a felhasználó újrapróbálhatja. */
  | { kind: 'locked'; message: string | null };

/** Azok a hibák, amelyek azt jelentik: ezen a telefonon nincs mivel azonosítani. */
const NO_SECURITY = new Set(['not_enrolled', 'passcode_not_set', 'not_available']);

/** Csendben elmaradó hibák: a felhasználó maga lépett ki, nincs mit magyarázni. */
const SILENT = new Set(['user_cancel', 'system_cancel', 'app_cancel']);

/** Az `authenticateAsync` eredményéből a zár következő állapota. */
export function outcomeFromResult(
  result: { success: true } | { success: false; error: string }
): AuthOutcome {
  if (result.success) return { kind: 'unlocked' };
  if (NO_SECURITY.has(result.error)) return { kind: 'unprotected' };
  if (SILENT.has(result.error)) return { kind: 'locked', message: null };
  if (result.error === 'lockout') {
    return {
      kind: 'locked',
      message: 'Túl sok sikertelen próbálkozás. Várj egy kicsit, vagy használd a telefon PIN-kódját.',
    };
  }
  return { kind: 'locked', message: 'Nem sikerült az azonosítás. Próbáld újra.' };
}
