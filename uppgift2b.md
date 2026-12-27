# 1. Arkitektur

Granskning mot principerna i CLAUDE.md, gjord 2026-12-27 på commit `ffc9b7a`. Ingen kod är ändrad.

## Sammanfattning

Koden följer arkitekturen väl. Lagringsgränsen, importstrukturen och hanteringen av `samples/` håller. Det finns två avvikelser som påverkar data:

1. Hevy-id:n beror på webbläsarens tidszon, så samma fil kan ge dubbletter.
2. En okänd viktkolumn importeras utan vikter och utan felmeddelande.

Resten är en lucka i lint-skyddet, en utspridd enhetskonvertering och dokumentation som inte stämmer med koden.

| Princip | Bedömning |
| --- | --- |
| UI går genom repositoryt, aldrig Dexie direkt | Följs, men lint skyddar bara delvis (avvikelse 3) |
| Deterministiska id:n, omimport skriver över | **Bryts för Hevy** (avvikelse 1) |
| Vikter lagras alltid i kg | Följs för kända kolumner, **okända ger tyst dataförlust** (avvikelse 2) |
| En importfil per app, registrerad i `registry.ts` | Följs, men metodnamnet i CLAUDE.md är fel (avvikelse 6) |
| Gemensam radgruppering i `groupRows.ts` | Följs |
| Typer och enhetshjälpare i `src/domain/` | Följs i huvudsak (avvikelse 4) |
| Bekräfta format mot riktig export | Delvis (avvikelse 2) |
| Påhittad fixtur och test per app | Följs |
| `samples/` committas eller kopieras aldrig | Följs |
| `docs/FEATURES.md` hålls aktuell | **Bryts** (avvikelse 5) |
| Stack och versionsbeslut | Följs |

## Var koden bryter mot principerna

### 1. Hevy-id:n är inte deterministiska mellan tidszoner (hög)

**Princip:** "Workout ids are deterministic (`source + startedAt + name`), so re-importing a file overwrites rather than duplicates."

- `src/importers/hevy.ts:22` tolkar starttiden i webbläsarens tidszon, eftersom filen saknar tidszon.
- `src/importers/groupRows.ts:5` bygger id:t av `startedAt.toISOString()`, alltså UTC.

Bekräftat genom att köra Hevy-fixturen i två tidszoner. Samma pass fick olika id:

| Tidszon | Början av id:t |
| --- | --- |
| UTC | `hevy-2026-06-03T17:30:00.000Z` |
| Europe/Stockholm | `hevy-2026-06-03T15:30:00.000Z` |

Strong och StrengthLog gav samma id i båda. Strong har dock samma svaghet om `Timezone` saknar offset, se reservvärdet `''` i `src/importers/strong.ts:9`.

Testet i `src/importers/groupRows.test.ts:25` fångar inte detta, eftersom det använder ett färdigt `Date`-objekt.

**Förslag:** steg 3 i `docs/plans/high-priority-debt.md`: bygg id:t av starttiden så som den står i filen.

### 2. Okänd viktenhet ger pass utan vikter, utan fel (medel)

**Principer:** "Weights are always stored in **kg**" och "read it to confirm headers, delimiter, date format and units."

- `src/importers/strong.ts:31` och `src/importers/hevy.ts:47` läser bara exakta kolumnnamn för kg och lbs.
- `detect` i `src/importers/strong.ts:43` och `src/importers/hevy.ts:59` kräver ingen viktkolumn.

När jag bytte `Weight (kg)` mot `Weight (lb)` i Strong-fixturen kändes filen igen och gav 0 fel, men alla vikter blev `undefined`. Fel enhet lagras alltså inte, men vikterna försvinner obemärkt.

Dessutom är enheterna bara delvis bekräftade:

- Exporterna i `samples/` har bara kg-kolumner. Pundkolumnerna `Weight (lbs)` och `weight_lbs` är därför obekräftade och saknar test i importörerna.
- StrengthLogs `weight` har ingen enhet i rubriken. `src/importers/strengthlog.ts:36` antar kg.

**Förslag:** ge ett fel när ingen känd viktkolumn finns, och testa pundkolumnerna.

### 3. Lint stoppar inte alla vägar runt repositoryt (låg)

**Princip:** "UI code must go through the repository (via `useRepository()`), never import Dexie directly."

Ingen UI-kod bryter mot regeln i dag. Men `eslint.config.js:32` förbjuder bara paketen `dexie` och `dexie-react-hooks`. En sida kan fortfarande importera `../storage/DexieWorkoutRepository` och skapa en egen instans utan lintfel.

