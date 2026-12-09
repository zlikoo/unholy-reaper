# Unholy Reaper MC · Verwaltungstool

Internes Verwaltungstool für den Motorradclub „Unholy Reaper MC“ auf dem GTA-Roleplay-Server „Unity Life“. Alle Daten (Mitglieder, Fahrzeuge, Geld, Waffen) sind fiktive In-Game-Daten.

Funktionen:

- Login mit Benutzername und Passwort (bcrypt-Hash), Sitzungen in der Datenbank, Sperre nach 5 Fehlversuchen
- Rechte nach Rang: President, Vice President, Sergeant at Arms, Secretary/Treasurer, Road Captain, Enforcer, Fullpatch, Prospect, Hangaround, dazu das Häkchen „Admin (IT)“ für alle Rechte
- Dashboard mit Funkkanälen (Primary, Secondary, Auto), Kontostand, Fahrzeugen, Waffenbestand, Mitgliedern, Terminen, eigenen fälligen Schließfächern und eigenem Beitragsstand
- Schwarzes Brett mit Kategorien, Terminen, Anpinnen und Sichtbarkeit nach Rang, Zusagen zu Terminen („Bin dabei“, „Vielleicht“, „Kann nicht“)
- Fahrzeuge mit Suche, Filtern, Karten- und Tabellenansicht, Ein-/Auslagern mit einem Klick
- Kasse mit Kontostand, 30-Tage-Diagramm, Verlauf und Freigabe großer Auszahlungen
- Clubbeiträge (wöchentlich): wer bis wann bezahlt hat, Rückstände, Buchung direkt in die Kasse
- Church-Protokoll: Anwesenheit, Protokolltext und Beschlüsse mit Abstimmungsergebnis
- Verwarnungen und Strikes mit Vorfall, Stellungnahme und Konsequenz
- Waffenlager mit Aus- und Rückgabe (auch Teilmengen), „Wer hat was“ und Bestand getrennt nach Waffen, Munition und Ausrüstung
- Preisliste für Waffen und Munition (Munition, Schuss, Joule, Reichweite; Pistolen und Schrot mit legal oder illegal) mit Bestellrechner
- Rezepte (z. B. Moonshine, Hashmuffins): Schritte mit Teilen, was dabei herauskommt, Erlös und Abnehmer
- Akte: andere Gangs und Clubs mit eigener Farbe, ihre Turfs auf der Server-Karte (Zoom bis auf Straßenebene, Turfs direkt einzeichnen), Orte wie Dealer und Verstecke als Pins und eine Kartei pro Gruppe mit Mitgliedern (Foto), Ankäufen, Ringen und Vorfällen
- Spielhalle: Slot-Maschine gegen die Clubkasse, Guthaben schalten Treasurer, President und Vice frei, Ein- und Auszahlungen landen automatisch in der Kasse
- Schließfächer mit Nummer und PIN (verschlüsselt), 14-Tage-Miete mit Fälligkeitsanzeige (jeder bezahlt sein eigenes Fach), sichtbar nur für freigegebene Ränge und den Besitzer
- Mitgliederverwaltung mit Rang, Sponsor, Beitrittsdatum, Telefonnummer, Notizen, Aktiv/Inaktiv
- Notfallkontakte: alle aktiven Mitglieder ab Prospect mit Name und Telefonnummer (ohne Rang und Spitzname), zum Kopieren, als PDF oder per Link für EMS
- Clubregeln, Hierarchie, Regeln für Hangarounds und Prospects (in der App pflegbar)
- Aktivitätslog für jede Änderung, mit Benutzer, Zeit und Vorher/Nachher

## Voraussetzungen

- Node.js 20.19, 22.12 oder neuer (empfohlen: aktuelle LTS-Version)
- npm

## Einrichtung

```bash
npm install
```

`npm install` erzeugt dabei automatisch den Prisma-Client.

Konfiguration anlegen (unter Windows `copy` statt `cp`):

```bash
cp .env.example .env
```

In der `.env` einen eigenen `SECRET_KEY` eintragen. Damit werden die Codes und Passwörter der Schließfächer verschlüsselt. Einen Zufallswert erzeugt dieser Befehl:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Datenbank anlegen:

```bash
npm run db:deploy
```

Danach entweder Beispieldaten laden (zum Ausprobieren) oder direkt den ersten Admin-Account anlegen (siehe unten):

```bash
npm run db:seed
```

App starten:

```bash
npm run dev
```

Die App läuft dann unter http://localhost:3000.

## Ersten Admin-Account anlegen

Der erste Account bekommt Admin-Rechte und den Rang President (anderer Rang z. B. mit `--rank fullpatch`) und kann danach alle weiteren Mitglieder in der App unter „Mitglieder → Mitglied aufnehmen“ anlegen. Ist die Datenbank noch leer, legt das Skript außerdem die Clubregeln, die Hierarchie und die Regeln für Hangarounds und Prospects mit euren Startinhalten an (Quelle: `src/features/rules/default-rules.ts`).

Interaktiv (fragt Benutzername, Name und Passwort ab):

```bash
npm run admin:create
```

Oder mit Parametern:

```bash
npm run admin:create -- --username grim --name "Elias Voss" --password "mindestens8zeichen"
```

Regeln: Benutzername 3–30 Zeichen (Kleinbuchstaben, Ziffern, `.`, `_`, `-`), Passwort mindestens 8 Zeichen.

Notfallzugang: Kann sich kein President mehr einloggen, setzt `--reset` ein vorhandenes Konto zurück (neues Passwort, Rang President, aktiv) und meldet es überall ab:

```bash
npm run admin:create -- --username grim --password "neuesPasswort123" --reset
```

Jedes Mitglied ändert sein Passwort selbst unter „Profil“ (unten in der Seitenleiste).

## Demo-Zugänge

Nach `npm run db:seed` gibt es diese Konten, alle mit dem Passwort `reaper123`:

| Benutzername | Rang |
|---|---|
| grim | President |
| hatchet | Vice President |
| bones | Sergeant at Arms |
| ledger | Secretary / Treasurer |
| wheels | Road Captain |
| tank | Enforcer |
| byte | Fullpatch + Admin |
| spoke, rust | Fullpatch |
| smoke | Fullpatch (inaktiv, Login gesperrt) |
| rookie | Prospect |
| dust | Hangaround |
| unity | Unity (Server-Team, nur lesen) |

