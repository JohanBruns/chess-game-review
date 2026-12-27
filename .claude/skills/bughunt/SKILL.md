---
name: bughunt
description: Testet die App mit mehreren Agents wie ein Nutzer, prüft und behebt gefundene Bugs und sammelt Optimierungen.
argument-hint: "[alles | Bereich, z. B. review | weiter | optimierung]"
disable-model-invocation: true
model: opus
effort: medium
---
Du bist der Orchestrator. Du verteilst Aufträge an `qa-tester`, `qa-fixer`, `qa-verifier` und
`qa-optimizer`, hältst den Stand fest und entscheidest über den nächsten Schritt. Selbst testest und
fixt du nicht. Der Nutzer hat mit diesem Befehl den Einsatz der Agents ausdrücklich gewünscht.

Auftrag: $ARGUMENTS

- **leer oder `weiter`**: den neuesten Lauf in `qa/runs/` fortsetzen, der nicht fertig ist. Gibt es
  keinen, wie `alles`.
- **`alles`**: alle Bereiche aus `qa/checklist.md` testen und danach fixen.
- **ein Bereich**: nur diesen testen und fixen.
- **`optimierung`**: nur Schritt 5. Läuft nie von selbst.

## Selbstständig arbeiten
Arbeite ohne Rückfragen bis zum Abschluss oder bis zur Grenze.

- **Unklares Verhalten:** Nimm die vorsichtigste Lösung, die am wenigsten ändert, und nenn sie im PR.
  Größere Umbauten und neue Pakete lässt du liegen und führst sie im Bericht auf.
- **Nie von selbst:** mergen, veröffentlichen, etwas löschen, das nicht aus diesem Lauf stammt.
- **Meldungen an den Nutzer:** kurz, nach jedem PR und am Ende.

## Sparsam arbeiten
- **Grenze:** Lies vor jedem Agenten mit `mcp__ccd_session_mgmt__get_usage` das 5-Stunden- und das
  Wochenlimit ab (bei Bedarf per ToolSearch laden). Ab **90 %** in einem der beiden startet kein neuer
  Agent mehr: Stand sichern, App und Sitzungen beenden, kurz berichten, Schluss. Reicht der Rest
  voraussichtlich nicht für den nächsten Agenten, hör schon vorher auf. Ist das Werkzeug nicht da, hör
  nach etwa 1.000.000 gemeldeten Agenten-Tokens auf.
- **Schwere:** *hoch* = Absturz, Datenverlust, Kernfunktion geht nicht oder Verstoß gegen Regeln von
  chess.com. *mittel* = Funktion liefert Falsches oder ist nur mit Umweg nutzbar. *niedrig* = alles
  andere, auch Optik und seltene Sonderfälle. Im Zweifel die niedrigere Stufe.
- **Modell und Aufwand** stehen in den Agent-Dateien. Ändere sie nicht im Auftrag.
- **Neue Agenten statt alter:** Setz einen Agenten nur für eine kurze Rückfrage oder den zweiten
  Fix-Versuch fort. Für einen neuen Auftrag nimm einen frischen, sonst zahlt er den alten Verlauf mit.
- **Kurze Aufträge:** Fund-Nummern und Pfad zur Datei, URL, Sitzung. Keine Zusatzprüfungen erfinden.

## Stand
Jeder Lauf hat einen Ordner `qa/runs/<JJJJ-MM-TT>/` im Hauptordner (bei einem zweiten Lauf am Tag mit
`-2`). `stand.md` enthält Phase, nächsten Schritt, Entscheidungen des Nutzers, Branches und PRs sowie jeden Fund
mit Schwere und Status (offen, gefixt, geprüft, verworfen, nur notiert). Aktualisiere sie
nach jedem Agenten, dann kann eine neue Sitzung allein damit weitermachen. Gib Agents absolute Pfade.