**Förslag:** förbjud även den modulen utanför `src/storage/`, med undantag för `src/main.tsx`.

### 4. En enhetskonvertering ligger utanför `src/domain/` (låg)

**Princip:** `src/domain/` innehåller "app-wide types (…) and unit helpers".

`src/importers/hevy.ts:6` definierar `KM_PER_MILE` och räknar om sträckan på rad 33 och 50. Motsvarande för pund, `lbToKg`, ligger i `src/domain/units.ts:3`.

**Förslag:** flytta omräkningen till `units.ts` nästa gång den behöver ändras eller återanvändas.

### 5. `docs/FEATURES.md` är inte aktuell (låg)

**Princip:** "move items to Done when shipped".

"Delete individual workouts / undo an import batch" står under Ideas. Att ta bort enskilda pass har funnits sedan första commiten (`139f578`), se `src/pages/WorkoutDetailPage.tsx:28`. Att ångra en import finns inte.

**Förslag:** dela punkten i två och flytta den första till Done.

### 6. CLAUDE.md anger fel metodnamn (låg)

CLAUDE.md beskriver `WorkoutImporter` med `parse(rows)`. I koden heter metoden `parseRows` (`src/importers/types.ts:22`) och returnerar platta setrader, inte färdiga pass. Här är det dokumentationen som bör ändras.

## Var koden följer principerna

### Lagring
- `src/storage/WorkoutRepository.ts:5` är ett gränssnitt utan Dexie-typer.
- `dexie` importeras bara i `src/storage/DexieWorkoutRepository.ts:1`.
- Implementationen väljs på ett enda ställe, `src/main.tsx:8`. Det är rätt plats och inget regelbrott.
- `src/pages/ImportPage.tsx:14` och `src/pages/WorkoutDetailPage.tsx:10` använder `useRepository()`. Listan och detaljsidan läser via hookarna i `src/storage/useWorkouts.ts:16` och `:26`, som själva använder `useRepository()`.

### Importörer
- `strong.ts`, `hevy.ts` och `strengthlog.ts` implementerar samma gränssnitt och är registrerade i `src/importers/registry.ts:6`.
- Ingen importör grupperar rader själv. Det sker i `groupRows`, som anropas från `src/importers/importCsv.ts:42`.
- Alla tre källor finns i `WorkoutSource` (`src/domain/types.ts:1`).

### Vikter i kg
- Fälten heter `weightKg`, `bodyweightKg` och `assistanceKg` (`src/domain/types.ts:8-10`), så enheten syns i koden.
- Pund räknas om vid import, inte vid visning.

### Omimport
- `src/storage/DexieWorkoutRepository.ts:23` använder `bulkPut` med id som nyckel, så ett pass med samma id skrivs över.
- De tre exporterna i `samples/` ger unika id:n för alla pass (1 123, 32 och 991).

### Persondata
- `samples/` ignoreras i `.gitignore:14`, och inga filer därifrån finns i git-historiken.
- Ingen fixturrad finns ordagrant i `samples/`. Alla tre appar har fixtur och test.

### Struktur och stack
- Routekomponenterna ligger i `src/pages/` och delad UI i `src/components/`.
- `package.json` har React Router 7 och TypeScript 6 enligt besluten, och `.nvmrc` anger Node 24.
- Inga nätverksanrop finns i `src/`, i linje med "browser-only".

## Inte regelbrott, men bra att känna till

- **`weightKg` har två betydelser:** total vikt eller tillägg till kroppsvikten (`src/importers/strengthlog.ts:36`). Det är fortfarande kg, så regeln följs. Steg 4 i planen åtgärdar det.
- **Överlappande Strong- och Hevy-pass blir dubbletter**, eftersom källan ingår i id:t. Det är dokumenterat under Decisions.

## Rekommenderad ordning

1. Avvikelse 1, eftersom den kan ge dubbletter och ändrar id-formatet.
2. Avvikelse 2, eftersom data kan försvinna obemärkt.
3. Avvikelse 3, 5 och 6, som är små ändringar.
4. Avvikelse 4 vid tillfälle.

## Så gjordes granskningen

Jag läste all källkod, tester, konfiguration och dokumentation. Id:n, enheter och fixturer kontrollerades genom att köra importkoden i ett tillfälligt skript utanför repot. `npm test`, `lint`, `typecheck` och `build` kördes inte, eftersom CLAUDE.md säger att Joel kör dem själv.

