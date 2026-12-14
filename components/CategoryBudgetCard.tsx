import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { BudgetLevel, CategoryBudgetStatus } from '../lib/budget';
import { categoryOf } from '../lib/categories';
import { formatHuf } from '../lib/format';
import { useApp, useThemedStyles } from '../lib/store';
import type { Theme } from '../lib/theme';
import { Card } from './Card';

/**
 * Figyelmeztető szín a 80% fölötti keretekhez. A témában nincs ilyen, és
 * palettától függetlenül borostyánnak kell lennie - mint a közlekedési
 * lámpánál, a jelentése a fontos, nem a harmónia.
 */
const NEAR_COLOR = '#D9822B';

function colorOf(level: BudgetLevel, theme: Theme): string {
  if (level === 'over') return theme.negative;
  if (level === 'near') return NEAR_COLOR;
  return theme.accent;
}

/**
 * A kategóriakeretek állapota a Kezdőlapon. Ha nincs egy sem beállítva,
 * nem jelenik meg - a havi keret kártyája már felhívja a figyelmet a
 * keretekre, két felhívás egymás alatt tolakodó lenne.
 */
export function CategoryBudgetCard() {
  const { categoryBudgets } = useApp();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();

  if (categoryBudgets.length === 0) return null;

  const over = categoryBudgets.filter((c) => c.level === 'over').length;
  const near = categoryBudgets.filter((c) => c.level === 'near').length;

  const summary =
    over > 0
      ? `${over} túllépve`
      : near > 0
        ? `${near} a vége felé`
        : 'Minden rendben';

  return (
    <Pressable
      onPress={() => router.push('/category-budgets')}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityHint="A kategóriakeretek beállítása"
    >
      <Card style={styles.card}>
        <View style={styles.top}>
          <Text style={[styles.label, styles.flex]}>Keret kategóriánként</Text>
          <Text style={styles.summary}>{summary}</Text>
        </View>

        {categoryBudgets.map((item) => (
          <BudgetRow key={item.name} item={item} />
        ))}
      </Card>
    </Pressable>
  );
}

function BudgetRow({ item }: { item: CategoryBudgetStatus }) {
  const { theme } = useApp();
  const styles = useThemedStyles(makeStyles);

  const cat = categoryOf(item.name, 'expense');
  const color = colorOf(item.level, theme);

  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <Text style={styles.icon}>{cat.icon}</Text>
        <Text style={[styles.name, styles.flex]} numberOfLines={1}>
          {cat.name}
        </Text>
        <Text style={styles.amounts}>
          {formatHuf(item.spent)}
          <Text style={styles.limit}> / {formatHuf(item.limit)}</Text>
        </Text>
      </View>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: color,
              // 100%-nál levágjuk, hogy ne lógjon ki a sávból.
              width: `${Math.min(Math.max(item.share * 100, 0), 100)}%`,
            },
          ]}
        />
      </View>

      <Text style={[styles.footer, item.level !== 'ok' && { color }]}>
        {item.level === 'over'
          ? `${formatHuf(-item.remaining)} túllépés`
          : `Még ${formatHuf(item.remaining)} fér bele (${Math.round(item.share * 100)}%)`}
      </Text>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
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
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 4,
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: t.labelSecondary,
    },
    summary: {
      fontSize: 13,
      fontWeight: '600',
      color: t.labelSecondary,
    },
    row: {
      paddingVertical: 10,
    },
    rowTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    icon: { fontSize: 16 },
    name: {
      fontSize: 15,
      fontWeight: '600',
      color: t.label,
    },
    amounts: {
      fontSize: 14,
      fontWeight: '700',
      color: t.label,
      fontVariant: ['tabular-nums'],
    },
    limit: {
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
    footer: {
      fontSize: 12,
      color: t.labelSecondary,
      marginTop: 6,
    },
  });