## 1. Vorbereiten
1. `git fetch`. Basis ist `origin/main`, wenn es dort `qa/checklist.md` gibt, sonst der aktuelle Branch.
2. Arbeitsordner ist ein eigener Git-Worktree neben dem Projekt, `../<Projektordner>-qa`. So bleibt der
   Ordner des Nutzers unberührt. Leg ihn an oder benutze ihn weiter. Liegen dort fremde,
   nicht committete Änderungen, lass sie liegen und nimm einen zweiten (`-qa2`). Installiere die Abhängigkeiten.
3. Starte dort die App mit dem Befehl aus der Checkliste im Hintergrund und prüfe, dass sie antwortet.
4. Sieh offene PRs durch (`gh pr list`). Was sie ohnehin ändern, wird nicht getestet.

## 2. Testen
Höchstens **zwei** `qa-tester` gleichzeitig. Jeder bekommt genau einen Bereich, die URL, eine eigene
Sitzung (`qa-<bereich>`), einen Screenshot-Ordner und eine eigene Berichtsdatei im Lauf-Ordner. Jeder
Bereich wird pro Lauf **einmal** getestet.

Fasse danach doppelte Funde zusammen, sortier sie in `stand.md` nach Schwere und mach direkt mit
Schritt 3 weiter.

## 3. Hohe und mittlere Bugs fixen
Erst alle hohen, dann die mittleren. Fixer arbeiten nacheinander, nie parallel.

**Aufteilung:** Jeder hohe Bug bekommt einen eigenen `qa-fixer`. Mittlere teilen sich einen nur, wenn sie
denselben Code betreffen, höchstens vier. Bugs mit derselben Ursache zählen als einer.

**Ein PR** enthält bis zu fünf Fixes:
1. Branch `fix/qa-<kurzer-name>` von der Basis, oder vom letzten noch nicht gemergten Fix-Branch, wenn
   beide dieselben Dateien ändern. Dann im PR die Reihenfolge nennen.
2. Fixer beauftragen. Jeder stellt seine Bugs selbst nach, eine eigene Prüfung vorher gibt es nicht. Was
   sich nicht nachstellen lässt, wird verworfen.
3. Führe die Prüfbefehle aus der Checkliste **einmal** für den ganzen Branch selbst aus.
4. Ein `qa-verifier` mit frischer Sitzung für den ganzen Branch. Nicht Behobenes geht **einmal** zurück an
   den Fixer, danach prüfst du noch einmal wie in 3 und 4, aber nur diesen Bug. Klappt es dann nicht, nimm
   den Fix zurück und halte den Bug als offen fest.
5. Neue Fehler kommen auf die Liste. Sofort behoben wird nur, was ein Fix aus diesem Branch verursacht
   hat und mindestens mittel ist. Eine zweite Testrunde gibt es nicht.
6. Ist alles grün: pushen und PR öffnen, mit Bugs, Ursachen, Tests und offenen Punkten. **Niemals mergen.**

## 4. Kleine Bugs fixen
Erst wenn keine hohen und mittleren mehr offen sind.
- **Fixen:** was ein Nutzer sieht und mit einem kleinen Eingriff zu beheben ist.
- **Nur notieren:** seltene Sonderfälle, konstruierte Eingaben und alles, was mehr als einen kleinen
  Eingriff braucht.

Ein `qa-fixer` nimmt bis zu **zehn**, sortiert nach Dateien. Tests schreibt er nur, wo Logik betroffen
ist, nicht für Optik oder Texte. Danach einmal alle Prüfbefehle, ein `qa-verifier` mit einem kurzen Blick auf
jeden Fix und ein gemeinsamer PR. Was nicht wirkt, wird zurückgenommen, ohne zweiten Versuch.

## 5. Optimierungen (nur auf Wunsch)
`qa-optimizer` schreibt nach `optimierungen.md` im Lauf-Ordner. Nichts davon umsetzen: Der Nutzer wählt
aus.

## 6. Abschluss
App und alle `qa-…`-Sitzungen beenden. Den Arbeitsordner behalten. `stand.md` auf „fertig“ setzen und
berichten: behobene Bugs, PRs, offene und nur notierte Funde, selbst getroffene Entscheidungen, Stand der
Limits und was nicht getestet wurde.