# 2. Säkerhet

Granskning av hårdkodade hemligheter, inputvalidering, injection, känsliga data i loggar och osäkra standardvärden, gjord 2026-12-27 på commit `ffc9b7a`. Ingen kod är ändrad.

## Sammanfattning

Inga allvarliga sårbarheter hittades. Appen har ingen server, inga konton och inga nätverksanrop, så angreppsytan är i praktiken CSV-filen man själv väljer att importera. Bristerna gäller främst inputvalidering: felaktiga värden sparas utan varning, eller stoppar importen utan begripligt fel.

| Område | Resultat |
| --- | --- |
| Hårdkodade hemligheter eller uppgifter | Inga fynd |
| Saknad inputvalidering | 6 fynd (S1–S6) |
| Injection (SQL, kommando, path traversal, XSS) | Inga fynd |
| Känsliga data i loggar | Inga fynd i appens kod, en närliggande brist (S7) |
| Osäkra standardvärden | 3 fynd (S7–S9) |

## Alla fynd

| Nr | Allvar | Plats | Fynd |
| --- | --- | --- | --- |
| S1 | Medel | `src/importers/hevy.ts:46` | Värdet `constructor` i `set_type` ger en funktion som settyp, och passen går inte att spara |
| S2 | Medel | `src/pages/ImportPage.tsx:19`, `:31`, `:57`, `:73` | Fel vid filläsning och sparande fångas inte |
| S3 | Medel | `src/domain/units.ts:7` | Ogiltiga, negativa och orimliga tal godtas eller försvinner tyst |
| S4 | Låg | `src/importers/hevy.ts:22`, `:39`, `src/importers/strengthlog.ts:8`, `:30` | Omöjliga datum och negativ passlängd godtas |
| S5 | Låg | `src/importers/hevy.ts:36`, `:41`, `src/importers/strong.ts:21`, `:25`, `src/importers/strengthlog.ts:27`, `:32` | Tomma pass- och övningsnamn godtas |
| S6 | Låg | `src/pages/ImportPage.tsx:20`, `:69`, `src/importers/importCsv.ts:22` | Ingen gräns för filstorlek eller antal rader |
| S7 | Låg | `src/App.tsx:8` | Ingen egen felsida, så React Routers standardsida visar felmeddelande och stack trace |
| S8 | Låg | `vite.config.ts:6` | Utvecklingsservern lämnar ut filerna i `samples/` |
| S9 | Låg | `index.html:3` | Ingen Content Security Policy |

## Saknad inputvalidering

### S1. `set_type` slås upp i ett vanligt objekt (medel)

`src/importers/hevy.ts:46` använder CSV-värdet direkt som nyckel i `setTypes` (rad 10). Ett vanligt objekt ärver egenskaper, så `constructor` ger en inbyggd funktion i stället för `undefined`, och reservvärdet `'normal'` används aldrig.

Bekräftat: importen ger 0 fel, men resultatet kan inte klonas (`DataCloneError`). IndexedDB klonar på samma sätt, så hela sparandet bör misslyckas. Det går inte att köra kod den här vägen.

`src/importers/strong.ts:30` har samma mönster, men skyddas av att värdet görs om till versaler.

**Förslag:** använd `Map` eller `Object.hasOwn`.

### S2. Fel vid läsning och sparande fångas inte (medel)

I `src/pages/ImportPage.tsx` saknar `loadFile` (rad 19) och `save` (rad 31) felhantering. `loadFile` anropas dessutom med `void` på rad 57 och 73. Om filen inte kan läsas, lagringen är full eller S1 inträffar får användaren inget besked.

`handleDelete` i `src/pages/WorkoutDetailPage.tsx:28` har samma brist.

**Förslag:** fånga felen och visa dem på sidan.

### S3. Tal valideras inte (medel)

`parseNumber` i `src/domain/units.ts:7` kontrollerar bara att talet är ändligt. Bekräftat med Hevy-rader, alla utan felmeddelande:

| Värde i filen | Sparas som |
| --- | --- |
| vikt `-100`, reps `-5`, RPE `99` | oförändrat |
| vikt `1e300` | oförändrat |
| vikt `abc` | saknas |
| vikt `1,234` | `1.234`, eftersom komma alltid tolkas som decimaltecken |

Felaktiga värden påverkar volymen och senare även statistiken.

