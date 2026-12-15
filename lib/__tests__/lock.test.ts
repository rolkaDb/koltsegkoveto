import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  LOCK_GRACE_MS,
  capabilityFromLevel,
  loadLock,
  normalizeLock,
  outcomeFromResult,
  saveLock,
  shouldLockOnResume,
} from '../lock';

describe('alkalmazászár', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('alapból ki van kapcsolva', async () => {
    expect(await loadLock()).toEqual({ enabled: false });
  });

  it('elmenti és visszaolvassa a beállítást', async () => {
    await saveLock({ enabled: true });
    expect(await loadLock()).toEqual({ enabled: true });
  });

  it('sérült tárolt értéknél nyitva indul, nem zár ki', async () => {
    await AsyncStorage.setItem('koltsegkoveto.lock.v1', '{nem json');
    expect(await loadLock()).toEqual({ enabled: false });
  });

  it('csak a valódi true kapcsolja be', () => {
    expect(normalizeLock({ enabled: 'true' })).toEqual({ enabled: false });
    expect(normalizeLock(null)).toEqual({ enabled: false });
    expect(normalizeLock({ enabled: true })).toEqual({ enabled: true });
  });

  describe('lezárás visszatéréskor', () => {
    const now = 1_000_000;

    it('ha nem ment a háttérbe, nem zár', () => {
      expect(shouldLockOnResume(null, now)).toBe(false);
    });

    it('rövid kitérő (megosztás, mappaválasztás) után nem zár', () => {
      expect(shouldLockOnResume(now - 20_000, now)).toBe(false);
    });

    it('egy perc után zár', () => {
      expect(shouldLockOnResume(now - LOCK_GRACE_MS, now)).toBe(true);
      expect(shouldLockOnResume(now - 10 * 60_000, now)).toBe(true);
    });
  });

  it('a biztonsági szintből tudja, mivel lehet azonosítani', () => {
    expect(capabilityFromLevel(0)).toBe('none');
    expect(capabilityFromLevel(1)).toBe('passcode');
    expect(capabilityFromLevel(2)).toBe('biometric');
    expect(capabilityFromLevel(3)).toBe('biometric');
  });

  describe('az azonosítás eredménye', () => {
    it('siker: feloldja', () => {
      expect(outcomeFromResult({ success: true })).toEqual({ kind: 'unlocked' });
    });

    it('ha a telefonról közben eltűnt a képernyőzár, beenged', () => {
      for (const error of ['not_enrolled', 'passcode_not_set', 'not_available']) {
        expect(outcomeFromResult({ success: false, error })).toEqual({ kind: 'unprotected' });
      }
    });

    it('Mégse után zárva marad, üzenet nélkül', () => {
      expect(outcomeFromResult({ success: false, error: 'user_cancel' })).toEqual({
        kind: 'locked',
        message: null,
      });
    });

    it('túl sok próbálkozásnál zárva marad, és elmondja, mit tehet', () => {
      const outcome = outcomeFromResult({ success: false, error: 'lockout' });
      expect(outcome.kind).toBe('locked');
      expect(outcome.kind === 'locked' && outcome.message).toMatch(/PIN-kód/);
    });

    it('ismeretlen hibánál zárva marad', () => {
      const outcome = outcomeFromResult({ success: false, error: 'authentication_failed' });
      expect(outcome.kind).toBe('locked');
    });
  });
});