Der Seed bricht ab, wenn schon Mitglieder existieren. `npm run db:seed -- --force` löscht vorher **alle** Daten.

Für den echten Einsatz mit einer leeren Datenbank starten: Dev-Server stoppen, `prisma/dev.db` löschen, `npm run db:deploy` ausführen und mit `npm run admin:create` den eigenen Admin anlegen.

## Rechte

Lesen dürfen alle ab Prospect, die Preisliste aber erst ab Fullpatch. Die Kasse sehen nur Officers und Enforcer (nicht Fullpatch), das Waffenlager nur President, Vice, Sergeant at Arms und Enforcer. Admins sehen immer alles. Hangarounds sind keine Mitglieder und sehen nur Dashboard, Schwarzes Brett (Aushänge „für alle“) und die Clubregeln. **Unity** ist der Rang für den Admin des Servers, der das Tool kontrolliert: sieht alles, was der President sieht, kann aber nichts ändern.

| Bereich | Hangaround | Prospect | Fullpatch | Enforcer | Road Captain | Secretary/Treasurer | Sergeant at Arms | Vice | President | Unity | Admin |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Fahrzeuge anlegen, bearbeiten, ein-/auslagern | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Fahrzeuge löschen | – | – | – | – | ✓ | – | ✓ | ✓ | ✓ | – | ✓ |
| Waffen ausgeben, als verloren melden | – | – | – | ✓ | – | – | ✓ | ✓ | ✓ | – | ✓ |
| Waffen einlagern, Rückgaben annehmen, Posten bearbeiten | – | – | – | ✓ | – | – | ✓ | ✓ | ✓ | – | ✓ |
| Waffen-Posten löschen | – | – | – | ✓ | – | – | ✓ | ✓ | ✓ | – | ✓ |
| Schließfächer anlegen | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Miete eintragen (nur für das eigene Fach)³ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Schließfächer bearbeiten, löschen, Zugriff ändern | – | – | – | – | – | – | ✓ | ✓ | ✓ | – | ✓ |
| Alle Schließfächer sehen (unabhängig von der Freigabe) | – | – | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ |
| Kasse sehen (Kontostand, Buchungen) | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Waffenlager sehen | – | – | – | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| Preisliste sehen und Bestellung ausrechnen | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Rezepte anlegen, bearbeiten, löschen | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Funkkanäle ändern (Dashboard) | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Preisliste pflegen (Preise, Einträge, Kategorien) | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Kasse buchen und Buchungen löschen | – | – | – | ✓ | – | ✓ | – | ✓ | ✓ | – | ✓ |
| Große Auszahlungen freigeben, Freigabegrenze ändern | – | – | – | – | – | ✓ | – | – | ✓ | – | ✓ |
| Church-Protokolle lesen | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Church anlegen, Anwesenheit und Beschlüsse eintragen | – | – | – | – | – | ✓ | – | ✓ | ✓ | – | ✓ |
| Verwarnungen und Strikes aller Mitglieder sehen | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Verwarnungen und Strikes eintragen, bearbeiten, erledigen | – | – | – | ✓ | – | – | ✓ | ✓ | ✓ | – | ✓ |
| Beitragsliste sehen (wer bis wann bezahlt hat) | – | – | – | – | – | ✓ | – | ✓ | ✓ | ✓ | ✓ |
| Beiträge buchen, Wochenbeitrag ändern | – | – | – | – | – | ✓ | – | – | ✓ | – | ✓ |
| Akte lesen (Gruppen, Turfs, Orte, Kartei) | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Vorfälle in der Akte melden (eigene bearbeiten) | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Vertrauliches in der Akte sehen | – | – | – | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Akte pflegen: Gruppen, Turfs, Orte, Karte, Mitglieder, Ankäufe | – | – | – | ✓ | – | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Spielhalle: spielen (mit freigeschaltetem Guthaben)² | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Spielhalle: Guthaben freischalten, auszahlen, Einstellungen² | – | – | – | – | – | ✓ | – | ✓ | ✓ | – | ✓ |
| Notfallkontakte sehen (eigene Nummer im Profil eintragen kann jeder) | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Teilen-Link der Notfallkontakte (z. B. für EMS) erstellen, erneuern, sperren | – | – | – | – | – | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Mitglieder aufnehmen, Ränge vergeben, Passwörter zurücksetzen, kicken | – | – | – | – | – | – | – | ✓¹ | ✓ | – | ✓ |
| Aushänge veröffentlichen (eigene bearbeiten) | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Bei Terminen zu- oder absagen | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| Alle Aushänge bearbeiten, anpinnen | – | – | – | – | ✓ | – | ✓ | ✓ | ✓ | – | ✓ |
| Aushänge „nur Officers“ sehen | – | – | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Clubregeln pflegen | – | – | – | – | – | ✓ | – | ✓ | ✓ | – | ✓ |
| Aktivitätslog einsehen | – | – | – | – | – | – | – | – | – | – | ✓ |

**Admin (IT)** ist kein Rang, sondern ein Häkchen am Mitglied: Es gibt alle Rechte, unabhängig vom Club-Rang (z. B. „Fullpatch + Admin“). Admins dürfen auch ihren eigenen Rang ändern; das eigene Admin-Häkchen entziehen kann man sich nicht selbst. Der Vice President sieht alles, was der President sieht (auch Beitragsliste und alle Schließfächer). ¹ Der Vice vergibt weder die Ränge President und Unity noch das Admin-Häkchen und kann President-, Unity- und Admin-Konten nicht bearbeiten oder kicken (auch kein Passwort-Reset). ² Erst nach der Freigabe der Spielhalle; vorher sieht sie nur der Treasurer (und Admins). ³ Jeder nur für das Fach, das auf ihn läuft; Admins für alle (zum Korrigieren).

Zusätzliche Regeln bei Mitgliedern: Nur der President vergibt den Rang President und bearbeitet President-Konten. Niemand kann den eigenen Rang ändern oder sich selbst deaktivieren. Deaktivierte Mitglieder werden sofort abgemeldet.

Unity-Konten zahlen keine Beiträge und stehen nicht in Notfallkontakten, Church-Anwesenheit und Auswahllisten (Fahrzeugbesitzer, Waffenausgabe, Sponsor).

