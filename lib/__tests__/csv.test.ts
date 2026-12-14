import { CSV_HEADER, csvField, csvNumber, csvText, entriesToCsv } from '../csv';
import type { Entry } from '../types';

function e(id: string, over: Partial<Entry>): Entry {
  return {
    id,
    amount: 1000,
    category: 'Élelmiszer',
    note: '',
    date: '2026-12-10T12:00:00.000Z',
    kind: 'expense',
    ...over,
  };
}

describe('csvField', () => {
  it('egyszerű szöveget változatlanul hagy', () => {
    expect(csvField('Tesco')).toBe('Tesco');
  });

  it('pontosvesszőt, idézőjelet, sortörést idézőjelbe tesz', () => {
    expect(csvField('a;b')).toBe('"a;b"');
    expect(csvField('20" tévé')).toBe('"20"" tévé"');
    expect(csvField('két\nsor')).toBe('"két\nsor"');
  });
});

describe('csvText', () => {
  it('a képletnek látszó szöveg elé aposztrófot tesz', () => {
    expect(csvText('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvText('+36 30 123')).toBe("'+36 30 123");
    expect(csvText('@valaki')).toBe("'@valaki");
    expect(csvText('-nem szám')).toBe("'-nem szám");
  });

  it('a negatív számot és a sima szöveget békén hagyja', () => {
    expect(csvText('-500')).toBe('-500');
    expect(csvText('mozi')).toBe('mozi');
  });
});

describe('csvNumber', () => {
  it('tizedesvesszővel, ezres tagolás nélkül', () => {
    expect(csvNumber(12500)).toBe('12500');
    expect(csvNumber(12.5)).toBe('12,5');
    expect(csvNumber(1 / 3)).toBe('0,33');
  });
});

describe('entriesToCsv', () => {
  const csv = entriesToCsv(
    [
      e('2', { amount: 30, currency: 'EUR', category: 'Étterem', note: 'pizza; kóla', date: '2026-12-11T12:00:00.000Z' }),
      e('1', { amount: 450000, kind: 'income', category: 'Fizetés', note: 'december', date: '2026-12-05T12:00:00.000Z' }),
    ],
    [{ code: 'EUR', rate: 401.5 }]
  );
  const lines = csv.replace('﻿', '').trimEnd().split('\r\n');

  it('BOM-mal kezdődik, hogy az Excel jól mutassa az ékezeteket', () => {
    expect(csv.startsWith('﻿')).toBe(true);
  });

  it('fejléc pontosvesszővel', () => {
    expect(lines[0]).toBe(CSV_HEADER.join(';'));
  });

  it('dátum szerint növekvő sorrend, forintos átváltással', () => {
    expect(lines.slice(1)).toEqual([
      '2026-12-05;Bevétel;Fizetés;450000;HUF;450000;december',
      '2026-12-11;Kiadás;Étterem;30;EUR;12045;"pizza; kóla"',
    ]);
  });

  it('üres listánál csak a fejléc', () => {
    expect(entriesToCsv([], []).replace('﻿', '').trimEnd()).toBe(CSV_HEADER.join(';'));
  });
});
