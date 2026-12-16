import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { currentMonth, formatHuf, MONTH_NAMES, monthTitle } from '../lib/format';
import { goalStatus, type Goal } from '../lib/goals';
import { useApp, useThemedStyles } from '../lib/store';
import { SERIF, type Theme } from '../lib/theme';
import type { MonthRef } from '../lib/types';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { GoalProgress } from '../components/GoalProgress';
import { Screen } from '../components/Screen';

/** Ennyi hónapot kínálunk fel határidőnek, a mostanitól. */
const DEADLINE_MONTHS = 36;

function upcomingMonths(from: MonthRef, count: number): MonthRef[] {
  return Array.from({ length: count }, (_, i) => {
    const m = from.month + i;
    return { year: from.year + Math.floor(m / 12), month: m % 12 };
  });
}

/** "2027. jún." - a választóban elég a rövid alak. */
function shortMonth(ref: MonthRef): string {
  return `${ref.year}. ${MONTH_NAMES[ref.month].slice(0, 3)}.`;
}

function parseAmount(text: string): number {
  const n = parseInt(text.replace(/\s/g, ''), 10);
  return Number.isNaN(n) ? 0 : n;
}

export default function GoalsScreen() {
  const { settings, addGoal, theme } = useApp();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();

  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState<MonthRef | null>(null);

  const now = currentMonth();
  const months = upcomingMonths(now, DEADLINE_MONTHS);
  const targetValue = parseAmount(target);
  const canAdd = name.trim() !== '' && targetValue > 0;

  function submit() {
    if (!canAdd) return;
    addGoal({ name, target: targetValue, deadline });
    setName('');
    setTarget('');
    setDeadline(null);
  }

  return (
    <Screen>
      {/* Androidon is `padding` kell - lásd a kezdőlap magyarázatát. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={14}
            accessibilityRole="button"
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Text style={styles.backText}>‹ Vissza</Text>
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">
            Megtakarítási célok
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            Nyaralás, új telefon, tartalék. Írd be, mennyit tettél félre, és kiszámolom, havonta
            mennyi kell még, hogy határidőre meglegyen.
          </Text>

          {settings.goals.length === 0 ? (
            <EmptyState
              icon="🐷"
              title="Még nincs megtakarítási cél"
              text="Vedd fel az elsőt lent."
            />
          ) : (
            settings.goals.map((goal) => <GoalItem key={goal.id} goal={goal} />)
          )}

          <Text style={styles.sectionTitle}>Új cél</Text>

          <Card style={styles.formCard}>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Megnevezés</Text>
              <TextInput
                accessibilityLabel="A cél megnevezése"
                style={styles.textInput}
                value={name}
                onChangeText={setName}
                placeholder="pl. Nyaralás"
                placeholderTextColor={theme.labelTertiary}
                returnKeyType="next"
                maxLength={40}
              />
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Célösszeg</Text>
              <TextInput
                accessibilityLabel="Célösszeg forintban"
                style={styles.textInput}
                value={target}
                onChangeText={setTarget}
                placeholder="0"
                placeholderTextColor={theme.labelTertiary}
                keyboardType="number-pad"
                returnKeyType="done"
              />
              <Text style={styles.unit}>Ft</Text>
            </View>

            <Text style={styles.dayLabel}>Meddig gyűljön össze?</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {[null, ...months].map((m) => {
                const selected =
                  m === null
                    ? deadline === null
                    : deadline !== null && deadline.year === m.year && deadline.month === m.month;
                return (
                  <Pressable
                    key={m === null ? 'none' : `${m.year}-${m.month}`}
                    onPress={() => setDeadline(m)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={m === null ? 'Nincs határidő' : `${monthTitle(m)} végéig`}
                    style={({ pressed }) => [
                      styles.chip,
                      { backgroundColor: selected ? theme.accent : theme.fill },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextOn]}>
                      {m === null ? 'Nincs határidő' : shortMonth(m)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={submit}
              disabled={!canAdd}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canAdd }}
              style={({ pressed }) => [
                styles.addButton,
                { backgroundColor: canAdd ? theme.accent : theme.fill },
                pressed && canAdd && styles.pressed,
              ]}
            >
              <Text style={[styles.addText, !canAdd && styles.addTextOff]}>Cél hozzáadása</Text>
            </Pressable>
          </Card>

          <Text style={styles.hint}>
            A félretett pénz nem tétel: nem számít bele a havi kiadásokba és a keretbe, hiszen nem
            költötted el. A célok a biztonsági mentésbe is bekerülnek.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function GoalItem({ goal }: { goal: Goal }) {
  const { depositToGoal, removeGoal, theme } = useApp();
  const styles = useThemedStyles(makeStyles);
  const [amount, setAmount] = useState('');

  const value = parseAmount(amount);
  const canMove = value > 0;
  const status = goalStatus(goal, currentMonth());

  function move(sign: 1 | -1) {
    if (!canMove) return;
    depositToGoal(goal.id, sign * value);
    setAmount('');
  }

  function confirmRemove() {
    Alert.alert(
      'Törlöd a célt?',
      `„${goal.name}" és a hozzá félretett ${formatHuf(goal.saved)} nyilvántartása törlődik. A tételeidet ez nem érinti.`,
      [
        { text: 'Mégse', style: 'cancel' },
        { text: 'Törlés', style: 'destructive', onPress: () => removeGoal(goal.id) },
      ]
    );
  }

  return (
    <Card style={styles.goalCard}>
      <View style={styles.goalTop}>
        <View style={styles.flex}>
          <GoalProgress goal={goal} status={status} />
        </View>
        <Pressable
          onPress={confirmRemove}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`${goal.name}: cél törlése`}
          style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
        >
          <Text style={styles.deleteText}>×</Text>
        </Pressable>
      </View>

      <View style={styles.moveRow}>
        <TextInput
          accessibilityLabel={`${goal.name}: összeg forintban`}
          style={styles.moveInput}
          value={amount}
          onChangeText={setAmount}
          placeholder="Összeg"
          placeholderTextColor={theme.labelTertiary}
          keyboardType="number-pad"
          returnKeyType="done"
        />
        <Pressable
          onPress={() => move(-1)}
          disabled={!canMove || goal.saved === 0}
          accessibilityRole="button"
          accessibilityLabel={`Kivettem ${goal.name} céljából`}
          accessibilityState={{ disabled: !canMove || goal.saved === 0 }}
          style={({ pressed }) => [
            styles.moveButton,
            { backgroundColor: theme.fill },
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.moveText,
              { color: canMove && goal.saved > 0 ? theme.label : theme.labelTertiary },
            ]}
          >
            − Kivettem
          </Text>
        </Pressable>
        <Pressable
          onPress={() => move(1)}
          disabled={!canMove}
          accessibilityRole="button"
          accessibilityLabel={`Félretettem ${goal.name} céljára`}
          accessibilityState={{ disabled: !canMove }}
          style={({ pressed }) => [
            styles.moveButton,
            { backgroundColor: canMove ? theme.income : theme.fill },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.moveText, { color: canMove ? '#FFFFFF' : theme.labelTertiary }]}>
            + Félretettem
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.65 },
    header: {
      paddingHorizontal: t.gap + 6,
      paddingTop: 4,
      paddingBottom: 10,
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
    content: {
      paddingBottom: 40,
    },
    intro: {
      fontSize: 14,
      lineHeight: 20,
      color: t.labelSecondary,
      paddingHorizontal: t.gap + 6,
      marginBottom: 16,
    },
    goalCard: {
      marginHorizontal: t.gap,
      marginBottom: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    goalTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    delete: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: t.fill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteText: {
      fontSize: 16,
      lineHeight: 18,
      color: t.labelSecondary,
    },
    moveRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 12,
    },
    moveInput: {
      flex: 1,
      minWidth: 70,
      fontSize: 16,
      color: t.label,
      backgroundColor: t.fill,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    moveButton: {
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    moveText: {
      fontSize: 14,
      fontWeight: '700',
    },
    sectionTitle: {
      fontFamily: SERIF.semibold,
      fontSize: 19,
      color: t.label,
      paddingHorizontal: t.gap + 6,
      marginTop: 24,
      marginBottom: 12,
    },
    formCard: {
      marginHorizontal: t.gap,
      paddingHorizontal: t.gap + 2,
      paddingTop: 4,
      paddingBottom: t.gap,
    },
    fieldRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 50,
      gap: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.separator,
    },
    fieldLabel: {
      fontSize: 16,
      color: t.labelSecondary,
    },
    textInput: {
      flex: 1,
      fontSize: 16,
      color: t.label,
      textAlign: 'right',
      paddingVertical: 8,
    },
    unit: {
      fontSize: 16,
      color: t.labelSecondary,
    },
    dayLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: t.labelSecondary,
      marginTop: 14,
      marginBottom: 8,
    },
    chipRow: {
      gap: 8,
      paddingBottom: 14,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 999,
    },
    chipText: {
      fontSize: 14,
      fontWeight: '600',
      color: t.label,
    },
    chipTextOn: { color: '#FFFFFF' },
    addButton: {
      borderRadius: 16,
      paddingVertical: 15,
      alignItems: 'center',
    },
    addText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
    },
    addTextOff: {
      color: t.labelTertiary,
    },
    hint: {
      fontSize: 13,
      lineHeight: 19,
      color: t.labelSecondary,
      paddingHorizontal: t.gap + 6,
      marginTop: 16,
    },
  });
