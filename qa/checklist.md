# QA-Checkliste

Grundlage für `/bughunt`: So soll sich die App verhalten. Was hier nicht steht, beurteilen die Agents
danach, was ein Nutzer vernünftigerweise erwartet.

## Allgemeines

- **Starten:** `npm ci`, dann `npm run dev -- --port 5299 --strictPort` → <http://localhost:5299>
  (nennt der Auftrag eine andere URL, gilt diese)
- **Prüfbefehle:** `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`
- **Geräte:** Desktop 1440×900, Handy `set device "iPhone 15"`, Tablet `set device "iPad Pro"`
- **Partien:** `qa/games/`. Am schnellsten per Link: `/?pgn=<URL-kodiertes PGN>`
- **Neuladen:** Die Adresse merkt sich den Zug (`&move=N`). Dann öffnet sich direkt das Review statt der
  Zusammenfassung.
- **chess.com:** Für Partielisten den öffentlichen Namen `hikaru` benutzen. Sparsam abfragen, höchstens
  zwei Anfragen gleichzeitig.
- **Oberfläche:** Die App ist auf Englisch und orientiert sich an chess.com.
- **Überall:** keine Fehler in der Konsole, nichts abgeschnitten, kein seitliches Scrollen.

**Kein Bug:**
- Lokal gibt es kein `/api`. 404 auf `/api/…`, Laden per `?game=` ohne Nutzernamen und der Push-Test
  gehen nur in der gehosteten App.
- Zahlen weichen leicht von chess.com ab. Accuracy und Game Rating sind Annäherungen.
- Eine neue Partie taucht bei chess.com erst nach einigen Minuten auf.
- Zeilen mit `[SF]` in der Konsole sind normale Ausgaben der Engine.
- Fehlende Accuracy oder Phasen (–) bei sehr kurzen Partien.

## 1. laden: Partie laden

- PGN einfügen und „Load“ lädt die Partie. Die Analyse startet von selbst.
- Leeres Feld: „Load“ ist gesperrt. Unsinn als Eingabe: verständliche Meldung, die alte Partie bleibt.
- „Recent Games“ zeigt die letzten Partien mit Gegner, Ergebnis und Datum. Eine Auswahl lädt sie.
- „Analyze last game“ lädt die neueste Partie und nennt Gegner und Zeit.
- Unbekannter Nutzername und fehlendes Internet: Meldung statt endlosem Laden.
- Der Nutzername bleibt nach dem Neuladen. Spielt er mit, steht seine Farbe unten.
- `?pgn=…&move=N` öffnet nach der Analyse das Review bei Zug N.
- Eine schon analysierte Partie öffnet sich sofort wieder.
- Neue Partie laden, während die alte noch analysiert wird: Am Ende passen alle Daten zur neuen.

## 2. review: Geführtes Review

- „Start Review“ führt Zug für Zug durch die Partie. Brett, Eval-Bar, Graph, Zugliste und Coach zeigen
  immer denselben Zug.
- Pfeiltasten, Pos1/Ende, Knöpfe, Klick in Zugliste und Graph springen richtig. Enter ist „Next“.
- Am Anfang und Ende sind die passenden Knöpfe gesperrt.
- „Best“ zeigt den besten Zug, „Explain“ geht die Linie der Engine durch. Danach geht es an derselben
  Stelle weiter.
- Pfeile und Symbole liegen auf den richtigen Feldern, auch bei gedrehtem Brett (F).
- Autoplay zieht weiter, lässt sich anhalten und stoppt am Ende.
- Matt, Rochade, en passant und Umwandlung werden richtig dargestellt.
- Der Name der Eröffnung passt zur Partie.

## 3. summary: Zusammenfassung

- Nach der Analyse stehen dort Namen, Sieger (grüner Rahmen), Accuracy, Zugklassen, Game Rating und
  Phasen für beide Seiten.
- Die Summen der Zugklassen ergeben die Zahl der Züge jeder Seite.
- Der Pfeil klappt die restlichen Zugklassen auf und zu.
- Klick in den Graph springt zum Zug. „+“ führt zurück zum Laden.
- Remis: kein Sieger. Partie ohne Namen oder Elo: sinnvolle Platzhalter.

## 4. coach: Coach-Texte

- Zu jedem Zug steht ein passender Text. Er widerspricht weder der Zugklasse noch der Eval-Bar.
- Genannte Figuren und Felder stimmen mit dem Brett überein.
- Antippen eines hervorgehobenen Begriffs zeigt die passenden Felder, ein Zugwechsel entfernt sie.
- Mit „Coach“ aus in den Einstellungen verschwindet er, ohne Lücken zu hinterlassen.

## 5. training: Retry, Puzzles, Practice

- **Retry:** richtiger Zug wird bestätigt, falscher zeigt den besten Zug, „Try Again“ setzt zurück.
- **Puzzles:** nur eigene Fehler. Die Zahl am Knopf passt. „Show solution“, „Next puzzle“ und die
  Auswertung am Ende stimmen.
- **Practice:** Die Engine antwortet nach jedem Zug. Partieende wird erkannt und benannt.
- Züge gehen per Ziehen und per Antippen. Illegale Züge springen zurück.
- Während Training sind Navigation und Teilen gesperrt. Verlassen führt an dieselbe Stelle zurück.

## 6. einstellungen: Einstellungen und Designs

- Jeder Schalter wirkt sofort und bleibt nach dem Neuladen.
- „Review as“ dreht das Brett und filtert die Markierungen. „Analysis“ ändert die Tiefe.
- Alle Bretter und Figuren lassen sich laden und wählen. Die Auswahl bleibt nach dem Neuladen.
- Fenster schließen sich mit ✕, Esc und Klick daneben.
- „Copy analysis link“ kopiert einen Link, der dieselbe Partie öffnet. „Export board image“ liefert ein
  Bild der gezeigten Stellung.
- Kaputte Werte im localStorage bringen die App nicht zum Absturz.

## 7. mobil: Handy und Tablet

- Alle Hauptwege aus 1 bis 5 gehen auch auf dem Handy.
- Fußleiste, Menü und Knöpfe sind erreichbar und verdecken nichts Wichtiges.
- Wischen auf dem Brett blättert. Senkrechtes Wischen scrollt normal.
- Hoch- und Querformat und ein Wechsel mittendrin funktionieren.
- Tablet: Brett und Analyse stehen nebeneinander, wo genug Platz ist.

## 8. extras: Erweiterung, Bookmarklet, Teilen

Nur am Code und mit der gehosteten Adresse als Text prüfen, nicht auf chess.com ausprobieren.

- `extension/`: Manifest, Popup und Buttons passen zu `extension/README.md`. Kein Button während einer
  laufenden Partie.
- Bookmarklet öffnet die Partie über ihre ID.
- „Analyze game“ einrichten (`SharePushSetup`): verständliche Hinweise, wenn der Browser kein Push kann.
- **Nur von Hand auf dem iPhone testbar:** Installieren vom Home-Bildschirm, Push, Teilen aus der
  chess.com-App.
