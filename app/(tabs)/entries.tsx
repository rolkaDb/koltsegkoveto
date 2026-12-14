import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../lib/categories';
import { formatHuf } from '../../lib/format';
import {
  EMPTY_QUERY,
  isActive,
  searchEntries,
  sumEntries,
  type SearchPeriod,
  type SearchQuery,
} from '../../lib/search';
import { useApp, useThemedStyles } from '../../lib/store';
import type { Theme } from '../../lib/theme';
import { EmptyState } from '../../components/EmptyState';
import { EntryRow } from '../../components/EntryRow';
import { MonthNav } from '../../components/MonthNav';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';

const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export default function EntriesScreen() {
  const { entries, monthEntries, income, spent, month, settings, theme } = useApp();
  const styles = useThemedStyles(makeStyles);

  const [query, setQuery] = useState<SearchQuery>(EMPTY_QUERY);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const searching = isActive(query);

  // Keresés nélkül a megszokott havi lista és összesítés marad.
  const results = useMemo(
    () => (searching ? searchEntries(entries, query, month) : monthEntries),
    [searching, entries, query, month, monthEntries]
  );
  const totals = useMemo(
    () => (searching ? sumEntries(results, settings.currencies) : { income, spent }),
    [searching, results, settings.currencies, income, spent]
  );

  const update = (patch: Partial<SearchQuery>) => setQuery((prev) => ({ ...prev, ...patch }));
  const filterCount = (query.period !== 'month' ? 1 : 0) + (query.category !== null ? 1 : 0);

  const scopeText =
    query.period === 'all'
      ? 'az összes tétel között'
      : query.period === 'year'
        ? `${month.year} egészében`
        : 'a nézett hónapban';

  return (
    <Screen title="Tételek">
      <MonthNav />

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={query.text}
            onChangeText={(text) => update({ text })}
            placeholder="Keresés a tételekben"
            placeholderTextColor={theme.labelTertiary}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Keresés a tételekben"
          />
          {query.text !== '' && (
            <Pressable
              onPress={() => update({ text: '' })}
              hitSlop={10}
              accessibilityLabel="Keresőszöveg törlése"
            >
              <Text style={styles.clearIcon}>✕</Text>
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={() => setFiltersOpen((open) => !open)}
          style={({ pressed }) => [
            styles.filterButton,
            (filtersOpen || filterCount > 0) && { backgroundColor: theme.accentSoft },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Szűrők"
          accessibilityState={{ expanded: filtersOpen }}
        >
          <Text style={[styles.filterText, filterCount > 0 && { color: theme.accent }]}>
            Szűrők{filterCount > 0 ? ` (${filterCount})` : ''}
          </Text>
        </Pressable>
      </View>

      {filtersOpen && (
        <View style={styles.filters}>
          <Segmented<SearchPeriod>
            value={query.period}
            onChange={(period) => update({ period })}
            options={[
              { value: 'month', label: 'E hónap' },
              { value: 'year', label: String(month.year) },
              { value: 'all', label: 'Mindig' },
            ]}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            <Chip
              label="Minden kategória"
              selected={query.category === null}
              onPress={() => update({ category: null })}
            />
            {ALL_CATEGORIES.map((cat) => (
              <Chip
                key={cat.name}
                label={`${cat.icon} ${cat.name}`}
                selected={query.category === cat.name}
                onPress={() =>
                  update({ category: query.category === cat.name ? null : cat.name })
                }
              />
            ))}
          </ScrollView>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          results.length > 0 ? (
            <View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryText}>
                  {results.length} {searching ? 'találat' : 'tétel'}
                </Text>
                <Text style={styles.summaryText}>
                  +{formatHuf(totals.income)} · −{formatHuf(totals.spent)}
                </Text>
              </View>
              {searching && (
                <View style={styles.scopeRow}>
                  <Text style={styles.scopeText}>Keresés {scopeText}</Text>
                  <Pressable
                    onPress={() => setQuery(EMPTY_QUERY)}
                    hitSlop={10}
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <Text style={styles.resetText}>Alaphelyzet</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : null
        }
        ListEmptyComponent={
          searching ? (
            <EmptyState
              icon="🔎"
              title="Nincs találat"
              text={`Nincs a feltételeknek megfelelő tétel ${scopeText}. Próbáld tágabb időszakkal a Szűrőknél.`}
            />
          ) : (
            <EmptyState
              icon="🌤️"
              title="Üres a hónap"
              text="Ebben a hónapban nincs rögzített tétel. A Kezdőlapon tudsz újat felvenni."
            />
          )
        }
        renderItem={({ item }) => (
          <EntryRow entry={item} showYear={searching && query.period === 'all'} />
        )}
      />
    </Screen>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { theme } = useApp();
  const styles = useThemedStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: theme.accent, borderColor: theme.accent },
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    pressed: { opacity: 0.65 },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: t.gap,
      marginTop: 12,
    },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: t.card,
      borderRadius: 14,
      paddingHorizontal: 12,
    },
    searchIcon: { fontSize: 14 },
    searchInput: {
      flex: 1,
      minWidth: 0,
      fontSize: 15,
      color: t.label,
      paddingVertical: 10,
    },
    clearIcon: {
      fontSize: 14,
      color: t.labelSecondary,
      paddingHorizontal: 2,
    },
    filterButton: {
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: t.card,
    },
    filterText: {
      fontSize: 14,
      fontWeight: '600',
      color: t.label,
    },
    filters: {
      paddingHorizontal: t.gap,
      marginTop: 10,
      gap: 10,
    },
    chips: {
      gap: 8,
      paddingRight: t.gap,
    },
    chip: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: t.separator,
      backgroundColor: t.card,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    chipText: {
      fontSize: 13,
      fontWeight: '600',
      color: t.label,
    },
    chipTextOn: { color: '#FFFFFF' },
    content: {
      paddingTop: 16,
      paddingBottom: 32,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: t.gap + 4,
      marginBottom: 10,
    },
    summaryText: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      color: t.labelSecondary,
      fontVariant: ['tabular-nums'],
    },
    scopeRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: t.gap + 4,
      marginTop: -4,
      marginBottom: 10,
    },
    scopeText: {
      fontSize: 12,
      color: t.labelSecondary,
    },
    resetText: {
      fontSize: 13,
      fontWeight: '600',
      color: t.accent,
    },
  });