**Kicken:** Auf der Seite eines Mitglieds unter „Aus dem Club werfen“ (President, Vice, Admins; mit Grund, freiwillig). Das Konto wird deaktiviert und sofort abgemeldet, ein Admin-Häkchen fällt weg. Datum und Grund stehen beim Mitglied, im Log und in der Mitgliederliste (Filter „Gekickt“). Kasse, Log und Verwarnungen bleiben erhalten. Hält das Mitglied noch Waffen, Fahrzeuge oder ein Schließfach, zeigt die Seite das vorher an. Rückgängig: unter „Bearbeiten“ wieder auf aktiv setzen.

Alle Rechte stehen an einer Stelle: `src/features/auth/permissions.ts`. Jede Seite und jede Server Action prüft sie serverseitig, die Buttons in der Oberfläche werden nur zusätzlich ausgeblendet.

## Kasse und Freigaben

Der Kontostand ergibt sich aus allen gebuchten Ein- und Auszahlungen. Auszahlungen über der Freigabegrenze (Standard 10.000 $, einstellbar auf der Kassenseite) landen als „wartet auf Freigabe“ und zählen erst nach der Freigabe. Freigeben dürfen Secretary/Treasurer und President, aber nicht bei der eigenen Auszahlung (Vier-Augen-Prinzip). Auszahlungen, die nicht durch den Kontostand gedeckt sind, werden abgelehnt.

## Zusagen zu Terminen

Jeder Aushang mit Termin bekommt Knöpfe für „Bin dabei“, „Vielleicht“ und „Kann nicht“. Antworten kann jeder, der den Aushang sieht (auch Hangarounds bei Aushängen „für alle“), außer Unity. Ein zweiter Klick auf die eigene Antwort zieht sie zurück. Unter dem Aushang stehen Zähler und Namen; auf dem Dashboard zeigen die „Nächsten Termine“ die Zähler und Schnellknöpfe. Nach Beginn des Termins sind keine Antworten mehr möglich. Zusagen landen bewusst nicht im Aktivitätslog.

## Notfallkontakte

Unter „Notfallkontakte“ (`/notfall`) stehen alle aktiven Mitglieder ab Prospect mit Name und Telefonnummer, nach Namen sortiert wie ein Telefonbuch. Ränge und Spitznamen (Road Names) stehen bewusst nicht drin, weil die Liste auch an EMS geht; Hangarounds sind nicht in der Liste. Jede Nummer lässt sich mit einem Klick kopieren, „Liste kopieren“ kopiert alle Nummern als Text (z. B. für Discord oder die Notizen im Handy). „Als PDF speichern“ lädt die Liste als A4-PDF herunter (Logo, Stand mit Datum und Uhrzeit, Tabelle mit Name und Telefon, mehrseitig mit Seitenzahlen), zum Speichern oder Ausdrucken; erzeugt wird es auf dem Server mit `pdf-lib` (`src/features/members/emergency-pdf.ts`, Route `/api/notfall/pdf`). Die Seite und das PDF sehen alle ab Prospect.

**Link für EMS (ohne Login):** President, Vice, Sergeant at Arms und Secretary/Treasurer (und Admins) können auf der Seite einen Teilen-Link erstellen, z. B. für EMS oder zum Posten in TeamSpeak. Wer ihn öffnet, sieht die Liste ohne Account, immer mit dem aktuellen Stand, und kann sie als PDF speichern (`/kontakte/<Schlüssel>`). Es gibt immer nur einen gültigen Link: „Neuen Link erzeugen“ macht den alten sofort ungültig, „Link sperren“ schaltet ihn ganz ab. Der Schlüssel ist zufällig (144 Bit) und liegt verschlüsselt in den Einstellungen; die Seite wird nicht von Suchmaschinen erfasst und gibt den Link nicht per Referrer weiter. Erstellen, Erneuern und Sperren stehen im Log. Achtung: Wer den Link hat, sieht Namen und Nummern; bei Verdacht einfach neu erzeugen.

Die eigene Nummer trägt jedes Mitglied im Profil ein (leer lassen entfernt sie); President, Vice und Admins können sie auch im Mitgliederformular ändern. Wer ab Prospect noch keine Nummer hat, bekommt auf dem Dashboard einen Hinweis. Hangarounds können ihre Nummer schon eintragen; sie erscheint, sobald sie Prospect werden. Erlaubt sind Ziffern, dazu + - / ( ) und Leerzeichen.

## Funk

Auf dem Dashboard steht für alle ab Prospect die Karte „Funk“ mit den Kanälen Primary, Secondary und Auto, jeweils mit Kopier-Symbol, dazu wann und von wem sie zuletzt geändert wurden. Ändern darf jeder außer Hangarounds über den Stift neben „Funk“ direkt in der Karte. Alle 24 Stunden erzeugt die App automatisch neue Zufallskanäle (beim nächsten Öffnen des Dashboards, nur einmal auch bei gleichzeitigen Aufrufen); eine manuelle Änderung startet die 24 Stunden neu. Ist der Funk aufgeflogen, erzeugt der Knopf „Aufgeflogen“ sofort neue Kanäle. Kanäle sind immer dreistellige Zahlen ohne Komma (100 bis 999), automatisch erzeugte wie manuell eingetragene. Jede Änderung steht im Log.

## Rezepte

Unter „Rezepte“ (ab Prospect) steht, wie Moonshine, Hashmuffins und Co. hergestellt werden: je Schritt die benötigten Teile, dazu was pro Durchgang herauskommt (z. B. „ergibt 10× Moonshine“), optional Erlös pro Stück (die App rechnet den Erlös pro Durchgang aus) und Abnehmer. Preise einzelner Teile werden bewusst nicht geführt. Rezepte anlegen, bearbeiten und löschen darf jeder außer Hangarounds; jede Änderung steht im Log.

Die Schritte stehen als Text im Formular, je Zeile ein Schritt:

```
Destille: Tapeziertisch, Glaskolben, Kupferkessel, Klopffass, Kochtopf
Glasflaschen: Kupferkessel, 6x Pisswasser Bier
```

Mengen wie „6x“ werden hervorgehoben, Zeilen ohne Doppelpunkt erscheinen als Hinweis. Moonshine und Hashmuffins aus der Excel-Tabelle legt die Datenbank-Migration an.

## Preisliste und Bestellrechner

