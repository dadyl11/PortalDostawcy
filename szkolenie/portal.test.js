/* Testy logiki portalu (bez przeglądarki): node szkolenie/portal.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const P = require('./portal.js');

let n = 0;
function t(nazwa, f) { f(); n++; console.log('ok  ' + nazwa); }

t('30 faktur FV-301..FV-330', () => {
  assert.strictEqual(P.FAKTURY.length, 30);
  assert.strictEqual(P.FAKTURY[0].numer, 'FV-301');
  assert.strictEqual(P.FAKTURY[29].numer, 'FV-330');
});

t('CSV z portalu jest identyczny z plikiem z zajęć 05', () => {
  const oryg = fs.readFileSync(path.join(__dirname, '..', 'faktury_do_ksiegowania.csv'), 'utf8')
    .replace(/^﻿/, '').replace(/\r\n/g, '\n');
  assert.strictEqual(P.budujCsv(P.FAKTURY), oryg.endsWith('\n') ? oryg : oryg + '\n');
});

t('suma wszystkich = 171701; z błędem "suma" pomija ostatni wiersz (320)', () => {
  assert.strictEqual(P.suma(P.FAKTURY, ''), 171701);
  assert.strictEqual(P.suma(P.FAKTURY, 'suma'), 171701 - 320);
  assert.strictEqual(P.suma([], 'suma'), 0);
});

t('filtr po numerze i dostawcy, bez rozróżniania wielkości liter', () => {
  assert.strictEqual(P.filtruj(P.FAKTURY, '').length, 30);
  assert.strictEqual(P.filtruj(P.FAKTURY, 'fv-304').length, 1);
  assert.ok(P.filtruj(P.FAKTURY, 'serwis').length >= 3);
  assert.strictEqual(P.filtruj(P.FAKTURY, 'nie ma takiego').length, 0);
});

t('konfiguracja: domyślne, parametry, ograniczenia, zapamiętane', () => {
  assert.deepStrictEqual(P.parseConfig('', {}), { wersja: 'A', uczen: 0, opoznienie: 0, awaria: 0, bug: '' });
  assert.strictEqual(P.parseConfig('?wersja=b', {}).wersja, 'B');
  assert.strictEqual(P.parseConfig('?wersja=Z', {}).wersja, 'A');
  assert.strictEqual(P.parseConfig('?opoznienie=99999', {}).opoznienie, 5000);
  assert.strictEqual(P.parseConfig('?awaria=-3', {}).awaria, 0);
  assert.strictEqual(P.parseConfig('?awaria=9', {}).awaria, 5);
  assert.strictEqual(P.parseConfig('?bug=cokolwiek', {}).bug, '');
  assert.strictEqual(P.parseConfig('', { wersja: 'B', uczen: 1, awaria: 2, bug: 'suma' }).wersja, 'B');
  assert.strictEqual(P.parseConfig('?wersja=A', { wersja: 'B' }).wersja, 'A'); // parametr wygrywa z zapamiętanym
  assert.strictEqual(P.parseConfig('?bug=', { bug: 'suma' }).bug, '');          // jawnie pusty wyłącza
});

const ok = { numer: 'FV-331', dostawca: 'Test Sp. z o.o.', data: '2026-12-02', kwota: '1000', opis: '' };
const numery = P.FAKTURY.map(f => f.numer);
function blad(zmiany) { return P.waliduj(Object.assign({}, ok, zmiany), numery); }

t('walidacja: poprawna faktura', () => assert.strictEqual(blad({}), ''));
t('walidacja: numer', () => {
  assert.strictEqual(blad({ numer: '' }), 'Numer faktury jest wymagany.');
  assert.strictEqual(blad({ numer: '   ' }), 'Numer faktury jest wymagany.');
  assert.strictEqual(blad({ numer: 'FV-31' }), 'Numer faktury musi mieć format FV-nnn (np. FV-331).');
  assert.strictEqual(blad({ numer: 'fv-331' }), 'Numer faktury musi mieć format FV-nnn (np. FV-331).');
  assert.strictEqual(blad({ numer: 'FV-1000' }), 'Numer faktury musi mieć format FV-nnn (np. FV-331).');
  assert.strictEqual(blad({ numer: 'FV-301' }), 'Faktura o numerze FV-301 już istnieje.');
  assert.strictEqual(blad({ numer: ' FV-332 ' }), '');                      // spacje są przycinane
});
t('walidacja: dostawca (granica 60 znaków)', () => {
  assert.strictEqual(blad({ dostawca: '' }), 'Dostawca jest wymagany.');
  assert.strictEqual(blad({ dostawca: 'x'.repeat(60) }), '');
  assert.strictEqual(blad({ dostawca: 'x'.repeat(61) }), 'Nazwa dostawcy może mieć najwyżej 60 znaków.');
});
t('walidacja: data', () => {
  assert.strictEqual(blad({ data: '' }), 'Data jest wymagana.');
  assert.strictEqual(blad({ data: '2026-13-01' }), 'Data musi mieć format RRRR-MM-DD i być poprawną datą.');
  assert.strictEqual(blad({ data: '2026-02-30' }), 'Data musi mieć format RRRR-MM-DD i być poprawną datą.');
  assert.strictEqual(blad({ data: '02.12.2026' }), 'Data musi mieć format RRRR-MM-DD i być poprawną datą.');
  assert.strictEqual(blad({ data: '2028-02-29' }), '');                      // rok przestępny
  assert.strictEqual(blad({ data: '2027-02-29' }), 'Data musi mieć format RRRR-MM-DD i być poprawną datą.');
});
t('walidacja: kwota (wartości graniczne 0, 1, 1000000, 1000001)', () => {
  assert.strictEqual(blad({ kwota: '' }), 'Kwota jest wymagana.');
  assert.strictEqual(blad({ kwota: '0' }), 'Kwota musi być liczbą całkowitą większą od zera.');
  assert.strictEqual(blad({ kwota: '-5' }), 'Kwota musi być liczbą całkowitą większą od zera.');
  assert.strictEqual(blad({ kwota: 'abc' }), 'Kwota musi być liczbą całkowitą większą od zera.');
  assert.strictEqual(blad({ kwota: '12,50' }), 'Kwota musi być liczbą całkowitą większą od zera.');
  assert.strictEqual(blad({ kwota: '1' }), '');
  assert.strictEqual(blad({ kwota: '1000000' }), '');
  assert.strictEqual(blad({ kwota: '1000001' }), 'Kwota nie może przekraczać 1000000 PLN.');
});
t('walidacja: opis (granica 120 znaków) i kolejność komunikatów', () => {
  assert.strictEqual(blad({ opis: 'x'.repeat(120) }), '');
  assert.strictEqual(blad({ opis: 'x'.repeat(121) }), 'Opis może mieć najwyżej 120 znaków.');
  assert.strictEqual(blad({ numer: '', dostawca: '', data: '', kwota: '' }), 'Numer faktury jest wymagany.');
  assert.strictEqual(blad({ dostawca: '', data: '', kwota: '' }), 'Dostawca jest wymagany.');
});
t('CSV: pola z przecinkiem i cudzysłowem są cytowane', () => {
  const c = P.budujCsv([{ numer: 'FV-900', dostawca: 'A, B "X"', data: '2026-12-02', kwota: 5, opis: '' }]);
  assert.strictEqual(c, 'NumerFaktury,Dostawca,Data,KwotaBrutto,Opis\nFV-900,"A, B ""X""",2026-12-02,5,\n');
});
t('normalizuj zamienia kwotę na liczbę i przycina spacje', () => {
  assert.deepStrictEqual(P.normalizuj({ numer: ' FV-340 ', dostawca: ' X ', data: ' 2026-12-02 ', kwota: ' 250 ', opis: ' ' }),
    { numer: 'FV-340', dostawca: 'X', data: '2026-12-02', kwota: 250, opis: '' });
});

console.log('\nWszystkie testy przeszły: ' + n);
