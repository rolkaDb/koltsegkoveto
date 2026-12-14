/**
 * Táblázatos (CSV) kimentés: a tételek Excelben, Google Táblázatokban,
 * LibreOffice-ban megnyithatók.
 *
 * Ez nem a mentés helyett van, hanem mellette: visszatölteni a JSON-mentést
 * lehet, ezt nem. Ezért csak a tételek kerülnek bele, a beállítások nem.
 *
 * A magyar Excelhez igazodunk:
 * - pontosvessző az elválasztó, mert magyar területi beállításnál a vessző
 *   a tizedesjel, és az Excel a pontosvesszőt várja;
 * - tizedesvessző a számokban;
 * - UTF-8 BOM az elején, különben az Excel az ékezeteket elrontja.
 */
import { dayKeyOf } from './format';
import { BASE_CURRENCY, toBase, type Currency } from './money';
import type { Entry } from './types';

const SEPARATOR = ';';
const BOM = '﻿';

export const CSV_HEADER = [
  'Dátum',
  'Típus',
  'Kategória',
  'Összeg',
  'Pénznem',
  'Összeg (Ft)',
  'Megjegyzés',
] as const;

/** Mezőt idézőjelbe tesz, ha elválasztó, idézőjel vagy sortörés van benne. */
export function csvField(value: string): string {
  if (/[;"\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/**
 * Szöveges mező (kategória, megjegyzés). Ha képletnek látszana (`=`, `+`,
 * `@`, vagy `-` és nem szám), egy aposztróf kerül elé: különben az Excel
 * képletként futtatná a megjegyzést, ahelyett hogy megjelenítené.
 */
export function csvText(value: string): string {
  const looksLikeFormula = /^[=+@\t]/.test(value) || /^-(?![\d,.])/.test(value);
  return csvField(looksLikeFormula ? `'${value}` : value);
}

/**
 * Szám tizedesvesszővel, ezres tagolás nélkül - így a táblázatkezelő számként
 * ismeri fel, és lehet vele számolni. Legfeljebb két tizedes.
 */
export function csvNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

/**
 * Az egész CSV szöveg, dátum szerint növekvő sorrendben (ahogy egy
 * táblázatban természetes). Windows-sortörés, mert azt minden
 * táblázatkezelő érti.
 */
export function entriesToCsv(entries: readonly Entry[], currencies: Currency[]): string {
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => {
      const code = e.currency ?? BASE_CURRENCY;
      return [
        dayKeyOf(e.date),
        e.kind === 'income' ? 'Bevétel' : 'Kiadás',
        csvText(e.category),
        csvNumber(e.amount),
        code,
        csvNumber(toBase(e.amount, code, currencies)),
        csvText(e.note),
      ].join(SEPARATOR);
    });

  return BOM + [CSV_HEADER.join(SEPARATOR), ...rows].join('\r\n') + '\r\n';
}