**Förslag:** skilj på tomt och ogiltigt värde, rapportera ogiltiga med radnummer och sätt rimliga gränser per fält. Assisterade set kan behöva en egen regel för negativa tal.

### S4. Datum och passlängd valideras inte (låg)

- `src/importers/hevy.ts:22`: `45 Jun 2026, 99:99` godtas och blir 19 juli 2026.
- `src/importers/strengthlog.ts:8`: alla tal blir datum. `-5` ger ett pass 1969. En orimligt stor starttid stoppas, men först i `src/importers/groupRows.ts:5` och med meddelandet "Invalid time value" utan radnummer. En orimlig sluttid sparas som ogiltigt datum.
- `src/importers/hevy.ts:39` och `src/importers/strengthlog.ts:30`: ett slut före starten ger negativ längd, till exempel −3600 sekunder.

**Förslag:** kontrollera att datumet är giltigt och att slutet inte ligger före starten.

### S5. Tomma namn godtas (låg)

Saknat pass- eller övningsnamn blir en tom sträng i alla tre importörerna (raderna i tabellen ovan). Ett pass utan namn får en tom länk i listan, `src/pages/WorkoutListPage.tsx:54`.

**Förslag:** ge radfel för tomt övningsnamn och ett reservnamn för tomt passnamn.

### S6. Ingen storleksgräns (låg)

`src/pages/ImportPage.tsx:20` läser hela filen till minnet och `src/importers/importCsv.ts:22` tolkar den i huvudtråden. En mycket stor fil kan låsa fliken. `accept` på rad 69 är bara ett filter i fildialogen och gäller inte filer som släpps på sidan.

**Förslag:** avvisa filer över till exempel 20 MB. Den största filen i `samples/` är 1,7 MB (Hevy).

## Osäkra standardvärden

### S7. React Routers standardfelsida används (låg)

`src/App.tsx:8` anger ingen `errorElement` eller `ErrorBoundary`. Databasfel kastas vid rendering (`src/storage/useWorkouts.ts:50`) och hamnar då på standardsidan, som visar felmeddelande och stack trace även i produktion. React Router kan också skriva felet till webbläsarens konsol. Informationen når bara användaren själv.

**Förslag:** lägg till en egen felsida på rotrouten.

### S8. `samples/` går att hämta från utvecklingsservern (låg)

`vite.config.ts:6` använder standardvärdena, där hela projektmappen kan hämtas. Bekräftat: `/samples/hevy.csv` gav status 200, även med CORS-tillstånd för en annan `localhost`-port. `/.git/config` nekades (403).

Servern lyssnar bara på `127.0.0.1`, så filerna är inte åtkomliga från nätverket. Det ändras om den startas med `--host`. Produktionsbygget i `dist/` innehåller inte `samples/`.

**Förslag:** lägg till `samples/**` i `server.fs.deny`. Inställningen ersätter Vites standardlista, så ta med även dess värden.

### S9. Ingen Content Security Policy (låg)

`index.html:3` saknar CSP. Ingen XSS hittades, men en CSP som bara tillåter egna resurser skulle även tekniskt stödja README:s löfte om att data aldrig lämnar datorn.

**Förslag:** sätt CSP i produktionsbygget eller hos webbhotellet. Utvecklingsservern kan behöva mildare regler.

## Kontrollerat utan fynd

### Hemligheter
- Inga lösenord, nycklar eller tokens hittades i spårade filer eller i git-historiken. Sökningen var mönsterbaserad, och `package-lock.json` ingick inte.
- `.env`, `.env.*` och `samples/` ignoreras i `.gitignore:5`, `:6` och `:14`. Inga sådana filer finns i historiken.

### Injection
- **SQL:** ingen SQL används. Dexie anropas med id:n och fasta index, `src/storage/DexieWorkoutRepository.ts:21`, `:29`, `:33` och `:37`.
- **Kommando:** ingen kod startar processer eller använder `eval`.
- **Path traversal:** filnamnet används bara som text, `src/pages/ImportPage.tsx:81` och `src/pages/WorkoutDetailPage.tsx:57`. Id:t i adressen kodas i `src/pages/WorkoutListPage.tsx:48` och `:53` och används bara för databasuppslag.
- **XSS:** all importerad text visas som vanlig React-text, som escapas. `dangerouslySetInnerHTML` används inte.

### Loggar
- Inga `console`-anrop finns i `src/`.
- Felmeddelanden kan innehålla värden ur filen (`src/importers/hevy.ts:27`, `src/importers/strong.ts:15`, `src/importers/strengthlog.ts:23`), men de visas bara på importsidan.

