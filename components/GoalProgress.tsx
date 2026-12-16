import { StyleSheet, Text, View } from 'react-native';

import { formatHuf, monthTitle } from '../lib/format';
import type { Goal, GoalStatus } from '../lib/goals';
import { useApp, useThemedStyles } from '../lib/store';
import type { Theme } from '../lib/theme';

/** Egy mondat a cél állásáról - ezt látja a sáv alatt, és ezt hallja a TalkBack. */
export function goalSummary(goal: Goal, status: GoalStatus): string {
  if (status.done) {
    return goal.saved > goal.target
      ? `Megvan! ${formatHuf(goal.saved - goal.target)} még rá is tettél.`
      : 'Megvan! 🎉';
  }
  if (!goal.deadline) return `Még ${formatHuf(status.remaining)} hiányzik.`;
  if (status.overdue) {
    return `Lejárt a határidő (${monthTitle(goal.deadline)}), még ${formatHuf(status.remaining)} hiányzik.`;
  }
  const until = `${monthTitle(goal.deadline)} végéig`;
  return status.monthsLeft === 1
    ? `Ebben a hónapban még ${formatHuf(status.remaining)} kell (${until}).`
    : `Havonta ${formatHuf(status.perMonth ?? 0)} kell, hogy ${until} meglegyen.`;
}

/**
 * Egy cél neve, állása és sávja. A Kezdőlap kártyája és a Célok képernyő
 * is ezt használja, hogy a kettő ugyanúgy nézzen ki és ugyanazt mondja.
 */
export function GoalProgress({ goal, status }: { goal: Goal; status: GoalStatus }) {
  const { theme } = useApp();
  const styles = useThemedStyles(makeStyles);

  const color = status.done ? theme.income : status.overdue ? theme.negative : theme.accent;
  const percent = Math.round(status.share * 100);
  const summary = goalSummary(goal, status);

  return (
    <View
      accessible
      accessibilityLabel={`${goal.name}: ${formatHuf(goal.saved)} félretéve a ${formatHuf(goal.target)}-ból, ${percent}%. ${summary}`}
    >
      <View style={styles.top}>
        <Text style={[styles.name, styles.flex]} numberOfLines={1}>
          {goal.name}
        </Text>
        <Text style={styles.amounts}>
          {formatHuf(goal.saved)}
          <Text style={styles.target}> / {formatHuf(goal.target)}</Text>
        </Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { backgroundColor: color, width: `${percent}%` }]} />
      </View>

      <Text style={[styles.summary, (status.done || status.overdue) && { color }]}>{summary}</Text>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    name: {
      fontSize: 16,
      fontWeight: '600',
      color: t.label,
    },
    amounts: {
      fontSize: 14,
      fontWeight: '700',
      color: t.label,
      fontVariant: ['tabular-nums'],
    },
    target: {
      fontWeight: '500',
      color: t.labelSecondary,
    },
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: t.fill,
      overflow: 'hidden',
      marginTop: 8,
    },
    fill: {
      height: '100%',
      borderRadius: 4,
    },
    summary: {
      fontSize: 12,
      color: t.labelSecondary,
      marginTop: 6,
    },
  });
