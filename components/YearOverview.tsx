import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { formatHuf, MONTH_NAMES } from '../lib/format';
import { useApp, useThemedStyles } from '../lib/store';
import { SERIF, type Theme } from '../lib/theme';
import { changePercent, yearSummary, type MonthTotal } from '../lib/yearly';
import { Card } from './Card';
import { CategoryBar } from './CategoryBar';
import { EmptyState } from './EmptyState';

const MONTH_LETTERS = ['J', 'F', 'M', 'Á', 'M', 'J', 'J', 'A', 'Sz', 'O', 'N', 'D'];
const CHART_HEIGHT = 130;

/** Az éves nézet a Statisztika fülön: összegek, havi oszlopok, átlag, kategóriák. */
export function YearOverview() {
  const { entries, month, settings, theme } = useApp();
  const styles = useThemedStyles(makeStyles);
  const [year, setYear] = useState(month.year);

  const s = useMemo(
    () => yearSummary(entries, year, settings.currencies),
    [entries, year, settings.currencies]
  );

  const change =
    s.avgSpent !== null && s.prevAvgSpent !== null
      ? changePercent(s.avgSpent, s.prevAvgSpent)
      : null;

  return (
    <View>
      <View style={styles.nav}>
        <Pressable
          onPress={() => setYear((y) => y - 1)}
          hitSlop={12}
          accessibilityLabel="Előző év"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.navArrow}>‹</Text>
        </Pressable>
        <Text style={styles.navTitle}>{year}</Text>
        <Pressable
          onPress={() => setYear((y) => y + 1)}
          hitSlop={12}
          accessibilityLabel="Következő év"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.navArrow}>›</Text>
        </Pressable>
      </View>

      {!s.hasData ? (
        <EmptyState
          icon="🗓️"
          title="Ebben az évben nincs tétel"
          text="Lapozz egy másik évre, vagy rögzíts tételeket, és itt látod az év képét."
        />
      ) : (
        <>
          <Card style={styles.card}>
            <View style={styles.totals}>
              <Total label="Bevétel" value={s.income} color={theme.income} />
              <Total label="Kiadás" value={s.spent} color={theme.accent} />
              <Total
                label="Egyenleg"
                value={s.balance}
                color={s.balance < 0 ? theme.negative : theme.label}
              />
            </View>

            <MonthBars months={s.months} />

            <View style={styles.legend}>
              <View style={[styles.dot, { backgroundColor: theme.income }]} />
              <Text style={styles.legendText}>Bevétel</Text>
              <View style={[styles.dot, { backgroundColor: theme.accent }]} />
              <Text style={styles.legendText}>Kiadás</Text>
            </View>
          </Card>

          {(s.avgSpent !== null || s.topMonth !== null) && (
            <Card style={styles.card}>
              {s.avgSpent !== null && (
                <Fact
                  label="Átlagos havi kiadás"
                  value={formatHuf(s.avgSpent)}
                  note={
                    s.monthsCounted < 12 ? `az eddigi ${s.monthsCounted} hónap alapján` : undefined
                  }
                />
              )}
              {change !== null && (
                <Fact
                  label={`Az előző évhez (${year - 1}) képest`}
                  value={change === 0 ? 'ugyanannyi' : `${change > 0 ? '+' : ''}${change}%`}
                  valueColor={change > 0 ? theme.negative : change < 0 ? theme.income : undefined}
                  note={`ott havonta átlagosan ${formatHuf(s.prevAvgSpent ?? 0)}`}
                />
              )}
              {s.topMonth !== null && (
                <Fact
                  label="Legtöbbet költött hónap"
                  value={MONTH_NAMES[s.topMonth.month]}
                  note={formatHuf(s.topMonth.spent)}
                  last
                />
              )}
            </Card>
          )}

          {s.byCategory.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>A kiadások megoszlása az évben</Text>
              {s.byCategory.map((item) => (
                <CategoryBar key={item.name} item={item} />
              ))}
            </>
          )}
        </>
      )}
    </View>
  );
}

function Total({ label, value, color }: { label: string; value: number; color: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.total}>
      <Text style={styles.totalLabel}>{label}</Text>
      <Text style={[styles.totalValue, { color }]} numberOfLines={1}>
        {formatHuf(value)}
      </Text>
    </View>
  );
}