### Beroenden
- `npm audit` gav 0 kända sårbarheter.

## Bra att känna till framöver

- **Lokal lagring är okrypterad.** Träningsdata ligger i klartext i IndexedDB (`src/storage/DexieWorkoutRepository.ts:9`). Det är normalt för en lokal app, men alla sidor på samma adress och port kan läsa den. Det gäller även andra projekt som körs på samma `localhost`-port.
- **CSV-export finns på idélistan** (`docs/FEATURES.md:18`). Text som börjar med `=`, `+`, `-` eller `@` kan då tolkas som formler i Excel.
- **Återställning från JSON** (`docs/FEATURES.md:22`) behöver validera filens innehåll innan det sparas.

## Rekommenderad ordning

1. S1 och S2, som är små ändringar och tillsammans tar bort tysta sparfel.
2. S3–S5, gärna ihop med avvikelse 2 i avsnitt 1, eftersom båda gäller importvalidering.
3. S7 och S8, som är små ändringar.
4. S6 och S9, senast innan appen publiceras.

## Så gjordes granskningen

Jag läste all källkod och konfiguration, sökte i git-historiken och körde `npm audit`. S1, S3 och S4 bekräftades med påhittade CSV-rader i ett tillfälligt skript utanför repot. S8 bekräftades med en tillfällig utvecklingsserver som sedan stängdes. Övriga fynd bygger på kodläsning och är inte provade i webbläsare.

# 3. Kodkvalitet

Granskning av funktioner som gör mer än en sak, otydlig namngivning, saknad felhantering för externa anrop och kod som är svår att läsa utan kommentarer, gjord 2026-12-27 på commit `ffc9b7a`. Ingen kod är ändrad.

## Sammanfattning

Koden är överlag lättläst: små filer, tydliga typer och kommentarer där logiken är svår. De fem allvarligaste problemen är:

| Nr | Allvar | Kategori | Plats | Problem |
| --- | --- | --- | --- | --- |
| K1 | Medel | Felhantering | `src/pages/ImportPage.tsx:19`, `:31`, `src/pages/WorkoutDetailPage.tsx:28` | Fel från fil och databas fångas inte |
| K2 | Medel | Svårläst kod | `src/importers/importCsv.ts:29`, `src/importers/rowError.ts:2` | Oförklarat `+ 2` ger fel radnummer |
| K3 | Medel | Namngivning | `src/domain/types.ts:8`, `src/importers/strengthlog.ts:36`, `src/format.ts:15` | `weightKg` betyder två olika saker |
| K4 | Medel | Gör mer än en sak | `src/pages/ImportPage.tsx:13` | `ImportPage` sköter hela importflödet och all visning |
| K5 | Låg | Svårläst kod | `src/domain/units.ts:15` | `parseDurationSec` blandar tre format och feltolkar vissa värden |

Appen gör inga nätverksanrop. Med "externa anrop" menas därför webbläsarens fil-API och IndexedDB.

## De fem allvarligaste problemen

### K1. Fel från fil och databas fångas inte (medel)

Tre asynkrona funktioner saknar felhantering:

- `loadFile` (`src/pages/ImportPage.tsx:19`) läser filen. Anropen på rad 57 och 73 använder `void`, så felet ignoreras.
- `save` (`src/pages/ImportPage.tsx:31`) skriver till IndexedDB.
- `handleDelete` (`src/pages/WorkoutDetailPage.tsx:28`) tar bort ett pass.

Om något går fel, till exempel att lagringen är full, händer inget synligt. `save` visar inte heller att den pågår, och knappen går att klicka på igen. Läsning från databasen hanteras däremot, i `src/storage/useWorkouts.ts:43`.

Samma brist är S2 i avsnitt 2.

**Förslag:** fånga felen, visa dem på sidan och inaktivera knappen medan sparandet pågår.

### K2. Oförklarat `+ 2` ger fel radnummer (medel)

`src/importers/importCsv.ts:29` och `src/importers/rowError.ts:2` lägger båda till 2 på radens index. Talet står för rubrikraden och att räkningen börjar på 1, men det förklaras inte och finns på två ställen.

Antagandet håller inte heller alltid. Tomma rader hoppas över, och en anteckning kan sträcka sig över flera rader. Bekräftat med påhittade Hevy-rader:

