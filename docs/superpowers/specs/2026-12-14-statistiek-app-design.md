# Ontwerp: statistiek-app met keuzehulp

Datum: 14 december 2026 · Werknaam: **Stats** (definitieve naam kiest Martijn)

## Waarom

Martijn (Master Black Belt, Lean Nederland) wil een Windows-app waarmee hij
statistische analyses doet en die hem helpt de juiste analyse te kiezen. De app
is ook een instrument voor zijn deelnemers (Green en Black Belts): zij weten
vaak niet welke toets past en lopen vast in Minitab. De app begint daarom bij
de vraag ("wat wil je weten?") en niet bij een menu met toetsnamen.

Wat Martijn heeft gezegd:

- Een Windows-app voor statistische analyses die helpt de juiste analyse te doen.
- Voor hemzelf en voor zijn deelnemers.
- Op de laptop via één link (installeren vanuit Edge), geen .exe.

Al het andere in dit document is een voorstel van de bouwer, met de reden erbij.

## Doelen

1. Iemand met Green Belt-kennis komt van data naar een juiste conclusie zonder
   zelf de toets te hoeven kennen.
2. Elke uitkomst begint met de conclusie in één gewone zin. Daarna de grafiek,
   daarna de cijfers.
3. De cijfers kloppen. Elke analyse is getoetst tegen gepubliceerde
   referentiewaarden.
4. De app start op een dichtgetimmerde zakelijke laptop: geen beheerdersrechten,
   geen Windows-waarschuwing, werkt zonder internet na de eerste keer.
5. De data verlaat de laptop niet.
6. Martijn kan er zonder voorbereiding mee voor de groep staan.

## Geen doel (nu)

- Minitab volledig vervangen. De app dekt wat in de Green en Black Belt
  LSS-opleiding van Lean Nederland aan bod komt, niet alles daarbuiten.
- Accounts, opslag in de cloud, samenwerken in één bestand.
- Een Engelse versie.
- Ontworpen voor de telefoon. De app werkt in een telefoonbrowser, maar het
  ontwerp is voor een laptopscherm.

## Wat de app tot een mislukking maakt, ook als hij werkt

- Een uitkomst die niet klopt.
- Een p-waarde zonder uitleg wat hij betekent voor de vraag van de gebruiker.
- Een menu met tweehonderd opties, zoals Minitab.
- Een deelnemer bij wie de app niet start.
- Een standaardlook: grijze knoppen, kale grafieken, donker dashboard.
- Uitleg die waarschuwt en afraadt in plaats van richting geeft.

## Manieren om het te bouwen

| | Hoe | Voor | Tegen |
|---|---|---|---|
| 1 | **Web-app die zich installeert via één link** (gekozen) | Geen beheerdersrechten, geen waarschuwing, werkt offline, update voor iedereen tegelijk | Technisch geen .exe; eerste keer ± 50 MB downloaden |
| 2 | Klassiek .exe-bestand | Eén bestand, voelt als "echt" programma | Windows-waarschuwing zonder betaald certificaat; zakelijke laptops blokkeren het vaak; update is opnieuw downloaden |
| 3 | Beide verpakkingen | Voor elk wat | Dubbel bouw- en testwerk |

Martijn koos 1, op advies van de bouwer. De reden: de app moet ook bij
deelnemers op een werklaptop starten. Een .exe kan later als verpakking om
dezelfde app.

Afgevallen zonder verdere uitwerking: een app die op een server rekent (dan
verlaat de data de laptop) en een app in Microsofts eigen Windows-techniek
(daarvoor bestaan geen statistiekbibliotheken van hetzelfde niveau).

## Hoe de gebruiker de app meemaakt

Drie stappen, altijd zichtbaar bovenin: **Data → Vraag → Uitkomst**.

### Stap 1. Data

- Plakken uit Excel (Ctrl+V), een .xlsx- of .csv-bestand openen, of een
  oefendataset kiezen.
- De app toont de data als tabel en herkent per kolom het soort: getal,
  categorie of datum/tijd. De gebruiker kan dat per kolom aanpassen.
- Cellen zijn te bewerken; kolommen te hernoemen.
- Getallen met komma en met punt worden allebei begrepen. De app toont
  getallen met een komma.
- Lege cellen en tekst in een getalkolom worden gemeld, niet stil weggelaten.

### Stap 2. Vraag (de keuzehulp)

De app vraagt: **Wat wil je weten?**

1. Hoe ziet mijn data eruit?
2. Is er een verschil tussen groepen, of met een doelwaarde?
3. Is er een verband tussen twee of meer dingen?
4. Is mijn proces stabiel in de tijd?
5. Voldoet mijn proces aan de klanteis?
6. Kan ik mijn meting vertrouwen?

Daarna kiest de gebruiker de kolommen (wat is de uitkomst, wat zijn de
groepen of invloeden). Wat de app zelf uit de data kan halen, vraagt hij niet:
het soort kolom, het aantal groepen, de aantallen, of de data normaal verdeeld
is, of de spreiding per groep gelijk is.