function Fact({
  label,
  value,
  note,
  valueColor,
  last = false,
}: {
  label: string;
  value: string;
  note?: string;
  valueColor?: string;
  last?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.fact, last && styles.factLast]}>
      <View style={styles.flex}>
        <Text style={styles.factLabel}>{label}</Text>
        {note !== undefined && <Text style={styles.factNote}>{note}</Text>}
      </View>
      <Text style={[styles.factValue, valueColor !== undefined && { color: valueColor }]}>
        {value}
      </Text>
    </View>
  );
}

/**
 * Havi oszloppár (bevétel és kiadás) a 12 hónapra. A szélességet mérés
 * után kapjuk meg (`onLayout`), így minden képernyőn kitölti a kártyát.
 */
function MonthBars({ months }: { months: MonthTotal[] }) {
  const { theme } = useApp();
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);

  const max = Math.max(1, ...months.map((m) => Math.max(m.income, m.spent)));
  const slot = width / 12;
  const bar = Math.max(2, Math.min(9, slot * 0.32));
  const gap = 2;

  const heightOf = (value: number) => (value > 0 ? Math.max(2, (value / max) * CHART_HEIGHT) : 0);

  return (
    <View
      style={styles.chart}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityLabel="Havi bevétel és kiadás oszlopdiagramon"
    >
      {width > 0 && (
        <Svg width={width} height={CHART_HEIGHT}>
          {/* Alapvonal */}
          <Rect x={0} y={CHART_HEIGHT - 1} width={width} height={1} fill={theme.separator} />
          {months.map((m) => {
            const center = slot * m.month + slot / 2;
            const hIncome = heightOf(m.income);
            return (
              <Rect
                key={`i${m.month}`}
                x={center - bar - gap / 2}
                y={CHART_HEIGHT - hIncome}
                width={bar}
                height={hIncome}
                rx={2}
                fill={theme.income}
              />
            );
          })}
          {months.map((m) => {
            const center = slot * m.month + slot / 2;
            const hSpent = heightOf(m.spent);
            return (
              <Rect
                key={`s${m.month}`}
                x={center + gap / 2}
                y={CHART_HEIGHT - hSpent}
                width={bar}
                height={hSpent}
                rx={2}
                fill={theme.accent}
              />
            );
          })}
        </Svg>
      )}
      <View style={styles.monthRow}>
        {MONTH_LETTERS.map((letter, i) => (
          <Text key={i} style={styles.monthLetter}>
            {letter}
          </Text>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.6 },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 28,
      marginTop: 4,
      marginBottom: 12,
    },
    navArrow: {
      fontSize: 26,
      color: t.accent,
      paddingHorizontal: 8,
    },
    navTitle: {
      fontFamily: SERIF.bold,
      fontSize: 22,
      color: t.label,
      fontVariant: ['tabular-nums'],
    },
    card: {
      marginHorizontal: t.gap,
      marginBottom: t.gap,
      paddingHorizontal: 16,
      paddingVertical: 16,
      borderRadius: 18,
    },
    // Egymás alatt, nem egymás mellett: egy év összegei hétjegyűek, három
    // oszlopban nem férnének ki olvashatóan.
    totals: {
      marginBottom: 16,
    },
    total: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      paddingVertical: 3,
    },
    totalLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: t.labelSecondary,
    },
    totalValue: {
      fontFamily: SERIF.bold,
      fontSize: 19,
      fontVariant: ['tabular-nums'],
    },
    chart: {},
    monthRow: {
      flexDirection: 'row',
      marginTop: 6,
    },
    monthLetter: {
      flex: 1,
      textAlign: 'center',
      fontSize: 11,
      fontWeight: '600',
      color: t.labelSecondary,
    },
    legend: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 12,
    },
    dot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      marginLeft: 6,
    },
    legendText: {
      fontSize: 12,
      color: t.labelSecondary,
    },
    fact: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.separator,
    },
    factLast: { borderBottomWidth: 0 },
    factLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: t.label,
    },
    factNote: {
      fontSize: 12,
      color: t.labelSecondary,
      marginTop: 2,
    },
    factValue: {
      fontFamily: SERIF.bold,
      fontSize: 17,
      color: t.label,
      fontVariant: ['tabular-nums'],
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: t.labelSecondary,
      marginLeft: t.gap + 4,
      marginBottom: 10,
    },
  });
