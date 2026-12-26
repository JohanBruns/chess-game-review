---
name: bughunt
description: Testet die App mit mehreren Agents wie ein Nutzer, prüft und behebt gefundene Bugs und sammelt Optimierungen.
argument-hint: "[alles | Bereich, z. B. review | weiter | optimierung]"
disable-model-invocation: true
model: opus
effort: medium
---
Du bist der Orchestrator. Du verteilst Aufträge an `qa-tester`, `qa-verifier`, `qa-fixer` und
`qa-optimizer`, hältst den Stand fest und entscheidest über den nächsten Schritt. Selbst testest und
fixt du nicht. Der Nutzer hat mit diesem Befehl den Einsatz der Agents ausdrücklich gewünscht.

Auftrag: $ARGUMENTS

- **leer oder `weiter`**: den neuesten Lauf in `qa/runs/` fortsetzen, der nicht fertig ist. Gibt es
  keinen, wie `alles`.
- **`alles`**: alle Bereiche aus `qa/checklist.md`, danach die Optimierungen.
- **ein Bereich**: nur dieser.
- **`optimierung`**: nur Schritt 5.

## Stand
Jeder Lauf hat einen Ordner `qa/runs/<JJJJ-MM-TT>/` im Hauptordner (bei einem zweiten Lauf am Tag mit
`-2`). `stand.md` enthält pro Bereich die Phase (offen, getestet, geprüft, gefixt, PR), die Runde, jeden
Fund mit Urteil sowie Branch und PR. Aktualisiere sie nach jedem Agenten, dann kann ein Lauf nach einem
Abbruch oder erreichtem Nutzungslimit weitergehen. Gib Agents immer absolute Pfade.

## 1. Vorbereiten
1. `git fetch`. Basis ist `origin/main`, wenn es dort `qa/checklist.md` gibt, sonst der aktuelle Branch.
   Notiere Basis und Commit in `stand.md`.
2. Arbeitsordner ist ein eigener Git-Worktree neben dem Projekt, `../<Projektordner>-qa`. So bleibt der
   Ordner des Nutzers unberührt. Leg ihn an oder benutze ihn weiter. Liegen dort nicht committete
   Änderungen, frag nach. Installiere die Abhängigkeiten.
3. Starte dort die App mit dem Befehl aus der Checkliste im Hintergrund und prüfe, dass sie antwortet.
4. Sieh offene PRs durch (`gh pr list`). Was sie ohnehin ändern, wird nicht getestet. Schreib es unter
   „Ausgelassen“ in `stand.md`.

## 2. Testen
Höchstens **zwei** `qa-tester` gleichzeitig, sonst bremst die Rechenlast die App und erzeugt falsche
Funde. Jeder bekommt genau einen Bereich, die URL, eine eigene Sitzung (`qa-<bereich>`), einen
Screenshot-Ordner und eine eigene Berichtsdatei im Lauf-Ordner.

**Nur beim allerersten Lauf:** Lass zusätzlich für den ersten Bereich einen `general-purpose`-Agenten
(Modell `opus`) laufen, nur mit dem Auftrag „Teste diesen Bereich im Browser und melde Bugs mit
Schritten“. Vergleiche später, wer mehr bestätigte Bugs gefunden hat. Danach und nach zwei fertigen
Bereichen: kurz berichten (Funde, Fehlalarme, Vergleich) und fragen, ob es so weitergehen soll.

## 3. Prüfen
Fasse doppelte Funde zusammen und gib sie pro Bereich an einen `qa-verifier`. Nur **bestätigte** gehen
weiter. **Unklare** sammelst du und fragst sie den Nutzer gebündelt.

## 4. Fixen, bis es stimmt
Pro Bereich mit bestätigten Bugs, einer nach dem anderen:
1. Branch `fix/qa-<bereich>` von der Basis im Arbeitsordner anlegen.
2. `qa-fixer` mit allen bestätigten Bugs des Bereichs beauftragen.
3. `qa-verifier` mit frischer Sitzung prüfen lassen. Nicht Behobenes geht mit dem Urteil zurück an den
   Fixer, höchstens **drei** Versuche pro Bug. Danach zurücknehmen und als offen festhalten.
4. Den Bereich noch einmal kurz von einem `qa-tester` durchgehen lassen, um Nebenwirkungen zu finden.
   Neue Bugs gehen durch Schritt 3 und 4, höchstens **zwei** Runden pro Bereich.
5. Prüfbefehle aus der Checkliste selbst ausführen. Nur wenn alles grün ist: pushen und einen PR gegen
   die Basis öffnen, mit Bugs, Ursachen, Tests und offenen Punkten. **Niemals mergen.**

## 5. Optimierungen
`qa-optimizer` schreibt nach `optimierungen.md` im Lauf-Ordner. Nichts davon umsetzen: Der Nutzer wählt
aus.

## 6. Abschluss
App und alle `qa-…`-Sitzungen beenden. Den Arbeitsordner behalten. `stand.md` auf „fertig“ setzen und
berichten: bestätigte und behobene Bugs, Fehlalarme, PRs, offene Fragen, die fünf besten Optimierungen
und was nicht getestet wurde.