De app komt met één aanbeveling en laat de route door de beslisboom zien:

    Uitkomst is een getal → 2 groepen → niet gepaard → beide groepen normaal
    → Aanbevolen: 2-sample t-toets

Bij elke afslag staat in één zin waarom. De gebruiker kan afwijken ("toch een
andere toets"); de app zegt dan wat dat betekent. Wie de toets al weet, kiest
hem direct uit de lijst **Alle analyses**.

De hele beslisboom is ook als één overzicht te bekijken, als instrument voor
in de training.

### Stap 3. Uitkomst

Altijd in dezelfde volgorde:

1. **De conclusie in één zin**, in de woorden van de vraag. Bijvoorbeeld:
   "Ja, locatie B is gemiddeld 2,3 dagen sneller dan locatie A. Dat verschil
   is geen toeval (p = 0,012)."
2. **De grafiek** die laat zien wat opvalt.
3. **De cijfers** in een tabel, met de naam van de toets zoals Belts hem
   kennen.
4. **Controle van de voorwaarden**, met per voorwaarde of eraan voldaan is.
5. **Wat nu?** Eén of twee vervolgstappen.

Grafiek en tabel zijn te kopiëren naar PowerPoint en Excel. De hele uitkomst
is als rapport op te slaan (PDF via afdrukken).

Uitkomsten van één sessie blijven in een lijst links staan, zodat de gebruiker
terug kan bladeren.

## Analyses in versie 1

De lijst hieronder is leidend. Hij is opgesteld naast het curriculum van
Lean Nederland (Curricula Lean NL opleidingen v7, in Martijns Drive).

**Beschrijven**: grafische samenvatting (kengetallen, histogram, boxplot,
normaliteitstoets), histogram, boxplot per groep, Pareto, tijdreeks (run
chart), spreidingsdiagram, kansplot met normaliteitstoets (Anderson-Darling),
empirische verdelingsfunctie.

**Verschil, uitkomst is een getal**: 1-sample t-toets, 2-sample t-toets
(Welch), gepaarde t-toets, ANOVA (één factor) met vergelijking per paar,
toets op gelijke varianties voor twee of meer groepen (Levene), en zonder
normale verdeling: 1-sample
Wilcoxon, Mann-Whitney, Kruskal-Wallis.

**Verschil, uitkomst is goed/fout of een categorie**: 1 proportie,
2 proporties, chi-kwadraat op een kruistabel.

**Verband**: correlatie (Pearson en Spearman), enkelvoudige regressie met
lijn in de grafiek, meervoudige regressie met controle van de residuen.

**Stabiliteit**: regelkaarten I-MR, Xbar-R, Xbar-S, p, np, c en u, met
markering van punten buiten de regelgrenzen en van reeksen.

**Klanteis**: procescapability bij een normale verdeling (Cp, Cpk, Pp, Ppk,
verwachte uitval in ppm, sigmaniveau), met vooraf de controle op stabiliteit en
normaliteit.

**Meetsysteem**: Gage R&R (gekruist, ANOVA-methode) en Kappa-studie.

### Later, niet in versie 1

Design of Experiments, general linear model, niet-lineaire regressie,
logistische regressie, multi-vari,
capability bij niet-normale data (Box-Cox, Weibull, lognormaal),
steekproefgrootte berekenen, een project opslaan en later heropenen,
de .exe-verpakking, de beslisboom als A4.

## Regels van de keuzehulp (voorstel van de bouwer, door Martijn te toetsen)

Martijn is de vakinhoudelijke eigenaar van deze regels. Ze staan in de app in
één leesbaar bestand, zodat hij ze kan nalezen en laten aanpassen.

- Significantieniveau standaard 0,05, aanpasbaar per analyse.
- Normaliteit: Anderson-Darling. Bij p < 0,05 geldt de data als niet normaal.
- Vergelijken van gemiddelden: zijn alle groepen normaal, of heeft elke groep
  minstens 30 waarnemingen, dan een t-toets of ANOVA. Anders de variant
  zonder normale verdeling (Mann-Whitney, Kruskal-Wallis, Wilcoxon).
- 2-sample t-toets rekent standaard zonder aanname van gelijke varianties
  (Welch), zoals Minitab.
- ANOVA: bij ongelijke varianties (Levene p < 0,05) de Welch-variant; daarna
  vergelijking per paar (Tukey, of Games-Howell bij ongelijke varianties).
- Een proces geldt als niet stabiel bij een punt buiten de regelgrenzen,
  bij 9 punten op rij aan één kant van het gemiddelde, of bij 6 punten op rij
  stijgend of dalend. Andere reeksregels gebruikt de app niet: meer regels
  geven meer vals alarm. (Keuze van de bouwer.)
- Regelkaart: het soort data en de grootte van de subgroep bepalen de kaart
  (losse metingen: I-MR; subgroep 2 t/m 8: Xbar-R; 9 of meer: Xbar-S;
  goed/fout: p of np; aantal fouten: c of u).
- Capability: eerst stabiliteit (regelkaart), dan normaliteit. Is het proces
  niet stabiel of de data niet normaal, dan zegt de app dat de uitkomst niet
  betrouwbaar is en waarom, en toont hem alleen als de gebruiker daarom
  vraagt.
- Kleine aantallen: de app zegt het als een toets met dit aantal weinig kans
  heeft een verschil te vinden.
- Uitschieters worden gemarkeerd en genoemd, nooit stil verwijderd.

Elke conclusie noemt naast de p-waarde ook de grootte van het verschil of
verband, met een betrouwbaarheidsinterval.

## Zelfde uitkomst als Minitab (keuze van de bouwer)

Deelnemers leggen de uitkomst naast Minitab. Waar Minitab anders rekent dan
de standaard van SciPy of statsmodels, volgt de app de methode van Minitab
zoals Minitab die zelf publiceert ("Methods and Formulas"). Dat geldt onder
meer voor de p-waarde van Anderson-Darling, Levene op de mediaan, de schatting
van de spreiding binnen subgroepen bij regelkaarten en capability, en de
exacte toets op een proportie. Wijkt de app bewust af, dan staat dat bij de
uitkomst.

## Taal en toon

Nederlands. Korte zinnen, gewone woorden. De vakterm die Belts uit Minitab
kennen staat erbij (2-sample t-toets, Gage R&R, Cpk). De uitleg geeft
richting en straalt geen twijfel uit.

## Vormgeving

Rustig en verzorgd, in de stijl van Lean Nederland: crème achtergrond, veel
ruimte, grafieken waarin opvalt wat opvalt. Logo en kleuren komen uit
Martijns bestaande materiaal (zijn Drive en leannederland.nl); de bouwer
zoekt die zelf op. Het lettertype is vrij te gebruiken en zit in de app,
zodat hij offline hetzelfde oogt. Geen donker dashboard, geen standaardknoppen.
Overgangen tussen de stappen zijn soepel.

## Oefendata

Een paar meegeleverde datasets, één per soort vraag, duidelijk gelabeld als
oefendata. Ze zijn verzonnen en dat staat erbij. Levert Martijn eigen
datasets uit zijn trainingen, dan vervangen die de verzonnen sets.

## Techniek (keuzes van de bouwer)

- Een statische web-app die zich laat installeren (PWA). Na de eerste keer
  werkt hij offline.
- De statistiek rekent in de browser met Python (Pyodide) en de bibliotheken
  SciPy, statsmodels en pandas, in een achtergrondproces zodat het scherm
  blijft reageren. Het scherm is er direct; de rekenmotor laadt terwijl de
  gebruiker zijn data plakt.
- Alle bestanden van de rekenmotor staan bij de app zelf, niet op een server
  van derden. Zo werkt de app ook achter een bedrijfsfirewall en offline.
- Geen meting van gebruik, geen cookies, geen account.
- De rekenkern is gewone Python-code, los van het scherm, zodat hij los te
  testen is.
- Schermtechniek, grafiekbibliotheek en indeling van de code zijn aan de
  bouwer. Eis: grafieken in de eigen stijl, te kopiëren als afbeelding.

## Testen

- Elke analyse heeft geautomatiseerde tests tegen gepubliceerde
  referentiewaarden. De bron staat bij de test: de NIST-referentiedatasets
  waar die bestaan, en anders uitgewerkte voorbeelden uit de vakliteratuur
  (AIAG MSA-handboek voor Gage R&R, Montgomery voor regelkaarten en
  capability) en uit Minitabs eigen documentatie.
- Voor oplevering draait Martijn vijf tot tien analyses ook in Minitab en
  legt de uitkomsten naast de app.
- De keuzehulp heeft tests per route door de beslisboom.
- De hele app wordt getest in een echte browser: data plakken, vraag kiezen,
  uitkomst lezen, grafiek kopiëren, offline starten.
- Voor oplevering test Martijn zelf op zijn eigen laptop en op een zakelijke
  laptop van een deelnemer.

## Waar de app staat

Martijn koos het gratis GitHub-adres bij de opslagplaats van de code
(mclys.github.io/Stats). Hij zet dat adres zelf eenmalig aan; de bouwer
geeft de klikstappen. Het adres is openbaar bereikbaar voor wie het kent.
De data van gebruikers blijft op hun laptop. De opslagplaats met de code en
dit document is ook openbaar. Een eigen adres onder leannederland.nl kan
later; de app is een map met bestanden en verhuist zonder ombouw.

## Open

- **De naam** van de app. Tot Martijn kiest, heet hij Stats.

## Volgorde van bouwen

0. Een lege schil die zich laat installeren en offline start, met de
   rekenmotor erin maar nog zonder analyses. Die gaat als eerste naar een
   echte zakelijke laptop. Start hij daar niet, dan weten we dat vóór er
   iets op gebouwd is.
1. Het skelet: data erin, keuzehulp, uitkomstscherm, kopiëren, met de
   analyses onder "Beschrijven".
2. Verschil (alle toetsen).
3. Verband.
4. Stabiliteit en klanteis.
5. Meetsysteem.
6. Oefendata en afwerking.

Na stap 1 krijgt Martijn iets te zien waar hij op kan reageren.
