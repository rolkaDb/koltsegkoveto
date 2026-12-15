import { useState } from 'react';
import { Alert, Platform, StyleSheet, Switch, Text, View } from 'react-native';

import { useApp, useThemedStyles } from '../lib/store';
import { SERIF, type Theme } from '../lib/theme';
import { useAppLock } from './AppLock';
import { Card } from './Card';

/** A Profil fül „Alkalmazászár" szakasza. */
export function AppLockPanel() {
  const { theme } = useApp();
  const { enabled, capability, enable, disable } = useAppLock();
  const styles = useThemedStyles(makeStyles);
  const [busy, setBusy] = useState(false);

  const unavailable = capability === 'none' && !enabled;

  async function handleChange(next: boolean) {
    setBusy(true);
    try {
      if (!next) {
        await disable();
        return;
      }
      const result = await enable();
      if (result.kind === 'no-security') {
        Alert.alert(
          'Nincs képernyőzár a telefonon',
          'Előbb állíts be ujjlenyomatot vagy PIN-kódot a telefon beállításaiban, ' +
            'utána itt bekapcsolhatod a zárat.'
        );
      } else if (result.kind === 'failed' && result.message) {
        Alert.alert('Nem kapcsoltam be a zárat', result.message);
      }
    } catch {
      Alert.alert('Nem sikerült', 'Nem tudtam elmenteni a beállítást. Próbáld újra.');
    } finally {
      setBusy(false);
    }
  }

  let hint: string;
  if (unavailable) {
    hint =
      'Ezen a készüléken nincs ujjlenyomat vagy képernyőzár beállítva, ezért a zár ' +
      'most nem kapcsolható be.';
  } else if (enabled) {
    hint =
      'Megnyitáskor, és ha egy percnél tovább a háttérben volt, azonosítást kér.' +
      (Platform.OS === 'android'
        ? ' Amíg be van kapcsolva, a legutóbbi alkalmazások között nem látszik a ' +
          'tartalma, és képernyőkép sem készíthető róla.'
        : '') +
      ' A beállítás ehhez a telefonhoz tartozik, a mentésbe nem kerül bele.';
  } else {
    hint = 'Bekapcsoláskor egyszer azonosítanod kell magad, hogy biztosan ki tudd nyitni.';
  }

  return (
    <View>
      <Text style={styles.sectionTitle}>Alkalmazászár</Text>

      <Text style={styles.intro}>
        Megnyitáskor ujjlenyomatot, arcot vagy a telefon PIN-kódját kéri, így más nem
        látja a költéseidet, ha kézbe veszi a telefonod.
      </Text>

      <Card style={styles.card}>
        <Text style={styles.label}>Zár bekapcsolva</Text>
        <Switch
          value={enabled}
          onValueChange={handleChange}
          disabled={busy || unavailable}
          trackColor={{ false: theme.fill, true: theme.accent }}
          thumbColor="#FFFFFF"
          accessibilityLabel="Alkalmazászár"
        />
      </Card>

      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    sectionTitle: {
      fontFamily: SERIF.semibold,
      fontSize: 19,
      color: t.label,
      paddingHorizontal: t.gap + 6,
      marginBottom: 8,
    },
    intro: {
      fontSize: 14,
      lineHeight: 20,
      color: t.labelSecondary,
      paddingHorizontal: t.gap + 6,
      marginBottom: 14,
    },
    card: {
      marginHorizontal: t.gap,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    label: {
      fontSize: 16,
      fontWeight: '600',
      color: t.label,
    },
    hint: {
      fontSize: 13,
      lineHeight: 19,
      color: t.labelSecondary,
      paddingHorizontal: t.gap + 6,
      marginTop: 10,
      marginBottom: 24,
    },
  });
