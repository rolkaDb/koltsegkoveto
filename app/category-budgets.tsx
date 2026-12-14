import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { EXPENSE_CATEGORIES } from '../lib/categories';
import { formatHuf } from '../lib/format';
import { useApp, useThemedStyles } from '../lib/store';
import { SERIF, type Theme } from '../lib/theme';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';

/** A beírt szövegből keret: üres = nincs keret, érvénytelen = `undefined` (nem mentjük). */
function parseLimit(text: string): number | null | undefined {
  const clean = text.replace(/\s/g, '');
  if (clean === '') return null;
  if (!/^\d+$/.test(clean)) return undefined;
  const value = parseInt(clean, 10);
  return value > 0 ? value : null;
}

function draftsOf(limits: Record<string, number>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, limit] of Object.entries(limits)) out[name] = String(limit);
  return out;
}

export default function CategoryBudgetsScreen() {
  const { settings, setCategoryBudget, byCategory, theme } = useApp();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();

  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    draftsOf(settings.categoryBudgets)
  );

  // Visszatöltés vagy más külső változás után a mezők is frissüljenek.
  useEffect(() => {
    setDrafts(draftsOf(settings.categoryBudgets));
  }, [settings.categoryBudgets]);

  function commit(name: string) {
    const parsed = parseLimit(drafts[name] ?? '');
    if (parsed === undefined) {
      // Érvénytelen szám: visszaállunk a mentett értékre.
      setDrafts(draftsOf(settings.categoryBudgets));
      return;
    }
    if (parsed !== (settings.categoryBudgets[name] ?? null)) {
      setCategoryBudget(name, parsed);
    }
  }

  const spentOf = new Map(byCategory.map((c) => [c.name, c.sum]));
  const total = Object.values(settings.categoryBudgets).reduce((a, b) => a + b, 0);
  const monthly = settings.monthlyBudget;

  return (
    <Screen>
      {/* Androidon is `padding` kell - lásd a kezdőlap magyarázatát. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={14}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Text style={styles.backText}>‹ Vissza</Text>
          </Pressable>
          <Text style={styles.title}>Keret kategóriánként</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            Adj meg havi keretet azokra a kategóriákra, amelyekre figyelni
            szeretnél. A Kezdőlapon látod, hol tartasz bennük, és jelzünk, ha
            egy keret 80%-a elfogyott. Amit üresen hagysz, arra nincs keret.
          </Text>

          <Card style={styles.card}>
            {EXPENSE_CATEGORIES.map((cat, index) => {
              const spent = spentOf.get(cat.name) ?? 0;
              return (
                <View
                  key={cat.name}
                  style={[styles.row, index === EXPENSE_CATEGORIES.length - 1 && styles.rowLast]}
                >
                  <View
                    style={[
                      styles.bubble,
                      { backgroundColor: theme.dark ? theme.fill : cat.tint },
                    ]}
                  >
                    <Text style={styles.bubbleIcon}>{cat.icon}</Text>
                  </View>

                  <View style={styles.flex}>
                    <Text style={styles.name}>{cat.name}</Text>
                    <Text style={styles.spent}>
                      {spent > 0 ? `E hónapban ${formatHuf(spent)}` : 'E hónapban még semmi'}
                    </Text>
                  </View>

                  <TextInput
                    style={styles.input}
                    value={drafts[cat.name] ?? ''}
                    onChangeText={(text) =>
                      setDrafts((prev) => ({ ...prev, [cat.name]: text }))
                    }
                    onEndEditing={() => commit(cat.name)}
                    onSubmitEditing={() => commit(cat.name)}
                    placeholder="nincs"
                    placeholderTextColor={theme.labelTertiary}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    accessibilityLabel={`${cat.name} havi kerete forintban`}
                  />
                  <Text style={styles.currency}>Ft</Text>
                </View>
              );
            })}
          </Card>

          {total > 0 && (
            <Text style={[styles.hint, monthly !== null && total > monthly && { color: theme.negative }]}>
              {`A kategóriakeretek összege: ${formatHuf(total)}.`}
              {monthly !== null &&
                (total > monthly
                  ? ` Ez több, mint a teljes havi keret (${formatHuf(monthly)}).`
                  : ` A teljes havi keret: ${formatHuf(monthly)}.`)}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.65 },
    header: {
      paddingHorizontal: t.gap + 6,
      paddingTop: 4,
      paddingBottom: 12,
    },
    back: {
      alignSelf: 'flex-start',
      paddingVertical: 4,
    },
    backText: {
      fontSize: 16,
      fontWeight: '600',
      color: t.accent,
    },
    title: {
      fontFamily: SERIF.bold,
      fontSize: 28,
      color: t.label,
      marginTop: 4,
    },
    content: { paddingBottom: 40 },
    intro: {
      fontSize: 14,
      lineHeight: 20,
      color: t.labelSecondary,
      paddingHorizontal: t.gap + 6,
      marginBottom: 16,
    },
    card: {
      marginHorizontal: t.gap,
      paddingHorizontal: 14,
      paddingVertical: 4,
      borderRadius: 18,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.separator,
    },
    rowLast: { borderBottomWidth: 0 },
    bubble: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bubbleIcon: { fontSize: 16 },
    name: {
      fontSize: 15,
      fontWeight: '600',
      color: t.label,
    },
    spent: {
      fontSize: 12,
      color: t.labelSecondary,
      marginTop: 2,
    },
    input: {
      // Rögzített szélesség: a szövegmező különben (főleg weben) elvenné a
      // helyet a kategórianévtől. 9 999 999 Ft is kényelmesen elfér benne.
      width: 112,
      textAlign: 'right',
      fontFamily: SERIF.bold,
      fontSize: 18,
      color: t.label,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 10,
      backgroundColor: t.fill,
      fontVariant: ['tabular-nums'],
    },
    currency: {
      fontSize: 14,
      color: t.labelSecondary,
    },
    hint: {
      fontSize: 13,
      lineHeight: 19,
      color: t.labelSecondary,
      paddingHorizontal: t.gap + 6,
      marginTop: 12,
    },
  });