Unter „Preisliste“ (ab Fullpatch; Prospects und Hangarounds sehen sie nicht) stehen alle Waffen und die Munition nach Kategorien (Pistolen, Auto Waffen, Schrot, SMG groß, Sniper, Ammo), jeweils mit Preis und optional Munition, Schuss, Joule und Reichweite. Bei Pistolen und Schrot ist jeder Eintrag als „legal“ (grün) oder „illegal“ (rot) markiert, je nachdem, ob man ihn im Spiel legal besitzen darf; die anderen Kategorien haben keine Markierung. Mengen eintragen rechnet die Bestellung je Kategorie und gesamt aus; „Bestellung kopieren“ legt eine fertige Textliste in die Zwischenablage (z. B. für Discord). Posten ohne Preis werden markiert und nicht mitgerechnet.

Nur der Vorstand (President, Vice, Sergeant at Arms, Secretary/Treasurer) und Admins pflegen die Liste unter „Preise bearbeiten“: Preise und Details je Zeile ändern, mit dem Häkchen „Legal“ festlegen, ob ein Eintrag legal ist (ohne Häkchen gilt er als illegal), mit „Legal/illegal“ im Kopf einer Kategorie die Markierung für diese Kategorie ein- oder ausschalten (eingeschaltet sind Pistolen und Schrot), Einträge hinzufügen, löschen, sortieren oder in eine andere Kategorie schieben, Kategorien anlegen, umbenennen und sortieren. Jede Änderung steht im Log (z. B. „Preis von „Bretta“ geändert: 4.500 $ → 5.000 $“). Die Startliste mit den Namen aus der Excel-Tabelle legt die Datenbank-Migration an, Preise sind anfangs leer.

## Buchungen übernehmen (alte Excel-Kasse)

Unter Kasse → „Übernehmen“ trägt das Kassen-Team viele Buchungen auf einmal ein: In Excel die Spalten Verwendung, Einnahmen und Ausgaben markieren, kopieren und einfügen (oder je Zeile `Verwendung;Einnahme;Ausgabe`). Die Vorschau zeigt jede Buchung, die erkannte Kategorie und den Kontostand danach. Kopfzeilen und Zeilen ohne Betrag werden übersprungen. Alle Buchungen bekommen das gewählte Datum, gelten sofort als gebucht und stehen als ein Eintrag im Log.

## Clubbeiträge

Der Clubbeitrag ist wöchentlich fällig (Standard 500 $, einstellbar unter „Beiträge“). Beitragspflichtig sind alle aktiven Mitglieder ab Prospect, Hangarounds nicht.

- **Beiträge** (`/beitraege`) zeigt President, Vice President, Secretary/Treasurer und Admins alle Mitglieder mit Status: „Bezahlt bis …“, „Morgen fällig“, „X Wochen offen · Betrag“ oder „Noch nie bezahlt“. Rückstände stehen oben. Buchen dürfen President, Secretary/Treasurer und Admins; der Vice sieht die Liste ohne Buchungsknöpfe.
- **„+1 Woche“** bucht eine Woche mit heutigem Datum. Das Formular daneben bucht mehrere Wochen, einen anderen Betrag oder ein anderes Zahlungsdatum.
- Eine Zahlung deckt zuerst offene Wochen ab und verlängert dann den Zeitraum. Mit „Offene Wochen erlassen“ beginnt der neue Zeitraum am Zahlungstag (z. B. nach einer Pause).
- Jede Zahlung wird automatisch als Einzahlung (Kategorie „Mitgliedsbeitrag“) in der Kasse gebucht. Gelöscht wird sie unter „Beiträge“ (nur die letzte Zahlung eines Mitglieds), dabei verschwindet auch die Kassenbuchung.
- Wer gezahlt hat, sehen nur President, Vice President, Secretary/Treasurer und Admins. Alle anderen sehen in der Kasse nur Betrag und Beschreibung, im Log fehlen die Beitragseinträge. Jedes Mitglied sieht den eigenen Stand im Dashboard und im Profil.

## Church-Protokoll

Unter „Church“ (ab Fullpatch sichtbar) steht jede Clubversammlung mit Datum, Ort, Protokolltext, Anwesenheit und Beschlüssen. President, Vice President und Secretary/Treasurer legen Churches an und pflegen sie; geplante Churches erscheinen oben und auf dem Dashboard unter „Nächste Termine“.

- **Protokoll mitschreiben**: „Bearbeiten“ öffnet ein großes Schreibfeld über die ganze Breite. „Speichern“ (oder Strg+S bzw. Cmd+S) sichert, ohne die Seite zu verlassen; „Speichern und schließen“ geht zurück zum Protokoll. Unten steht, ob alles gespeichert ist. Enter nach einem „- “-Punkt beginnt den nächsten Punkt, Enter auf einem leeren Punkt beendet die Liste. Der Browser hält einen Entwurf vor: Wird die Seite ohne Speichern geschlossen, bietet sie ihn beim nächsten Öffnen an. Reine Protokolländerungen landen höchstens alle 15 Minuten im Log.
- **Anwesenheit**: je Mitglied ab Fullpatch „Anwesend“, „Entschuldigt“ oder „Gefehlt“. „Rest auf anwesend“ setzt alle noch offenen Mitglieder auf anwesend. Die Übersicht zeigt die Anwesenheitsquote der letzten 10 Churches, jedes Mitglied sieht die eigene im Profil.
- **Beschlüsse** mit Ja, Nein und Enthaltung. Einfache Mehrheit: mehr Ja als Nein. Zweidrittelmehrheit: mindestens zwei Drittel der Ja- und Nein-Stimmen sind Ja. Enthaltungen zählen nicht mit. Die App zeigt „Angenommen“ oder „Abgelehnt“.

## Verwarnungen und Strikes

Unter „Verwarnungen“ dokumentieren Sergeant at Arms, Enforcer, Vice President und President Regelverstöße: Mitglied, Art (Verwarnung oder Strike), Datum, verletzte Regel (Vorschläge aus den Clubregeln), Vorfall, Stellungnahme des Mitglieds und Konsequenz. Einträge sind „offen“, bis sie als „erledigt“ markiert werden. Officers und Enforcer sehen alle Einträge und auf der Mitgliedsseite die offenen; jedes Mitglied sieht nur die eigenen im Profil und bekommt bei offenen Einträgen einen Hinweis im Dashboard. Gegen sich selbst kann niemand etwas eintragen. Ein festes Strike-Limit gibt es nicht, die Konsequenz entscheidet der Club.

