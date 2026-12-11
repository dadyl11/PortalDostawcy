/* Portal faktur: wersja szkoleniowa (katalog szkolenie/).
   Strony statyczne, bez serwera. Stan trzyma sessionStorage (klucze portal_*), więc znika po zamknięciu karty.
   Parametry adresu (zapamiętywane na czas sesji karty):
     wersja=A|B|B-LAB02  B zmienia identyfikatory i etykiety. B-LAB02 zmienia tylko identyfikator przycisku logowania.
     opoznienie=0..5000  opóźnienie w ms przy wyświetlaniu i filtrowaniu listy
     awaria=0..5       tyle pierwszych prób "Pobierz CSV" kończy się błędem
     bug=suma          pole "Razem" pomija ostatni widoczny wiersz
     uczen=1           ukrywa panel prowadzącego
   Dane fikcyjne; logowanie to symulacja w przeglądarce, a nie zabezpieczenie. */
(function (root) {
  'use strict';

  var LOGIN = 'robot.faktury';
  var HASLO = 'Faktury!2026';
  var KLUCZE = { sesja: 'portal_sesja', cfg: 'portal_cfg', nowe: 'portal_nowe', proby: 'portal_proby_csv', pobrania: 'portal_pobrania_csv' };
  var NAGLOWEK_CSV = 'NumerFaktury,Dostawca,Data,KwotaBrutto,Opis';
  var MAX_KWOTA = 1000000;
  var FAKTURY = [{"numer":"FV-301","dostawca":"Alfa Materiały Sp. z o.o.","data":"2026-11-03","kwota":3480,"opis":"Folia stretch 20 rolek, taśma pakowa 48 mm, 36 szt."},{"numer":"FV-302","dostawca":"Beta Logistyka S.A.","data":"2026-11-04","kwota":12950,"opis":"Transport palet Warszawa-Gdańsk, 14 kursów w październiku"},{"numer":"FV-303","dostawca":"Gamma Opakowania Sp. z o.o.","data":"2026-11-05","kwota":6480,"opis":"Karton klapowy 400x300x200, 5000 szt."},{"numer":"FV-304","dostawca":"Delta Serwis Sp. z o.o.","data":"2026-11-06","kwota":10000,"opis":"Przegląd i serwis wózków widłowych, umowa roczna"},{"numer":"FV-305","dostawca":"Epsilon Biuro Sp. j.","data":"2026-11-09","kwota":743,"opis":"Papier ksero A4, 20 ryz; tonery do drukarki"},{"numer":"FV-306","dostawca":"Zeta Kurier Sp. z o.o.","data":"2026-11-10","kwota":318,"opis":"Przesyłki kurierskie wg zestawienia z 31.10"},{"numer":"FV-307","dostawca":"Eta Consulting Sp. z o.o.","data":"2026-11-11","kwota":8900,"opis":"Usługa jak ustalono w rozmowie"},{"numer":"FV-308","dostawca":"Theta Montaż Sp. z o.o.","data":"2026-11-12","kwota":5760,"opis":"Transport i montaż regałów magazynowych"},{"numer":"FV-309","dostawca":"Iota Pack Sp. z o.o.","data":"2026-11-13","kwota":2150,"opis":""},{"numer":"FV-310","dostawca":"Kappa Zaopatrzenie Sp. z o.o.","data":"2026-11-16","kwota":1275,"opis":"Śruby M8, nakrętki, podkładki - komplet na linię 2"},{"numer":"FV-311","dostawca":"Lambda Catering Sp. z o.o.","data":"2026-11-17","kwota":960,"opis":"Obiady dla uczestników szkolenia, 24 os."},{"numer":"FV-312","dostawca":"My Stal Sp. z o.o.","data":"2026-11-18","kwota":11200,"opis":"Blacha stalowa 2 mm, 3 tony"},{"numer":"FV-313","dostawca":"Ni Transport Sp. z o.o.","data":"2026-11-19","kwota":4200,"opis":"Przewóz kontenera 40 stóp z portu w Gdyni do magazynu w Łodzi"},{"numer":"FV-314","dostawca":"Ksi Opakowania S.A.","data":"2026-11-19","kwota":2780,"opis":"Worki foliowe 60 l, 40 rolek; stretch ręczny 12 szt."},{"numer":"FV-315","dostawca":"Omikron Serwis Sp. z o.o.","data":"2026-11-20","kwota":7350,"opis":"Naprawa przenośnika taśmowego, robocizna i części"},{"numer":"FV-316","dostawca":"Pi Biuro Sp. j.","data":"2026-11-20","kwota":389,"opis":"Długopisy, zeszyty A5, segregatory 20 szt."},{"numer":"FV-317","dostawca":"Ro Energia Sp. z o.o.","data":"2026-11-23","kwota":14800,"opis":"Energia elektryczna, rozliczenie za październik"},{"numer":"FV-318","dostawca":"Sigma Consulting Sp. z o.o.","data":"2026-11-23","kwota":9500,"opis":"Audyt bezpieczeństwa IT, 5 dni roboczych"},{"numer":"FV-319","dostawca":"Tau Pack Sp. z o.o.","data":"2026-11-24","kwota":640,"opis":""},{"numer":"FV-320","dostawca":"Ypsilon Kurier Sp. z o.o.","data":"2026-11-24","kwota":275,"opis":"Przesyłki kurierskie wg zestawienia z 15.11"},{"numer":"FV-321","dostawca":"Fi Hurt Sp. z o.o.","data":"2026-11-25","kwota":10001,"opis":"Profile aluminiowe 40x40, 500 m"},{"numer":"FV-322","dostawca":"Chi Catering Sp. z o.o.","data":"2026-11-25","kwota":1480,"opis":"Catering na spotkanie zarządu, 30 os."},{"numer":"FV-323","dostawca":"Psi Montaż Sp. z o.o.","data":"2026-11-26","kwota":6200,"opis":"Montaż linii pakującej, 3 dni"},{"numer":"FV-324","dostawca":"Omega Serwis Sp. z o.o.","data":"2026-11-26","kwota":850,"opis":"Usługa"},{"numer":"FV-325","dostawca":"Nova Logistyka S.A.","data":"2026-11-27","kwota":23500,"opis":"Transport międzynarodowy, 6 kursów, Rotterdam-Łódź"},{"numer":"FV-326","dostawca":"Orion Materiały Sp. z o.o.","data":"2026-11-27","kwota":5300,"opis":"Smar przemysłowy 20 kg, rękawice robocze 200 par"},{"numer":"FV-327","dostawca":"Polaris Kartony Sp. z o.o.","data":"2026-11-30","kwota":3150,"opis":"Kartony 300x200x150, 3000 szt.; taśma klejąca"},{"numer":"FV-328","dostawca":"Vega Doradztwo Sp. z o.o.","data":"2026-11-30","kwota":12000,"opis":""},{"numer":"FV-329","dostawca":"Lyra Technika Sp. z o.o.","data":"2026-12-01","kwota":4750,"opis":"Czujniki temperatury, 25 szt., oraz ich montaż"},{"numer":"FV-330","dostawca":"Sirius Media Sp. z o.o.","data":"2026-12-01","kwota":320,"opis":"Prenumerata czasopism branżowych na 2027"}];

  /* ---------- logika bez DOM (testowana w Node) ---------- */

  function parseConfig(search, zapisane) {
    var p = new URLSearchParams(search || '');
    var z = zapisane || {};
    function wart(nazwa) { return p.has(nazwa) ? p.get(nazwa) : z[nazwa]; }
    function liczba(nazwa, min, max) {
      var n = parseInt(wart(nazwa), 10);
      return isNaN(n) ? 0 : Math.min(max, Math.max(min, n));
    }
    var w = String(wart('wersja') || 'A').toUpperCase();
    return {
      wersja: ['A', 'B', 'B-LAB02'].includes(w) ? w : 'A',
      uczen: String(wart('uczen')) === '1' ? 1 : 0,
      opoznienie: liczba('opoznienie', 0, 5000),
      awaria: liczba('awaria', 0, 5),
      bug: wart('bug') === 'suma' ? 'suma' : ''
    };
  }

  function dataPoprawna(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) { return false; }
    var r = +m[1], mi = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(r, mi - 1, d));
    return dt.getUTCFullYear() === r && dt.getUTCMonth() === mi - 1 && dt.getUTCDate() === d;
  }

  /* Zwraca komunikat pierwszego naruszonego warunku (kolejność: numer, dostawca, data, kwota, opis) albo ''.
     Wartości są przycinane z początku i końca (spacje). */
  function waliduj(f, istniejaceNumery) {
    var numer = String(f.numer || '').trim();
    var dostawca = String(f.dostawca || '').trim();
    var data = String(f.data || '').trim();
    var kwota = String(f.kwota || '').trim();
    var opis = String(f.opis || '').trim();
    if (!numer) { return 'Numer faktury jest wymagany.'; }
    if (!/^FV-\d{3}$/.test(numer)) { return 'Numer faktury musi mieć format FV-nnn (np. FV-331).'; }
    if ((istniejaceNumery || []).indexOf(numer) !== -1) { return 'Faktura o numerze ' + numer + ' już istnieje.'; }
    if (!dostawca) { return 'Dostawca jest wymagany.'; }
    if (dostawca.length > 60) { return 'Nazwa dostawcy może mieć najwyżej 60 znaków.'; }
    if (!data) { return 'Data jest wymagana.'; }
    if (!dataPoprawna(data)) { return 'Data musi mieć format RRRR-MM-DD i być poprawną datą.'; }
    if (!kwota) { return 'Kwota jest wymagana.'; }
    if (!/^\d+$/.test(kwota) || Number(kwota) <= 0) { return 'Kwota musi być liczbą całkowitą większą od zera.'; }
    if (Number(kwota) > MAX_KWOTA) { return 'Kwota nie może przekraczać 1000000 PLN.'; }
    if (opis.length > 120) { return 'Opis może mieć najwyżej 120 znaków.'; }
    return '';
  }

  function normalizuj(f) {
    return {
      numer: String(f.numer).trim(),
      dostawca: String(f.dostawca).trim(),
      data: String(f.data).trim(),
      kwota: Number(String(f.kwota).trim()),
      opis: String(f.opis || '').trim()
    };
  }

  function pole(w) {
    var s = String(w);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function budujCsv(lista) {
    var linie = [NAGLOWEK_CSV];
    lista.forEach(function (f) {
      linie.push([f.numer, f.dostawca, f.data, f.kwota, f.opis].map(pole).join(','));
    });
    return linie.join('\n') + '\n';
  }

  function suma(lista, bug) {
    var l = (bug === 'suma' && lista.length) ? lista.slice(0, lista.length - 1) : lista;
    return l.reduce(function (s, f) { return s + f.kwota; }, 0);
  }

  function filtruj(lista, fraza) {
    var q = String(fraza || '').trim().toLowerCase();
    if (!q) { return lista.slice(); }
    return lista.filter(function (f) {
      return f.numer.toLowerCase().indexOf(q) !== -1 || f.dostawca.toLowerCase().indexOf(q) !== -1;
    });
  }

  /* ---------- etykiety i identyfikatory w obu wersjach ---------- */

  var UI = {
    A: {
      tytulLogowanie: 'Logowanie do portalu faktur (demo)',
      tytulLista: 'Faktury do księgowania (demo)',
      logowanie: { etykietaUzytkownik: 'Użytkownik', etykietaHaslo: 'Hasło', idUzytkownik: 'uzytkownik', idHaslo: 'haslo',
                   idPrzycisk: 'zaloguj', przycisk: 'Zaloguj', idBlad: 'blad' },
      lista: { idPasek: 'zalogowany', tekstPasek: 'Zalogowano jako: ', idWyloguj: 'wyloguj', wyloguj: 'Wyloguj',
               idCsv: 'pobierz-csv', csv: 'Pobierz CSV' }
    },
    B: {
      tytulLogowanie: 'Portal faktur: logowanie',
      tytulLista: 'Portal faktur: faktury',
      logowanie: { etykietaUzytkownik: 'Nazwa użytkownika', etykietaHaslo: 'Hasło', idUzytkownik: 'login', idHaslo: 'pass',
                   idPrzycisk: 'btn-zaloguj', przycisk: 'Zaloguj się', idBlad: 'komunikat-bledu' },
      lista: { idPasek: 'info-uzytkownik', tekstPasek: 'Użytkownik: ', idWyloguj: 'wylogowanie', wyloguj: 'Wyloguj się',
               idCsv: 'eksport-csv', csv: 'Eksportuj do CSV' }
    }
  };

  /* ---------- DOM (tylko w przeglądarce) ---------- */

  function pamiec() { try { return root.sessionStorage; } catch (e) { return null; } }
  function czytaj(k, domyslna) {
    try { var v = pamiec().getItem(k); return v === null ? domyslna : JSON.parse(v); } catch (e) { return domyslna; }
  }
  function zapisz(k, v) { try { pamiec().setItem(k, JSON.stringify(v)); } catch (e) { /* brak pamięci: strona działa bez zapisu */ } }
  function usun(k) { try { pamiec().removeItem(k); } catch (e) { /* jak wyżej */ } }

  function el(tag, attrs, text) {
    var e = root.document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function adres(cfg, zmiany) {
    var c = {};
    ['wersja', 'opoznienie', 'awaria', 'bug'].forEach(function (k) { c[k] = (zmiany && k in zmiany) ? zmiany[k] : cfg[k]; });
    return root.location.pathname + '?wersja=' + c.wersja + '&opoznienie=' + c.opoznienie + '&awaria=' + c.awaria +
           '&bug=' + encodeURIComponent(c.bug);
  }

  function panel(cfg) {
    var p = el('div', { id: 'panel-prowadzacego', 'data-panel': 'prowadzacego' });
    p.appendChild(el('strong', {}, 'Panel prowadzącego (poza ćwiczeniem)'));
    function grupa(etykieta, klucz, opcje) {
      var s = el('span', { class: 'grupa' });
      s.appendChild(root.document.createTextNode(etykieta + ': '));
      opcje.forEach(function (o) {
        var z = {}; z[klucz] = o[0];
        var a = el('a', { href: adres(cfg, z) }, o[1]);
        if (String(cfg[klucz]) === String(o[0])) { a.setAttribute('aria-current', 'true'); }
        s.appendChild(a);
        s.appendChild(root.document.createTextNode(' '));
      });
      return s;
    }
    p.appendChild(grupa('Wersja', 'wersja', [['A', 'A'], ['B', 'B'], ['B-LAB02', 'B (LAB 02)']]));
    p.appendChild(grupa('Opóźnienie', 'opoznienie', [[0, 'brak'], [1500, '1500 ms']]));
    p.appendChild(grupa('Awaria eksportu', 'awaria', [[0, 'brak'], [2, '2 próby']]));
    p.appendChild(grupa('Błąd sumy', 'bug', [['', 'wył.'], ['suma', 'wł.']]));
    var b = el('button', { type: 'button', id: 'reset' }, 'Reset ćwiczenia');
    b.addEventListener('click', function () {
      [KLUCZE.cfg, KLUCZE.nowe, KLUCZE.proby, KLUCZE.pobrania].forEach(usun);
      root.location.href = root.location.pathname;
    });
    p.appendChild(b);
    return p;
  }

  function strona_logowania(app, cfg, ui) {
    var u = ui.logowanie;
    if (!cfg.uczen) { app.appendChild(panel(cfg)); }
    var main = el('main', { class: 'karta' });
    main.appendChild(el('h1', {}, 'Portal faktur'));
    main.appendChild(el('p', { class: 'podtytul' }, 'Zaloguj się, aby zobaczyć faktury do księgowania. Dane fikcyjne, strona do zajęć.'));
    var form = el('form', { id: 'logowanie', novalidate: 'novalidate' });
    form.appendChild(el('label', { 'for': u.idUzytkownik }, u.etykietaUzytkownik));
    form.appendChild(el('input', { id: u.idUzytkownik, name: u.idUzytkownik, type: 'text', autocomplete: 'username' }));
    form.appendChild(el('label', { 'for': u.idHaslo }, u.etykietaHaslo));
    form.appendChild(el('input', { id: u.idHaslo, name: u.idHaslo, type: 'password', autocomplete: 'current-password' }));
    var idPrzycisku = cfg.wersja === 'B-LAB02' ? 'zaloguj-lab02' : u.idPrzycisk;
    form.appendChild(el('button', { id: idPrzycisku, type: 'submit' }, u.przycisk));
    var blad = el('p', { id: u.idBlad, role: 'alert' }, 'Nieprawidłowy użytkownik lub hasło.');
    blad.hidden = true;
    form.appendChild(blad);
    main.appendChild(form);
    main.appendChild(el('p', { class: 'stopka' }, 'Logowanie jest symulacją w przeglądarce (dane w kodzie strony), a nie zabezpieczeniem.'));
    app.appendChild(main);

    function cel() {
      var p = new URLSearchParams(root.location.search).get('powrot');
      return (p && /^[A-Za-z0-9_-]+\.html$/.test(p)) ? p : 'faktury.html';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nazwa = root.document.getElementById(u.idUzytkownik).value;
      var haslo = root.document.getElementById(u.idHaslo).value;
      if (nazwa === LOGIN && haslo === HASLO) {
        zapisz(KLUCZE.sesja, 'ok');
        root.location.href = cel();
      } else {
        blad.hidden = false;
        root.document.getElementById(u.idHaslo).value = '';
      }
    });
  }

  function strona_listy(app, cfg, ui) {
    if (czytaj(KLUCZE.sesja, '') !== 'ok') { root.location.replace('logowanie.html?powrot=faktury.html'); return; }
    var u = ui.lista;
    if (!cfg.uczen) { app.appendChild(panel(cfg)); }
    var nowe = czytaj(KLUCZE.nowe, []);
    var main = el('main', {});

    var pasek = el('div', { class: 'pasek' });
    var info = el('span', { id: u.idPasek }, u.tekstPasek);
    info.appendChild(el('strong', {}, LOGIN));
    var wyloguj = el('a', { id: u.idWyloguj, href: 'logowanie.html' }, u.wyloguj);
    wyloguj.addEventListener('click', function () { usun(KLUCZE.sesja); });
    pasek.appendChild(info);
    pasek.appendChild(wyloguj);
    main.appendChild(pasek);

    main.appendChild(el('h1', {}, 'Faktury do księgowania'));
    main.appendChild(el('p', { class: 'podtytul' }, 'Faktury od dostawców oczekujące na przypisanie kategorii kosztu. Dane fikcyjne, strona do zajęć.'));

    var narzedzia = el('div', { class: 'narzedzia' });
    var csvBtn = el('button', { id: u.idCsv, type: 'button', class: 'przycisk', 'data-akcja': 'pobierz-csv' }, u.csv);
    var awaria = el('p', { id: 'awaria', role: 'alert' }, 'Usługa eksportu jest chwilowo niedostępna. Spróbuj ponownie.');
    awaria.hidden = true;
    var statusCsv = el('p', { id: 'status-eksportu', role: 'status', 'data-liczba-pobran': String(czytaj(KLUCZE.pobrania, 0)) });
    narzedzia.appendChild(csvBtn);
    narzedzia.appendChild(awaria);
    narzedzia.appendChild(statusCsv);
    main.appendChild(narzedzia);

    var szukanie = el('div', { class: 'wyszukiwanie' });
    szukanie.appendChild(el('label', { 'for': 'szukaj' }, 'Szukaj (numer lub dostawca)'));
    var szukaj = el('input', { id: 'szukaj', type: 'text', autocomplete: 'off' });
    szukanie.appendChild(szukaj);
    main.appendChild(szukanie);

    var ladowanie = el('p', { id: 'ladowanie', role: 'status' }, 'Ładowanie…');
    ladowanie.hidden = true;
    main.appendChild(ladowanie);

    var tabela = el('table', { id: 'faktury' });
    var thead = el('thead', {});
    var trh = el('tr', {});
    ['Numer faktury', 'Dostawca', 'Data', 'Kwota brutto (PLN)', 'Opis pozycji'].forEach(function (h) { trh.appendChild(el('th', {}, h)); });
    thead.appendChild(trh);
    var tbody = el('tbody', {});
    tabela.appendChild(thead);
    tabela.appendChild(tbody);
    main.appendChild(tabela);

    var liczba = el('p', { id: 'liczba' });
    var razem = el('p', { id: 'razem' });
    main.appendChild(liczba);
    main.appendChild(razem);

    var sekcja = el('section', { class: 'nowa' });
    sekcja.appendChild(el('h2', {}, 'Dodaj fakturę'));
    var form = el('form', { id: 'nowa-faktura', novalidate: 'novalidate' });
    [['nowa-numer', 'Numer faktury', 'np. FV-331'], ['nowa-dostawca', 'Dostawca', ''], ['nowa-data', 'Data (RRRR-MM-DD)', 'np. 2026-12-02'],
     ['nowa-kwota', 'Kwota brutto (PLN)', 'liczba całkowita'], ['nowa-opis', 'Opis pozycji (opcjonalnie)', '']].forEach(function (d) {
      var w = el('div', { class: 'pole' });
      w.appendChild(el('label', { 'for': d[0] }, d[1]));
      w.appendChild(el('input', { id: d[0], name: d[0], type: 'text', autocomplete: 'off', placeholder: d[2] }));
      form.appendChild(w);
    });
    form.appendChild(el('button', { id: 'dodaj', type: 'submit', class: 'przycisk' }, 'Dodaj fakturę'));
    sekcja.appendChild(form);
    var komunikat = el('p', { id: 'komunikat', role: 'status' });
    var bladForm = el('p', { id: 'blad-formularza', role: 'alert' });
    bladForm.hidden = true;
    sekcja.appendChild(komunikat);
    sekcja.appendChild(bladForm);
    main.appendChild(sekcja);

    main.appendChild(el('p', { class: 'stopka', id: 'stopka' },
      'Strona demonstracyjna. Kwoty w pełnych złotych. Pusty opis oznacza, że dostawca go nie podał. Pole „Razem” to suma widocznych wierszy.'));
    app.appendChild(main);

    function wszystkie() { return FAKTURY.concat(nowe); }

    function rysuj() {
      var widoczne = filtruj(wszystkie(), szukaj.value);
      tbody.textContent = '';
      widoczne.forEach(function (f) {
        var tr = el('tr', { 'data-faktura': f.numer });
        if (nowe.indexOf(f) !== -1) { tr.setAttribute('data-nowa', '1'); }
        [f.numer, f.dostawca, f.data, String(f.kwota), f.opis].forEach(function (t) { tr.appendChild(el('td', {}, t)); });
        tbody.appendChild(tr);
      });
      var s = suma(widoczne, cfg.bug);
      liczba.textContent = 'Wyświetlono ' + widoczne.length + ' z ' + wszystkie().length + ' faktur';
      liczba.setAttribute('data-widocznych', String(widoczne.length));
      liczba.setAttribute('data-wszystkich', String(wszystkie().length));
      razem.textContent = 'Razem: ' + s + ' PLN';
      razem.setAttribute('data-suma', String(s));
      ladowanie.hidden = true;
    }

    var timer = null;
    function odswiez(natychmiast) {
      root.clearTimeout(timer);
      if (cfg.opoznienie > 0 && !natychmiast) {
        ladowanie.hidden = false;
        tbody.textContent = '';
        liczba.textContent = '';
        liczba.setAttribute('data-widocznych', '');
        razem.textContent = '';
        razem.setAttribute('data-suma', '');
        timer = root.setTimeout(rysuj, cfg.opoznienie);
      } else {
        rysuj();
      }
    }
    szukaj.addEventListener('input', function () { odswiez(false); });
    odswiez(false);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var dane = {};
      ['numer', 'dostawca', 'data', 'kwota', 'opis'].forEach(function (k) { dane[k] = root.document.getElementById('nowa-' + k).value; });
      var blad = waliduj(dane, wszystkie().map(function (f) { return f.numer; }));
      if (blad) {
        bladForm.textContent = blad;
        bladForm.hidden = false;
        komunikat.textContent = '';
        return;
      }
      bladForm.hidden = true;
      bladForm.textContent = '';
      var f = normalizuj(dane);
      nowe.push(f);
      zapisz(KLUCZE.nowe, nowe);
      komunikat.textContent = 'Dodano fakturę ' + f.numer + '.';
      form.reset();
      odswiez(true);
    });

    csvBtn.addEventListener('click', function () {
      var proba = (czytaj(KLUCZE.proby, 0) || 0) + 1;
      zapisz(KLUCZE.proby, proba);
      if (proba <= cfg.awaria) {
        awaria.hidden = false;
        statusCsv.textContent = '';
        return;
      }
      awaria.hidden = true;
      var lista = wszystkie();
      var blob = new root.Blob([budujCsv(lista)], { type: 'text/csv;charset=utf-8' });
      var url = root.URL.createObjectURL(blob);
      var a = el('a', { href: url, download: 'faktury_do_ksiegowania.csv' });
      root.document.body.appendChild(a);
      a.click();
      root.document.body.removeChild(a);
      root.setTimeout(function () { root.URL.revokeObjectURL(url); }, 5000);
      var n = (czytaj(KLUCZE.pobrania, 0) || 0) + 1;
      zapisz(KLUCZE.pobrania, n);
      statusCsv.setAttribute('data-liczba-pobran', String(n));
      statusCsv.textContent = 'Pobrano plik faktury_do_ksiegowania.csv (' + lista.length + ' wierszy).';
    });
  }

  function init(strona) {
    var cfg = parseConfig(root.location.search, czytaj(KLUCZE.cfg, {}));
    zapisz(KLUCZE.cfg, cfg);
    var ui = cfg.wersja === 'B-LAB02' ? UI.A : UI[cfg.wersja];
    var app = root.document.getElementById('app');
    root.document.title = (strona === 'logowanie') ? ui.tytulLogowanie : ui.tytulLista;
    if (strona === 'logowanie') { strona_logowania(app, cfg, ui); } else { strona_listy(app, cfg, ui); }
  }

  var api = { init: init, parseConfig: parseConfig, waliduj: waliduj, normalizuj: normalizuj, budujCsv: budujCsv,
              suma: suma, filtruj: filtruj, FAKTURY: FAKTURY, LOGIN: LOGIN, HASLO: HASLO };
  root.Portal = api;
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
})(typeof window !== 'undefined' ? window : globalThis);
