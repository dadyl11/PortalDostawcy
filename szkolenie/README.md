# Portal faktur: wersja szkoleniowa

Statyczna aplikacja testowana na szkolenie z automatyzacji testów w UiPath (Test Manager, Studio, Orchestrator). Dane fikcyjne, bez serwera: stan trzyma `sessionStorage`, więc znika po zamknięciu karty.

**Strony w katalogu głównym tego repozytorium (`logowanie.html`, `faktury_do_ksiegowania.*`, `portal_dostawcy.html`, `api/`) są używane przez projekt `WIT_Dispatcher` i zajęcia. Nie zmieniaj ich na potrzeby szkolenia.** Wszystko, co szkoleniowe, jest tutaj.

## Pliki

| Plik | Zawartość |
|---|---|
| `logowanie.html` | strona wejściowa (logowanie) |
| `faktury.html` | lista faktur, wyszukiwarka, formularz „Dodaj fakturę", eksport CSV |
| `portal.js` | cała logika i dane (30 faktur FV-301…FV-330, takie same jak w `faktury_do_ksiegowania.csv`) |
| `portal.css` | style |
| `portal.test.js` | testy logiki w Node: `node szkolenie/portal.test.js` |
| `testy/e2e.mjs` | test dymny w prawdziwej przeglądarce (Edge headless): `node szkolenie/testy/e2e.mjs szkolenie` (wymaga Node 22+ i Edge w domyślnej ścieżce) |

## Logowanie

Użytkownik `robot.faktury`, hasło `Faktury!2026` (w kodzie strony; to symulacja, nie zabezpieczenie). Zły użytkownik, złe hasło i puste pola dają **ten sam** komunikat „Nieprawidłowy użytkownik lub hasło." (jak w prawdziwych systemach: nie zdradza, co było złe).

## Parametry adresu

Zapamiętywane na czas sesji karty, więc przechodzą przez logowanie. Ustawia je także panel prowadzącego u góry strony. Przycisk **Reset ćwiczenia** czyści dodane faktury, licznik prób i ustawienia.

| Parametr | Wartości | Efekt |
|---|---|---|
| `wersja` | `A` (domyślna), `B` | `B` zmienia identyfikatory i etykiety logowania, paska i eksportu (symulacja zmiany interfejsu) |
| `opoznienie` | `0`…`5000` (ms) | opóźnienie pokazania listy i wyniku filtrowania; w tym czasie widać „Ładowanie…" |
| `awaria` | `0`…`5` | tyle pierwszych prób „Pobierz CSV" kończy się błędem „Usługa eksportu jest chwilowo niedostępna." |
| `bug` | `suma` | pole „Razem" pomija ostatni widoczny wiersz |
| `uczen` | `1` | ukrywa panel prowadzącego |

Pełny opis elementów, reguł walidacji i mapa na bloki warsztatów: repozytorium materiałów, plik `claude/warsztaty/materialy/sut-portal-faktur.md`.