## Akte und Karte

Unter „Akte“ stehen links die anderen Gruppen (Gangs, MCs, Mafia, Kartelle, Firmen, Behörden) und rechts die Server-Karte mit ihren Turfs. Jede Gruppe hat ein Verhältnis zu uns (feindlich, angespannt, neutral, freundlich, verbündet, eigenes Gebiet), Anführer, Gebiet in Worten, Notizen und eine eigene Farbe, mit der ihre Turfs gezeichnet werden; mit einer zweiten Farbe wird der Turf gestreift (z. B. rot/blau). Feindliche Gruppen stehen oben, die Liste lässt sich durchsuchen und nach Gangs, MCs und Feindlich filtern.

Liste und Karte hängen zusammen: Eine aufgeklappte Gruppe wird auf der Karte hervorgehoben (die anderen treten zurück), „Auf Karte“ fliegt zu ihren Turfs, ein Klick auf einen Turf klappt die Gruppe auf. Namen stehen ab einer mittleren Zoomstufe auf den Turfs.

Einzeichnen (Vorstand: Sergeant at Arms, Enforcer, Treasurer, Vice, President): Gruppe aufklappen, „Turf zeichnen“, dann die Ecken des Gebiets nacheinander anklicken, optional einen Namen vergeben (z. B. „Grove Street“) und speichern. Eine Gruppe kann mehrere Turfs haben. „Ecken ändern“ zeigt die Ecken zum Verschieben; ein Klick auf die Karte fügt an der nächsten Kante eine Ecke ein, Rechtsklick auf eine Ecke entfernt sie. Esc bricht ab.

**Orte:** Neben Turfs gibt es Pins für Dealer, Verstecke, Treffpunkte und Sonstiges. „Ort setzen“, dann auf die Stelle klicken, Art, Name, optional die Gruppe (der Pin nimmt dann ihre Farbe an), eine Notiz und „vertraulich“ eintragen. Ein Klick auf einen Pin öffnet ihn zum Bearbeiten, Verschieben (ziehen) oder Löschen; wer nicht pflegen darf, sieht nur Name, Art, Gruppe und Notiz. Oben rechts auf der Karte lassen sich die Ebenen „Turfs“ und „Orte“ einzeln ausblenden. Die Orte einer Gruppe stehen auch in ihrer Kartei.

Die Karte lädt man unter „Akte → Karte“ einmal hoch (ein großes Bild der ganzen Insel, bis 16.384 Pixel). Der Browser zerlegt sie in Kacheln (256 × 256 Pixel, mehrere Zoomstufen) und schickt sie in kleinen Paketen an den Server; sie liegen in der Datenbank (Tabelle `MapTile`), nicht im Repository. Bei einer 8.192-Pixel-Karte sind das 1.365 Kacheln mit zusammen etwa 4 MB. Beim Anzeigen lädt der Browser nur die sichtbaren Kacheln, deshalb bleibt auch der Zoom bis auf Straßenebene flüssig. Turfs sind relativ zum Bild gespeichert (0 bis 1): Eine neue Karte muss denselben Ausschnitt zeigen, sonst verrutschen sie. Erst wenn alle Kacheln angekommen sind, wird die neue Karte aktiv und die alte gelöscht.

### Kartei

Jede Gruppe hat eine Kartei (in der Liste „Kartei“ oder direkt `/akte/gruppen/…`):

- **Steckbrief:** Farbe, Verhältnis, Ringe (Waffenring, Drogenring, Hehlerring; auch als Filter in der Liste), Anführer, Gebiet, Notizen.
- **Mitglieder:** Name, Spitzname, Rolle, Telefon, Fahrzeuge und Kennzeichen, Status (aktiv, im Knast, tot, unbekannt), Gefahr und ein Foto als Link wie bei den Fahrzeugen. Ohne Foto oder wenn der Link nicht lädt, erscheint das Fahndungsfoto „Unbekannt“ (`public/fahndungsfoto-unbekannt.svg`). Die Liste ist kompakt (eine Zeile pro Person, Anführer zuerst, Tote zuletzt), ein Klick zeigt Foto, Notizen und Bearbeiten. Der Zähler zeigt „x / 20“, weil Gruppen auf dem Server höchstens 20 Mitglieder haben; beim Eintragen über 20 erscheint ein Hinweis.
- **Ankauf:** welche Materialien die Gruppe ankauft und was sie pro Stück zahlt (z. B. Plastik für 100 $), mit Stand und Notiz (wo, wann, wie viel). Unter „Akte → Ankaufspreise“ stehen alle Gruppen nebeneinander: je Material der beste Preis oben.
- **Vorfälle:** Datum, Art (Schießerei, Überfall, Beef, Treffen, Deal, Sonstiges), was passiert ist, Beteiligte, Folgen. Ändert der Vorstand das Verhältnis einer Gruppe, entsteht automatisch ein Eintrag „Verhältnis: neutral → feindlich“ mit dem angegebenen Grund.

Mitglieder, Ankäufe und den Steckbrief pflegt der Vorstand; Vorfälle melden darf jedes Vollmitglied (eigene Meldungen auch ändern und löschen). Einträge mit dem Häkchen „vertraulich“ sieht nur der Vorstand, auch nicht in der Suche. Die Suche in der Akte findet Gruppen auch über ihre Mitglieder: Name, Spitzname, Telefonnummer oder Kennzeichen.

## Spielhalle

Unter „Spielhalle“ spielen Mitglieder an einer Slot-Maschine gegen die Clubkasse. Gespielt wird nur mit Guthaben, das vorher bezahlt wurde:

