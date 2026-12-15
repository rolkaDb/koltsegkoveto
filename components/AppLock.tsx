import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as LocalAuthentication from 'expo-local-authentication';
import * as ScreenCapture from 'expo-screen-capture';

import {
  capabilityFromLevel,
  loadLock,
  outcomeFromResult,
  saveLock,
  shouldLockOnResume,
  type AuthOutcome,
  type LockCapability,
} from '../lib/lock';
import { useApp, useThemedStyles } from '../lib/store';
import { SERIF, type Theme } from '../lib/theme';

export type EnableResult =
  | { kind: 'enabled' }
  /** A telefonon nincs se ujjlenyomat, se képernyőzár. */
  | { kind: 'no-security' }
  | { kind: 'failed'; message: string | null };

type AppLockState = {
  /** Betöltődött-e már a beállítás. Előtte semmit nem mutatunk. */
  ready: boolean;
  enabled: boolean;
  locked: boolean;
  busy: boolean;
  /** Az utolsó sikertelen feloldás üzenete. */
  message: string | null;
  capability: LockCapability | null;
  unlock: () => Promise<void>;
  enable: () => Promise<EnableResult>;
  disable: () => Promise<void>;
};

const AppLockContext = createContext<AppLockState | null>(null);

/** A Android képernyővédelem kulcsa, hogy csak a sajátunkat oldjuk fel. */
const PROTECT_KEY = 'koltsegkoveto.applock';

async function readCapability(): Promise<LockCapability> {
  try {
    return capabilityFromLevel(await LocalAuthentication.getEnrolledLevelAsync());
  } catch {
    return 'none';
  }
}

async function runAuth(promptMessage: string): Promise<AuthOutcome> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Mégse',
      // A telefon PIN-kódja / mintája is jó: enélkül egy sérült ujjlenyomat-
      // olvasó kizárna a saját adataidból.
      disableDeviceFallback: false,
    });
    return outcomeFromResult(result);
  } catch {
    // Ha maga az azonosítás nem indul el, és közben a telefonon sincs zár,
    // ne zárjunk ki senkit. Ha van zár, maradunk zárva, és újra lehet próbálni.
    if ((await readCapability()) === 'none') return { kind: 'unprotected' };
    return { kind: 'locked', message: 'Nem sikerült elindítani az azonosítást. Próbáld újra.' };
  }
}

/**
 * Az alkalmazászár állapota. Az `AppProvider`-en belül van, hogy a zárképernyő
 * a téma színeit használhassa.
 */
