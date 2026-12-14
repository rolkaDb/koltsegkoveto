import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { BackupError } from './backup';
import { entriesToCsv } from './csv';
import { dayKey } from './format';
import type { Currency } from './money';
import type { Entry } from './types';

/**
 * A CSV kiírása: ugyanaz a két út, mint a mentésnél (mappába Androidon,
 * megosztón át mindenhol). A fájlkezelés itt van, hogy a `csv.ts` tiszta,
 * tesztelhető maradjon.
 */

const MIME = 'text/csv';

/** pl. koltsegveto-tetelek-2026-12-14.csv */
export function csvFileName(now = new Date()): string {
  return `koltsegveto-tetelek-${dayKey(now)}.csv`;
}

function isCancel(error: unknown): boolean {
  return error instanceof Error && /cancel/i.test(error.message);
}

/** @returns a fájl neve, vagy `null`, ha a felhasználó megszakította */
export async function saveCsvToFolder(
  entries: readonly Entry[],
  currencies: Currency[]
): Promise<string | null> {
  let folder: Awaited<ReturnType<typeof Directory.pickDirectoryAsync>>;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (isCancel(error)) return null;
    throw new BackupError('A mappaválasztó nem nyílt meg.');
  }

  try {
    const name = csvFileName();
    folder.createFile(name, MIME).write(entriesToCsv(entries, currencies));
    return name;
  } catch {
    throw new BackupError(
      'Ebbe a mappába nem sikerült írni. Válassz egy másikat, pl. a Documents mappát.'
    );
  }
}

/** @returns a fájl neve, vagy `null`, ha a megosztás nem elérhető */
export async function shareCsv(
  entries: readonly Entry[],
  currencies: Currency[]
): Promise<string | null> {
  const name = csvFileName();
  const file = new File(Paths.cache, name);

  if (file.exists) file.delete();
  file.create();
  file.write(entriesToCsv(entries, currencies));

  if (!(await Sharing.isAvailableAsync())) return null;

  await Sharing.shareAsync(file.uri, {
    mimeType: MIME,
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Költségvető tételek (CSV)',
  });

  return name;
}