1. Das Mitglied gibt Treasurer, President oder Vice das Geld. Die schalten unter „Spielhalle → Verwaltung“ eine Session mit diesem Betrag frei. Das bucht eine Einzahlung in die Kasse (Kategorie „Spielhalle“). Läuft schon eine Session, wird sie aufgeladen.
2. Das Mitglied dreht mit einem der Einsätze (Standard: 100, 250, 500, 1.000 $). Gewinne und Verluste ändern nur das Guthaben der Session; jeder Dreh wird gespeichert. Mit „Auto-Spin“ (10, 25, 50 oder 100×) dreht die Maschine mit dem gewählten Einsatz von selbst weiter; sie hält bei Jackpot, bei einem Fehler oder wenn das Guthaben nicht mehr reicht, und lässt sich jederzeit stoppen. Jeder Dreh läuft dabei einzeln über den Server, wie von Hand. Nach jedem Gewinn erscheint die **Risikoleiter**: Ein Licht springt zwischen der nächsten Stufe und 0 hin und her, bis man drückt (Leertaste oder „Leiter drücken“). Dann läuft es kurz langsamer weiter und bleibt auf dem Ergebnis stehen: entweder verdoppelt sich der Gewinn (eine Stufe höher) oder er ist ganz weg. Wo es stehen bleibt, würfelt der Server 50:50, nicht der Zeitpunkt des Drückens. „… nehmen“ steigt aus. Die Leiter geht bis höchstens 100× Einsatz, wer oben ankommt, bekommt den Gewinn automatisch. Weiterdrehen nimmt den Gewinn ebenfalls an, und bei Auto-Spin erscheint die Leiter erst nach dem letzten Dreh. Auch hier würfelt der Server; der Gewinn steckt schon im Guthaben, das Drücken bucht nur den Unterschied. Weil die Chance fair ist, bleibt die Auszahlungsquote bei 90 %.
3. Zum Aufhören fordert das Mitglied die Auszahlung an. Treasurer, President oder Vice geben das Geld und klicken „ausgezahlt“. Das bucht die Auszahlung aus der Kasse (ohne Freigabeschritt). Ist das Guthaben bei 0, endet die Session ohne Buchung.

Die Maschine hat drei Walzen mit Patch, Totenkopf, 13, Bike, Bier und Pik. Gewinne (inklusive Einsatz): 3 Patches 50×, 3 Totenköpfe 25×, 3× 13 12×, 3 Bikes 10×, 2 Patches 6×, 3 Bier 5×, 3 Pik 3×, 1 Patch 2×. Mit den Walzengewichten in `src/features/casino/slot.ts` zahlt die Maschine im Schnitt exakt 90 % der Einsätze zurück; etwa 30 % der Drehs gewinnen, der Jackpot fällt rechnerisch einmal in 1.158 Drehs. Das Ergebnis würfelt der Server mit dem kryptografischen Zufallsgenerator, der Browser zeigt nur die Animation.

Damit die Kasse nicht ins Minus rutscht, ist ein Dreh nur erlaubt, wenn sie den Höchstgewinn (50× Einsatz) zahlen könnte. Genauso geht es auf der Leiter nur eine Stufe höher, wenn die Kasse die nächste Stufe abdecken kann; sonst bleibt nur „nehmen“. Als belegt zählen dabei die Guthaben aller offenen Sessions, die gehören schon den Spielern. Größere Einsätze sind dann gesperrt. Jeder Spieler sieht seine Bilanz (gewonnen oder an den Club verloren), die Verwaltung sieht Einsätze, Gewinn des Clubs und die tatsächliche Quote (inklusive Risikoleiter). Auf der Seite einer Session steht bei jedem Dreh, ob und wie oft die Leiter gedrückt wurde.

Echte Sessions darf man sich nicht selbst freischalten oder auszahlen; das macht jemand anderes aus dem Vorstand. Ausnahme: Admins dürfen sich selbst Guthaben freischalten und aufladen (im Log steht dann „selbst, als Admin“). Die eigene Auszahlung bucht auch bei Admins jemand anderes. Testsessions (Häkchen beim Freischalten) darf man sich selbst geben; sie buchen nichts in der Kasse, stehen nicht im Log und zählen nicht in der Statistik.

Bis zur Freigabe sieht die Spielhalle nur der Treasurer (und Admins). In dieser Testphase gibt es nur Testsessions, und im Log und in der Kasse taucht nichts auf. Mit „Für alle freigeben“ in der Verwaltung erscheint sie für alle ab Prospect; „Wieder verstecken“ dreht das zurück. Hangarounds und Unity sehen die Spielhalle nicht.

Ganz abschalten lässt sie sich mit `CASINO_ENABLED = false` in `src/features/casino/access.ts` (danach deployen). Dann sieht sie niemand, auch Treasurer und Admins nicht: kein Menüpunkt, kein Hinweis im Dashboard, die Seiten liefern 404 und alle Aktionen sind gesperrt. Sessions, Guthaben und Einstellungen bleiben gespeichert.

## Schließfächer und Waffenlager

Jedes Schließfach hat eine Schließfachnummer und eine PIN (Ziffern und/oder Buchstaben), dazu optional Name (z. B. was drin ist), Besitzer (das Mitglied, auf das das Fach läuft, ausgewählt aus der Mitgliederliste), Standort und Notizen sowie eine Liste der Ränge, die es sehen dürfen. President, Vice President und Admins sehen immer alle Fächer, der Besitzer immer sein eigenes (auch wenn sein Rang nicht freigegeben ist). Die PIN liegt AES-256-GCM-verschlüsselt in der Datenbank und wird erst auf Klick angezeigt; jeder Abruf steht im Log.

Suche und Filter: Oben stehen die Zähler „Bezahlt“, „Läuft bald ab“, „Muss erneuert werden“ (und „Zahlung unbekannt“); ein Klick filtert danach. Dazu gibt es ein Suchfeld (Name, Nummer, Besitzer, Standort, Notiz) und Filter für Miete, Besitzer („Meine Fächer“, ein Mitglied oder „Ohne Besitzer“) und Inhalt. Neue Fächer anlegen darf jeder außer Hangarounds (der eigene Rang muss Zugriff behalten); bearbeiten, löschen und Zugriff ändern bleiben bei President, Vice und Sergeant at Arms.

Miete: Jedes Fach muss alle 14 Tage bezahlt werden, sonst ist es nicht zugänglich. Aus „bezahlt am“ berechnet die App die Frist und zeigt sie als Ampel (bezahlt bis …, fällig in X Tagen, überfällig). Überfällige Fächer stehen oben. Jeder bezahlt sein eigenes Fach, die Clubkasse bleibt außen vor: „Heute bezahlt“ (und „Bezahlt am“ im Formular) gibt es nur für den Besitzer selbst; Admins dürfen es zum Korrigieren. Fächer ohne Besitzer kann niemand als bezahlt eintragen, bis einer eingetragen ist. Auf dem Dashboard sieht jeder nur seine eigenen fälligen Fächer, mit dem Knopf „Heute bezahlt“ direkt daneben. Früher war der Besitzer ein freier Text; beim Update wurde er einem Mitglied zugeordnet, wenn er eindeutig zu Charaktername, Vorname, Road Name oder Benutzername passte, sonst steht er als „Besitzer (alt): …“ in den Notizen. Die Frist steht in `src/features/lockers/rent.ts` (`RENT_PERIOD_DAYS`).