| Fil | Felet står på rad | Meddelandet säger |
| --- | --- | --- |
| Vanlig fil | 3 | `Row 3` |
| Tom rad före felet | 4 | `Row 3` |
| Anteckning på två rader före felet | 4 | `Row 3` |

Flerradiga anteckningar finns i den riktiga Strong-exporten. Dessutom avbryter första felet hela importen (`src/importers/importCsv.ts:45`), så med två trasiga rader visas bara den första.

**Förslag:** samla beräkningen i en namngiven funktion, skriv "post" i stället för "rad" eller räkna ut det verkliga radnumret, och samla alla radfel innan importen avbryts.

### K3. `weightKg` betyder två olika saker (medel)

Fältet är oftast hela vikten, men för kroppsviktsövningar från StrengthLog är det tillägget till kroppsvikten. `src/importers/strengthlog.ts:36` lägger `weight` och `extraWeight` i samma fält, och `src/domain/types.ts:8` nämner inte skillnaden.

`formatSetWeight` (`src/format.ts:15`) gissar betydelsen utifrån om `bodyweightKg` finns. Ett set med totalvikten 100 kg och kroppsvikten 80 kg visas därför som `BW + 100 kg` (bekräftat). Kombinationen finns inte i exporten i `samples/`, så dagens data visas rätt. Risken gäller andra exporter och kommande statistik.

**Förslag:** steg 4 i `docs/plans/high-priority-debt.md`: ett eget fält, `addedWeightKg`, för tillagd vikt.

### K4. `ImportPage` gör för mycket (medel)

Komponenten (`src/pages/ImportPage.tsx:13`) är 137 rader och den längsta funktionen i projektet. Den:

- läser filen och startar tolkningen (rad 19)
- byter format och tolkar om (rad 25)
- sparar till databasen (rad 31)
- räknar set (rad 38)
- hanterar dra och släpp (rad 47)
- visar förhandsgranskning, fel och resultat (rad 79 och 138)

Tillståndet är uppdelat på `pending` och `saved`, som måste ändras i rätt ordning. Felhanteringen i K1 kräver ännu mer tillstånd. Flödet saknar tester och är svårt att testa utan att rendera hela sidan.

**Förslag:** flytta flödet till en hook, `useCsvImport`, och bryt ut `FileDropZone` och `ImportPreview`. Gör det ihop med K1.

### K5. `parseDurationSec` är svårläst och feltolkar värden (låg)

`src/domain/units.ts:15` hanterar klockslag, text med enheter och rena sekunder i samma funktion. Den har namnen `a`, `b`, `c` på rad 22, där `a` är minuter eller timmar beroende på om `c` finns, och en nästlad villkorssats på rad 33. Inget förklarar vilka format som stöds.

Mönstret på rad 30 behöver inte matcha hela texten, vilket ger tysta fel. Bekräftat:

| Värde | Resultat | Rätt |
| --- | --- | --- |
| `1,5h` | 18 000 s (5 timmar) | 5 400 s |
| `500ms` | 30 000 s | 0,5 s eller ogiltigt |
| `abc 5m` | 300 s | ogiltigt |

StrengthLog-exporten i `samples/` använder bara `99:99:99`-format eller tomt värde, så dagens data påverkas inte.

**Förslag:** ta bort textformatet om ingen app använder det. Annars: dela upp i en funktion per format, kräv att hela texten matchar och dokumentera formaten.

## Strax utanför listan

- `cyrb53` (`src/importers/groupRows.ts:96`) är en hashfunktion med oförklarade konstanter. Den bör få en kommentar om att den ingår i passens id och därför inte får ändras.
- Omräkningen från pund och uttrycket för passlängd är upprepade i två importörer var (`src/importers/hevy.ts:39`, `:47`, `src/importers/strong.ts:31`, `src/importers/strengthlog.ts:30`).
- `typeLabels.warmup` i `src/components/SetTable.tsx:6` används aldrig, eftersom rad 34 skriver `'W'` direkt.

## Rekommenderad ordning

1. K1 och K4 tillsammans, eftersom de rör samma kod.
2. K2, gärna ihop med importvalideringen i avsnitt 1 och 2.
3. K3, enligt den befintliga planen.
4. K5 vid tillfälle.

## Så gjordes granskningen

Jag läste all källkod i `src/`. K2, K3 och K5 bekräftades med påhittade värden i ett tillfälligt skript utanför repot, som även kontrollerade vilka format som finns i `samples/`. K1 och K4 bygger på kodläsning och är inte provade i webbläsare.
