import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BackupError } from '../lib/backup';
import { saveCsvToFolder, shareCsv } from '../lib/csv-export';
import { useApp, useThemedStyles } from '../lib/store';
import { SERIF, type Theme } from '../lib/theme';
import { Card } from './Card';

type Busy = 'folder' | 'share' | null;

/** Mappába mentés csak Androidon - lásd a mentés paneljét. */
const CAN_PICK_FOLDER = Platform.OS === 'android';

function message(err: unknown): string {
  if (err instanceof BackupError) return err.message;
  return 'Váratlan hiba történt. Próbáld újra.';
}

/** A Profil fül „Táblázat" szakasza: a tételek kimentése CSV-be. */
export function CsvExportPanel() {
  const { entries, settings, theme } = useApp();
  const styles = useThemedStyles(makeStyles);
  const [busy, setBusy] = useState<Busy>(null);

  const empty = entries.length === 0;

  async function handleFolder() {
    setBusy('folder');
    try {
      const name = await saveCsvToFolder(entries, settings.currencies);
      if (name) Alert.alert('Elmentve', `A táblázat neve: ${name}`);
    } catch (err) {
      Alert.alert('Nem sikerült a mentés', message(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleShare() {
    setBusy('share');
    try {
      const name = await shareCsv(entries, settings.currencies);
      if (!name) {
        Alert.alert(
          'A megosztás nem elérhető',
          'Ezen a készüléken nem tudom megnyitni a megosztó ablakot.'
        );
      }
    } catch (err) {
      Alert.alert('Nem sikerült a mentés', message(err));
    } finally {
      setBusy(null);
    }
  }

  const disabled = busy !== null || empty;

  return (
    <View>
      <Text style={styles.sectionTitle}>Táblázat (Excel)</Text>

      <Text style={styles.intro}>
        Az összes tételed egy táblázatban, amit Excelben vagy Google
        Táblázatokban megnyithatsz és tovább számolhatsz vele.
      </Text>

      <Card style={styles.card}>
        {CAN_PICK_FOLDER && (
          <Pressable
            onPress={handleFolder}
            disabled={disabled}
            style={({ pressed }) => [
              styles.button,
              styles.buttonGhost,
              (pressed || disabled) && styles.pressed,
            ]}
          >
            {busy === 'folder' ? (
              <ActivityIndicator color={theme.accent} />
            ) : (
              <Text style={[styles.buttonText, { color: theme.accent }]}>
                Táblázat mentése mappába
              </Text>
            )}
          </Pressable>
        )}

        <Pressable
          onPress={handleShare}
          disabled={disabled}
          style={({ pressed }) => [
            styles.button,
            styles.buttonGhost,
            (pressed || disabled) && styles.pressed,
          ]}
        >
          {busy === 'share' ? (
            <ActivityIndicator color={theme.accent} />
          ) : (
            <Text style={[styles.buttonText, { color: theme.accent }]}>
              {CAN_PICK_FOLDER ? 'Táblázat küldése (Drive, e-mail…)' : 'Táblázat készítése'}
            </Text>
          )}
        </Pressable>
      </Card>

      <Text style={styles.hint}>
        {empty
          ? 'Még nincs tételed, így nincs mit kimenteni.'
          : `${entries.length} tétel kerül bele, dátum szerint sorban, a más ` +
            'pénznemű tételek forintra váltott összegével együtt. A táblázatból ' +
            'nem lehet visszatölteni — arra a fenti mentés való.'}
      </Text>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    pressed: { opacity: 0.65 },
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
      paddingVertical: 16,
      borderRadius: 18,
      gap: 10,
    },
    button: {
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 48,
    },
    buttonGhost: {
      backgroundColor: t.fill,
    },
    buttonText: {
      fontSize: 15,
      fontWeight: '700',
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