Wichtig: Wird `SECRET_KEY` geändert, lassen sich vorhandene PINs nicht mehr entschlüsseln und müssen neu eingetragen werden.

Das Waffenlager sehen nur President, Vice, Sergeant at Arms und Enforcer (dazu Unity und Admins). Alle anderen sehen nur, was ihnen selbst ausgegeben ist (Dashboard, eigene Mitgliederseite), und den Inhalt der Fächer, auf die sie Zugriff haben. Waffen im Lager liegen in einem Schließfach. Wer ein Fach nicht sehen darf, sieht auch dessen Inhalt nicht. Ausgegebene Waffen sind bei der Person und für alle mit Zugriff aufs Waffenlager sichtbar. Wird nur ein Teil eines Postens ausgegeben (z. B. 5 von 30 Schachteln Munition), teilt die App den Posten auf; bei der Rückgabe wird er wieder mit dem gleichen Posten im Fach zusammengeführt. Seriennummern gibt es im Spiel nicht, die App fragt daher keine ab. Die Historie bleibt dabei vollständig erhalten.

Beim Einlagern wählt man die Art: Waffe, Munition oder Ausrüstung (z. B. Molotovs, Granaten, Nagelbänder, Westen). Die Bezeichnung ist frei; das Feld schlägt die Einträge der Preisliste und alle schon benutzten Namen der gewählten Art vor, bei Munition also die Varianten wie 25/38/45 ACP, 556/762/12,7 NATO, 65/76 Schrot und Slug. Neues trägt man einfach mit Namen ein, beim nächsten Mal steht es als Vorschlag da. Solange man die Art nicht selbst anklickt, wählt die App sie anhand des Namens vor (ACP, NATO, Schrot → Munition; Molotov, Granate, Nagelband, Dietrich, Weste → Ausrüstung; Regeln in `src/features/weapons/kind.ts`). Unter „Bearbeiten“ lässt sich die Art jederzeit ändern. Der Lagerbestand zeigt je Art einen eigenen Abschnitt, Munition sortiert nach ACP, NATO und Schrot; oben stehen Waffen und Munition als eigene Kennzahlen, „Alle Posten“ lässt sich nach Art filtern. Beim Update auf diese Version wurden vorhandene Posten nach denselben Regeln eingeordnet, alles andere gilt als Waffe.

## Fahrzeugbilder

Ohne eigene Foto-URL zeigt die App für bekannte GTA-V/Online-Modelle ein Beispielbild aus dem GTA Wiki (Fandom), gekennzeichnet als „Beispielbild“. Erkannt wird das Modell am Namen, z. B. „Daemon“ oder „Western Daemon“. Beim Eintragen schlägt das Feld „Modell“ die bekannten Modelle vor. Eine eigene Foto-URL hat immer Vorrang. Die Liste mit 23 Bikes und Autos steht in `src/features/vehicles/catalog.ts` und lässt sich dort erweitern. Die Bilder werden direkt vom Wiki geladen; ändert sich dort eine Datei, erscheint wieder das Symbol.

## Logo austauschen

Der Club-Patch (Unholy Reaper MC · San Andreas) liegt unter `public/logo.png` und wird oben in der Seitenleiste, auf dem Login, in der Handy-Kopfzeile und als Browser-Symbol verwendet. Zum Austauschen einfach die Datei ersetzen: PNG mit transparentem Hintergrund, etwa 800 Pixel breit. Das Seitenverhältnis darf vom Quadrat abweichen.

## Texte formatieren

Schwarzes Brett und Clubregeln verstehen eine einfache Formatierung: Zeilen mit `- ` werden zur Aufzählung, Zeilen mit `1. ` zur nummerierten Liste, `**Text**` wird fett, eine Leerzeile beginnt einen neuen Absatz.

## Produktivbetrieb

```bash
npm run build
npm start
```

Die App läuft dann auf Port 3000 (anderer Port: `PORT=8080 npm start`).

Das Session-Cookie wird im Produktivbetrieb nur über HTTPS gesendet. Läuft die App ohne HTTPS (z. B. `http://IP:3000`), in der `.env` `SESSION_COOKIE_SECURE="false"` setzen, sonst klappt der Login nicht. Besser ist ein Reverse Proxy mit HTTPS (z. B. Caddy oder nginx).

Datensicherung: Die komplette Datenbank ist die Datei `prisma/dev.db`. Regelmäßig kopieren, dazu die `.env` (wegen `SECRET_KEY`).

Nach einem Update mit neuen Migrationen: `npm install` und `npm run db:deploy`.

## Deployment auf Vercel (Postgres)

Auf Vercel gibt es kein dauerhaftes Dateisystem, deshalb läuft die App dort mit Postgres. Lokal bleibt SQLite. Welche Datenbank genutzt wird, entscheidet allein die URL in `DATABASE_URL`: `file:…` ist SQLite, `postgres://…` oder `postgresql://…` ist Postgres.

Für Postgres gibt es eine erzeugte Schema-Variante mit eigenen Migrationen in `prisma/postgres/`. Die Quelle bleibt `prisma/schema.prisma`.

Umgebungsvariablen im Vercel-Projekt:

| Variable | Inhalt |
|---|---|
| `DATABASE_URL` | Postgres-Verbindung für die App. Bei Supabase der **Transaction Pooler** (Port 6543) mit `?pgbouncer=true&schema=unholy_reaper` |
| `DIRECT_DATABASE_URL` (oder `DIRECT_URL`) | Verbindung für Migrationen. Bei Supabase der **Session Pooler** (Port 5432) mit `?schema=unholy_reaper` |
| `SECRET_KEY` | Langer Zufallswert für die Schließfach-Verschlüsselung |
| `SETUP_CODE` | Code für die Ersteinrichtung unter `/setup` |

