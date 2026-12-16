import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { currentMonth } from '../lib/format';
import { goalStatus } from '../lib/goals';
import { useApp, useThemedStyles } from '../lib/store';
import type { Theme } from '../lib/theme';
import { Card } from './Card';
import { GoalProgress } from './GoalProgress';

/**
 * A megtakarítási célok a Kezdőlapon. Cél nélkül nem jelenik meg: a
 * Profil fülön van a belépője, a Kezdőlapot nem zsúfoljuk felhívással.
 */
export function GoalsCard() {
  const { settings } = useApp();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();

  if (settings.goals.length === 0) return null;

  const now = currentMonth();

  return (
    <Pressable
      onPress={() => router.push('/goals')}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityHint="Félretett összeg rögzítése és a célok kezelése"
    >
      <Card style={styles.card}>
        <Text style={styles.label}>Megtakarítási célok</Text>
        {settings.goals.map((goal) => (
          <View key={goal.id} style={styles.row}>
            <GoalProgress goal={goal} status={goalStatus(goal, now)} />
          </View>
        ))}
      </Card>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    pressed: { opacity: 0.7 },
    wrap: {
      paddingHorizontal: t.gap,
      marginBottom: t.gap,
    },
    card: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 6,
      borderRadius: 18,
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: t.labelSecondary,
      marginBottom: 4,
    },
    row: {
      paddingVertical: 10,
    },
  });
