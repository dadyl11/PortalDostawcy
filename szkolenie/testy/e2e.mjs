// Test dymny portalu szkoleniowego w Edge (headless) przez CDP. Uruchom: node e2e.mjs <katalog szkolenie>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';

const ROOT = path.resolve(process.argv[2]);
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 8765, DBG = 9333, BASE = 'http://127.0.0.1:' + PORT;
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };

const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, BASE).pathname));
  if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (e, b) => {
    if (e) { res.writeHead(404); return res.end('nie ma'); }
    res.writeHead(200, { 'Content-Type': TYPY[path.extname(p)] || 'application/octet-stream' });
    res.end(b);
  });
}).listen(PORT);

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-e2e-'));
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + DBG, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let ws;
function sprzataj() {
  try { ws && ws.close(); } catch {}
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(edge.pid)], { stdio: 'ignore' }); } catch {}
  try { srv.close(); } catch {}
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
}

async function main() {
  let wsUrl;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + DBG + '/json/new?about:blank', { method: 'PUT' });
      wsUrl = (await r.json()).webSocketDebuggerUrl;
    } catch { await sleep(500); }
  }
  if (!wsUrl) throw new Error('Edge nie wystartował');
  ws = new WebSocket(wsUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');

  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error('JS: ' + JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result.result.value;
  };
  const waitFor = async (expr, ms = 5000, opis = expr) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { try { if (await ev(expr)) return true; } catch {} await sleep(100); }
    throw new Error('timeout: ' + opis);
  };
  const dom = (s) => `document.querySelector(${JSON.stringify(s)})`;
  const url = (strona, o = {}) => `/${strona}.html?` + new URLSearchParams(Object.assign({ wersja: 'A', opoznienie: 0, awaria: 0, bug: '' }, o)).toString();
  const nav = async (u) => {
    await send('Page.navigate', { url: BASE + u });
    await waitFor(`location.href.startsWith(${JSON.stringify(BASE + u.split('?')[0])}) && document.readyState === 'complete' && !!document.getElementById('app') && document.getElementById('app').children.length > 0`, 6000, 'nawigacja ' + u);
  };
  const wpisz = (selektor, wartosc) => ev(`(()=>{const e=${dom(selektor)}; e.value=${JSON.stringify(wartosc)}; e.dispatchEvent(new Event('input',{bubbles:true})); return true;})()`);
  const klik = (selektor) => ev(`(()=>{${dom(selektor)}.click(); return true;})()`);
  const tekst = (selektor) => ev(`(()=>{const e=${dom(selektor)}; return e ? e.textContent : null;})()`);
  const istnieje = (selektor) => ev(`!!${dom(selektor)}`);
  const widoczny = (selektor) => ev(`(()=>{const e=${dom(selektor)}; return !!e && !e.hidden;})()`);
  const wiersze = () => ev(`document.querySelectorAll('#faktury tbody tr').length`);
  const attr = (selektor, a) => ev(`(()=>{const e=${dom(selektor)}; return e ? e.getAttribute(${JSON.stringify(a)}) : null;})()`);

  let ok = 0, bad = 0;
  const t = async (nazwa, f) => { try { await f(); ok++; console.log('ok   ' + nazwa); } catch (e) { bad++; console.log('BŁĄD ' + nazwa + ' :: ' + e.message); } };
  const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} oczekiwano ${JSON.stringify(b)}, jest ${JSON.stringify(a)}`); };

  await nav(url('logowanie'));
  await ev('sessionStorage.clear(); true');
  await nav(url('logowanie'));

  await t('A: strona logowania ma pola, przycisk i ukryty komunikat błędu', async () => {
    eq(await istnieje('#uzytkownik'), true); eq(await istnieje('#haslo'), true); eq(await tekst('#zaloguj'), 'Zaloguj');
    eq(await istnieje('#blad'), true); eq(await widoczny('#blad'), false); eq(await istnieje('#panel-prowadzacego'), true);
    eq(await ev('document.title'), 'Logowanie do portalu faktur (demo)');
  });
  await t('A: złe dane -> komunikat, hasło wyczyszczone, nadal logowanie', async () => {
    await wpisz('#uzytkownik', 'robot.faktury'); await wpisz('#haslo', 'zle'); await klik('#zaloguj');
    await waitFor(`!${dom('#blad')}.hidden`);
    eq(await tekst('#blad'), 'Nieprawidłowy użytkownik lub hasło.'); eq(await ev(`${dom('#haslo')}.value`), '');
    eq(await ev('location.pathname'), '/logowanie.html');
  });
  await t('A: wielkość liter ma znaczenie, puste pola dają ten sam błąd', async () => {
    await wpisz('#uzytkownik', 'ROBOT.FAKTURY'); await wpisz('#haslo', 'Faktury!2026'); await klik('#zaloguj');
    eq(await widoczny('#blad'), true);
    await wpisz('#uzytkownik', ''); await wpisz('#haslo', ''); await klik('#zaloguj');
    eq(await widoczny('#blad'), true); eq(await ev('location.pathname'), '/logowanie.html');
  });
  await t('A: poprawne dane -> lista 30 faktur, Razem 171701', async () => {
    await wpisz('#uzytkownik', 'robot.faktury'); await wpisz('#haslo', 'Faktury!2026'); await klik('#zaloguj');
    await waitFor(`location.pathname === '/faktury.html' && document.querySelectorAll('#faktury tbody tr').length > 0`, 6000, 'przekierowanie na listę');
    eq(await wiersze(), 30); eq(await attr('#razem', 'data-suma'), '171701'); eq(await tekst('#razem'), 'Razem: 171701 PLN');
    eq(await tekst('#liczba'), 'Wyświetlono 30 z 30 faktur'); eq(await tekst('#zalogowany'), 'Zalogowano jako: robot.faktury');
    eq(await attr('tr[data-faktura="FV-304"] td:nth-child(4)', 'x'), null); eq(await tekst('tr[data-faktura="FV-304"] td:nth-child(4)'), '10000');
  });
  await t('A: filtr po dostawcy zawęża listę i sumę', async () => {
    await wpisz('#szukaj', 'serwis');
    const n = await wiersze(); if (n < 3 || n >= 30) throw new Error('liczba wierszy po filtrze: ' + n);
    eq(await attr('#liczba', 'data-widocznych'), String(n));
    await wpisz('#szukaj', ''); eq(await wiersze(), 30);
  });
  await t('A: dodawanie faktury: duplikat, zła kwota, granica 1000001, poprawna', async () => {
    const wyslij = async (d) => { for (const k of Object.keys(d)) await wpisz('#nowa-' + k, d[k]); await klik('#dodaj'); };
    await wyslij({ numer: 'FV-301', dostawca: 'X', data: '2026-12-02', kwota: '10', opis: '' });
    eq(await tekst('#blad-formularza'), 'Faktura o numerze FV-301 już istnieje.'); eq(await wiersze(), 30);
    await wyslij({ numer: 'FV-331', dostawca: 'Test', data: '2026-12-02', kwota: '1000001', opis: '' });
    eq(await tekst('#blad-formularza'), 'Kwota nie może przekraczać 1000000 PLN.');
    await wyslij({ numer: 'FV-331', dostawca: 'Test', data: '2026-12-02', kwota: '1000', opis: 'z testu' });
    eq(await widoczny('#blad-formularza'), false); eq(await tekst('#komunikat'), 'Dodano fakturę FV-331.');
    eq(await wiersze(), 31); eq(await attr('#razem', 'data-suma'), '172701'); eq(await attr('tr[data-faktura="FV-331"]', 'data-nowa'), '1');
    eq(await ev(`${dom('#nowa-numer')}.value`), '');
  });
  await t('A: dodane faktury przeżywają odświeżenie strony', async () => {
    await nav(url('faktury')); eq(await wiersze(), 31);
  });
  await t('A: błąd sumy (bug=suma) pomija ostatni wiersz', async () => {
    await nav(url('faktury', { bug: 'suma' })); eq(await attr('#razem', 'data-suma'), '171701');
    await nav(url('faktury')); eq(await attr('#razem', 'data-suma'), '172701');
  });
  await t('A: awaria=2: dwie pierwsze próby błąd, trzecia pobiera', async () => {
    await nav(url('faktury', { awaria: 2 }));
    await klik('#pobierz-csv'); eq(await widoczny('#awaria'), true);
    await klik('#pobierz-csv'); eq(await widoczny('#awaria'), true); eq(await tekst('#status-eksportu'), '');
    await klik('#pobierz-csv'); eq(await widoczny('#awaria'), false);
    eq(await tekst('#status-eksportu'), 'Pobrano plik faktury_do_ksiegowania.csv (31 wierszy).'); eq(await attr('#status-eksportu', 'data-liczba-pobran'), '1');
  });
  await t('A: opóźnienie 1500 ms: najpierw „Ładowanie”, potem lista', async () => {
    await nav(url('faktury', { opoznienie: 1500 }));
    eq(await wiersze(), 0); eq(await widoczny('#ladowanie'), true); eq(await tekst('#razem'), '');
    await waitFor(`document.querySelectorAll('#faktury tbody tr').length === 31`, 4000, 'lista po opóźnieniu');
    eq(await widoczny('#ladowanie'), false);
  });
  await t('A: Reset ćwiczenia czyści dodane faktury i ustawienia', async () => {
    await nav(url('faktury', { opoznienie: 0, awaria: 2 })); eq(await wiersze(), 31);
    await klik('#reset'); await waitFor(`document.querySelectorAll('#faktury tbody tr').length === 30`, 5000, 'po resecie');
    eq(await attr('#razem', 'data-suma'), '171701');
  });
  await t('A: wylogowanie, a potem strażnik sesji odsyła na logowanie z ?powrot', async () => {
    await klik('#wyloguj'); await waitFor(`location.pathname === '/logowanie.html'`);
    await send('Page.navigate', { url: BASE + '/faktury.html' });
    await waitFor(`location.pathname === '/logowanie.html' && location.search.includes('powrot=faktury.html')`, 5000, 'przekierowanie');
  });
  await t('B: logowanie ma inne identyfikatory i etykiety (stare zniknęły)', async () => {
    await nav(url('logowanie', { wersja: 'B' }));
    eq(await istnieje('#login'), true); eq(await istnieje('#pass'), true); eq(await tekst('#btn-zaloguj'), 'Zaloguj się');
    eq(await istnieje('#uzytkownik'), false); eq(await istnieje('#haslo'), false); eq(await istnieje('#zaloguj'), false);
    eq(await ev(`${dom('label[for="login"]')}.textContent`), 'Nazwa użytkownika');
    eq(await ev('document.title'), 'Portal faktur: logowanie');
  });
  await t('B: błąd i logowanie działają, wersja B utrzymuje się na liście', async () => {
    await wpisz('#login', 'x'); await wpisz('#pass', 'y'); await klik('#btn-zaloguj');
    await waitFor(`!${dom('#komunikat-bledu')}.hidden`); eq(await tekst('#komunikat-bledu'), 'Nieprawidłowy użytkownik lub hasło.');
    await wpisz('#login', 'robot.faktury'); await wpisz('#pass', 'Faktury!2026'); await klik('#btn-zaloguj');
    await waitFor(`location.pathname === '/faktury.html' && document.querySelectorAll('#faktury tbody tr').length > 0`, 6000, 'lista B');
    eq(await istnieje('#info-uzytkownik'), true); eq(await tekst('#wylogowanie'), 'Wyloguj się'); eq(await tekst('#eksport-csv'), 'Eksportuj do CSV');
    eq(await istnieje('#pobierz-csv'), false); eq(await istnieje('#wyloguj'), false); eq(await istnieje('#zalogowany'), false);
  });
  await t('uczen=1: panel prowadzącego ukryty i tak zostaje po przejściu na listę', async () => {
    await nav(url('logowanie', { uczen: 1 })); eq(await istnieje('#panel-prowadzacego'), false);
    await ev(`sessionStorage.setItem('portal_sesja', JSON.stringify('ok')); true`);
    await nav('/faktury.html'); eq(await istnieje('#panel-prowadzacego'), false); eq(await wiersze(), 30);
  });

  console.log(`\nWynik: ${ok} ok, ${bad} błędów`);
  return bad;
}

main().then(b => { sprzataj(); process.exit(b ? 1 : 0); }).catch(e => { console.log('FATAL: ' + e.message); sprzataj(); process.exit(2); });