Mit `?schema=unholy_reaper` legt die App alle Tabellen in ein eigenes Schema. So kann sie ein bestehendes Supabase-Projekt mitbenutzen (der kostenlose Tarif erlaubt nur zwei Projekte), ohne mit dessen Tabellen zu kollidieren. Die Verbindungsdaten stehen in Supabase unter „Connect → ORMs → Prisma“ (`DATABASE_URL` und `DIRECT_URL`, beide Namen werden erkannt).

Neon (über Vercel → Storage) funktioniert ebenso: Die Integration setzt `DATABASE_URL` und `DATABASE_URL_UNPOOLED`, beide werden automatisch erkannt.

Die Funktionen laufen in Dublin (`dub1` in `vercel.json`), nah an der Supabase-Datenbank in `eu-west-1`. Liegt die Datenbank woanders, die Region dort anpassen. Der Build-Befehl `npm run vercel-build` steht ebenfalls in `vercel.json` und wird beim Import automatisch übernommen. Er prüft zuerst, ob `DATABASE_URL`, `SECRET_KEY` und `SETUP_CODE` gesetzt sind, dann das Postgres-Schema, erzeugt den Client, wendet die Migrationen an und baut die App.

Supabase pausiert kostenlose Projekte nach etwa einer Woche ohne Datenbankzugriffe. Damit das nicht passiert, ruft Vercel einmal am Tag (gegen 3:17 Uhr UTC, siehe `crons` in `vercel.json`) die Route `/api/cron/keepalive` auf, die eine kleine Abfrage macht. Das läuft automatisch und kostet im kostenlosen Tarif nichts. Optional kann man in Vercel die Variable `CRON_SECRET` (beliebige lange Zeichenkette) setzen; dann nimmt die Route nur noch Aufrufe von Vercel an. Ob der Ping läuft, steht in Vercel unter Settings → Cron Jobs.

Erster Login: Beim ersten Aufruf leitet die App auf `/setup` um. Dort mit dem `SETUP_CODE` den ersten Account anlegen (mit Admin-Rechten und frei wählbarem Club-Rang); dabei werden auch die Clubregeln angelegt. Danach ist `/setup` gesperrt.

Bei einer Schemaänderung: `prisma/schema.prisma` anpassen, lokal `npm run db:migrate` (SQLite), dann `npm run db:pg-schema` und eine Postgres-Migration erzeugen, zum Beispiel gegen eine lokale Postgres-Instanz aus `npx prisma dev`:

```bash
DATABASE_URL="postgres://…" npx prisma migrate dev --name beschreibung
```

Der Vercel-Build bricht ab, wenn `prisma/postgres/schema.prisma` nicht zum SQLite-Schema passt.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` / `npm start` | Produktiv-Build bauen und starten |
| `npm run lint` / `npm run typecheck` | ESLint und TypeScript prüfen |
| `npm run db:deploy` | Migrationen anwenden (legt die Datenbank an) |
| `npm run db:migrate` | Neue Migration nach Schemaänderung erzeugen |
| `npm run db:seed` | Beispieldaten laden (`-- --force` überschreibt alles) |
| `npm run db:reset` | Datenbank leeren und Beispieldaten neu laden |
| `npm run db:studio` | Prisma Studio (Datenbank im Browser ansehen) |
| `npm run admin:create` | Ersten Admin anlegen oder Konto zurücksetzen |
| `npm run db:pg-schema` | Postgres-Schema aus dem SQLite-Schema erzeugen |
| `npm run vercel-build` | Build für Vercel (Postgres-Migrationen + Build) |

## Ordnerstruktur

```
prisma/
  schema.prisma        Datenmodell (Quelle, SQLite)
  migrations/          SQLite-Migrationen
  postgres/            Erzeugtes Postgres-Schema und Postgres-Migrationen
  seed.ts              Beispieldaten
scripts/
  create-admin.ts      Ersten Admin anlegen
  generate-pg-schema.mjs  Postgres-Schema erzeugen
public/logo.png        Club-Logo (austauschbar)
src/
  app/                 Seiten (App Router), nur Routing und Seitenaufbau
    login/
    (app)/             Alle Seiten hinter dem Login, mit Seitenleiste
  components/
    layout/            Seitenleiste, Logo
    ui/                Buttons, Karten, Formulare, Tabellen, Badges …
  features/            Fachlogik je Bereich
    auth/              Login, Sitzungen, Passwörter, Rechte
    activity/          Aktivitätslog
    board/             Schwarzes Brett
    church/            Church-Protokoll, Anwesenheit, Beschlüsse
    warnings/          Verwarnungen und Strikes
    dues/              Clubbeiträge (wöchentlich)
    lockers/           Schließfächer und Sichtbarkeitsregeln
    prices/            Preisliste und Bestellrechner
    recipes/           Rezepte
    casino/            Spielhalle: Slot-Maschine, Sessions, Kassendeckung
    intel/             Akte: Gruppen, Turfs, Karte (Leaflet, Kacheln)
    members/           Mitglieder
    rules/             Clubregeln
    treasury/          Kasse, Diagramm, Freigaben
    vehicles/          Fahrzeuge
    weapons/           Waffenlager (Aufteilen/Zusammenführen)
  lib/                 Datenbank-Client, Validierung, Datum, Formatierung, Verschlüsselung
  proxy.ts             Leitet ohne Session-Cookie auf /login um
```

Jeder Bereich unter `src/features` hat `actions.ts` (Server Actions mit Rechteprüfung, zod-Validierung und Log-Eintrag), bei Bedarf `schemas.ts`, `queries.ts` und `components/`.

## Technische Hinweise

- Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, Prisma 7 (Adapter `better-sqlite3` lokal, `pg` für Postgres), zod 4.
- `cacheComponents` ist bewusst abgeschaltet: Jede Seite hängt vom eingeloggten Mitglied ab und wird pro Anfrage gerendert.
- Alle Eingaben werden serverseitig mit zod geprüft; Fehlermeldungen erscheinen direkt am Feld, die Eingaben bleiben erhalten.
- Datumsangaben werden in der Zeitzone aus `APP_TIMEZONE` (Standard `Europe/Berlin`) angezeigt und eingegeben.
- Schriften (Rye, Oswald, Inter) sind über npm eingebunden und werden selbst ausgeliefert, es gibt keine Anfragen an Google Fonts.