export function AppLockProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [capability, setCapability] = useState<LockCapability | null>(null);
  /** Minden új lezáráskor nő: ettől kér újra azonosítást akkor is, ha már zárva volt. */
  const [lockCount, setLockCount] = useState(0);

  const enabledRef = useRef(false);
  const authenticating = useRef(false);
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    let alive = true;
    Promise.all([loadLock(), readCapability()]).then(([lock, cap]) => {
      if (!alive) return;
      setEnabled(lock.enabled);
      setLocked(lock.enabled);
      setCapability(cap);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const unlock = useCallback(async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    setBusy(true);
    setMessage(null);

    const outcome = await runAuth('Költségvető feloldása');

    authenticating.current = false;
    // Az azonosító ablak (főleg a PIN-kód) a háttérbe küldheti az appot:
    // az nem számít valódi távollétnek.
    backgroundedAt.current = null;
    setBusy(false);
    if (outcome.kind === 'locked') setMessage(outcome.message);
    else setLocked(false);
  }, []);

  // Lezáráskor magától feljön az azonosítás; „Mégse" után a gombbal lehet újrakérni.
  useEffect(() => {
    if (ready && locked && AppState.currentState === 'active') unlock();
  }, [ready, locked, lockCount, unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (authenticating.current) return;

      if (state === 'background') {
        if (backgroundedAt.current === null) backgroundedAt.current = Date.now();
        return;
      }
      if (state !== 'active') return;

      const due = enabledRef.current && shouldLockOnResume(backgroundedAt.current, Date.now());
      backgroundedAt.current = null;
      // A beállításokban közben bekapcsolhatta az ujjlenyomatot.
      readCapability().then(setCapability);
      if (due) {
        setMessage(null);
        setLocked(true);
        setLockCount((n) => n + 1);
      }
    });
    return () => sub.remove();
  }, []);

  // Bekapcsolt zárnál a tartalom ne látsszon a legutóbbi appok között.
  // Androidon ez egyben a képernyőképet is tiltja (FLAG_SECURE).
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    let task: Promise<void>;
    if (Platform.OS === 'ios') {
      task = enabled
        ? ScreenCapture.enableAppSwitcherProtectionAsync()
        : ScreenCapture.disableAppSwitcherProtectionAsync();
    } else {
      task = enabled
        ? ScreenCapture.preventScreenCaptureAsync(PROTECT_KEY)
        : ScreenCapture.allowScreenCaptureAsync(PROTECT_KEY);
    }
    task.catch(() => {
      // Védelem nélkül is működik a zár; ezért nem állunk meg.
    });
  }, [ready, enabled]);

  const enable = useCallback(async (): Promise<EnableResult> => {
    const cap = await readCapability();
    setCapability(cap);
    if (cap === 'none') return { kind: 'no-security' };

    // Bekapcsolás előtt egyszer azonosítson: így biztos, hogy ki is tudja nyitni.
    authenticating.current = true;
    const outcome = await runAuth('Alkalmazászár bekapcsolása');
    authenticating.current = false;
    backgroundedAt.current = null;

    if (outcome.kind === 'unprotected') return { kind: 'no-security' };
    if (outcome.kind === 'locked') return { kind: 'failed', message: outcome.message };

    try {
      await saveLock({ enabled: true });
    } catch {
      return { kind: 'failed', message: 'Nem sikerült elmenteni a beállítást. Próbáld újra.' };
    }
    setEnabled(true);
    return { kind: 'enabled' };
  }, []);

  const disable = useCallback(async () => {
    await saveLock({ enabled: false });
    setEnabled(false);
    setLocked(false);
  }, []);

  const value = useMemo<AppLockState>(
    () => ({ ready, enabled, locked, busy, message, capability, unlock, enable, disable }),
    [ready, enabled, locked, busy, message, capability, unlock, enable, disable]
  );

  return <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>;
}

export function useAppLock(): AppLockState {
  const ctx = useContext(AppLockContext);
  if (!ctx) throw new Error('useAppLock csak az AppLockProvider-en belül használható');
  return ctx;
}

/**
 * A tartalom fölé terített zárképernyő. A tartalom alatta végig betöltve
 * marad, így feloldás után ott folytatod, ahol abbahagytad (pl. félig kitöltött
 * tétel) - de amíg zárva van, a képernyőolvasó sem éri el.
 */
export function AppLockGate({ children }: { children: ReactNode }) {
  const { locked } = useAppLock();

  return (
    <View style={styles.flex}>
      <View
        style={styles.flex}
        importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={locked}
      >
        {children}
      </View>
      {locked && <LockScreen />}
    </View>
  );
}

function LockScreen() {
  const { theme } = useApp();
  const { busy, message, capability, unlock } = useAppLock();
  const themed = useThemedStyles(makeStyles);

  const hint =
    capability === 'biometric'
      ? 'Ujjlenyomattal, arccal vagy a telefon PIN-kódjával nyithatod meg.'
      : 'A telefon PIN-kódjával vagy mintájával nyithatod meg.';

  return (
    <LinearGradient colors={theme.gradient} style={[StyleSheet.absoluteFill, themed.screen]}>
      <Text style={themed.icon}>🔒</Text>
      <Text style={themed.title}>Költségvető</Text>
      <Text style={themed.subtitle}>{hint}</Text>

      {message && <Text style={themed.message}>{message}</Text>}

      <Pressable
        onPress={unlock}
        disabled={busy}
        accessibilityRole="button"
        style={({ pressed }) => [themed.button, (pressed || busy) && themed.pressed]}
      >
        {busy ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={themed.buttonText}>Feloldás</Text>
        )}
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    screen: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
    },
    icon: { fontSize: 52, marginBottom: 16 },
    title: {
      fontFamily: SERIF.bold,
      fontSize: 30,
      color: t.label,
      marginBottom: 10,
    },
    subtitle: {
      fontSize: 15,
      lineHeight: 21,
      color: t.labelSecondary,
      textAlign: 'center',
      marginBottom: 28,
    },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: t.negative,
      textAlign: 'center',
      marginTop: -12,
      marginBottom: 20,
    },
    button: {
      backgroundColor: t.accent,
      borderRadius: 14,
      minHeight: 50,
      minWidth: 200,
      paddingHorizontal: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
    },
    pressed: { opacity: 0.7 },
  });
