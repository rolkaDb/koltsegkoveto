import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { useApp, useThemedStyles } from '../../lib/store';
import type { Theme } from '../../lib/theme';
import { BalanceHeader } from '../../components/BalanceHeader';
import { CategoryBar } from '../../components/CategoryBar';
import { EmptyState } from '../../components/EmptyState';
import { IncomeExpenseChart } from '../../components/IncomeExpenseChart';
import { MonthNav } from '../../components/MonthNav';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { YearOverview } from '../../components/YearOverview';

type View = 'month' | 'year';

export default function StatsScreen() {
  const { byCategory } = useApp();
  const styles = useThemedStyles(makeStyles);
  const [view, setView] = useState<View>('month');

  return (
    <Screen title="Statisztika">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Segmented<View>
          value={view}
          onChange={setView}
          style={styles.switch}
          options={[
            { value: 'month', label: 'Havi' },
            { value: 'year', label: 'Éves' },
          ]}
        />

        {view === 'year' ? (
          <YearOverview />
        ) : (
          <>
            <MonthNav />
            <BalanceHeader />
            <IncomeExpenseChart />

            {byCategory.length === 0 ? (
              <EmptyState
                icon="📊"
                title="Nincs mit összegezni"
                text="Rögzíts néhány kiadást, és itt látod, mire megy el a pénz."
              />
            ) : (
              <>
                <Text style={styles.sectionLabel}>A kiadások megoszlása</Text>
                {byCategory.map((item) => (
                  <CategoryBar key={item.name} item={item} />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    content: {
      paddingBottom: 32,
    },
    switch: {
      marginHorizontal: t.gap,
      marginTop: 4,
      marginBottom: 12,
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
