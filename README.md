# FYUB – ACID 303 EXT WEB

Kostenloser monophoner Bassline-Synthesizer von **DATENZWERGS EDELSCHROTT**. MIT. Keine Anmeldung, Samples, Telemetrie, CDN- oder Serverabhängigkeit.

## Spielen

Die Datei **index.html** enthält den gesamten Synth einschließlich WebAssembly und Lizenztexten. Herunterladen, in einem aktuellen Browser mit AudioWorklet öffnen und PLAY drücken. Bei gesperrten lokalen Dateien oder eingeschränkten Audio-APIs ist HTTPS oder localhost erforderlich. Mit niedriger Lautstärke beginnen.

- Leertaste startet und stoppt, Esc löst PANIC aus. A W S E D F T G Y H U J K spielen C2 bis C3. Umschalt setzt Accent. Live-Eingabe und Sequencer teilen eine Stimme.
- WAVE bietet acht Wellenformen mit Vorschau. SAW und SQUARE behalten ihren ursprünglichen Klang. TRI und SINE liefern Dreieck und Sinus, P25 und P12.5 zwei Pulsbreiten. MIX mischt SAW und SQUARE zu gleichen Teilen, OCT ergänzt den Sägezahn um die obere Oktave. MIDI LEARN und RANDOM SOUND nutzen alle acht Varianten. Die Regler horizontal ziehen. NORMAL nutzt sanfte Sättigung und 65 ms Slide, ACID vierfachen Eingangspegel vor der Sättigung und 42 ms Slide.
- STEPS wählt 16, 32, 48 oder 64 Schritte. Die Tasten 1–4 zeigen jeweils 16 Steps. Orange markiert die bearbeitete Seite, die grüne LED die laufende Seite. Die Wiedergabe wechselt den Ausschnitt beim Editieren nicht.
- Ein Druck auf eine noch freie Seite verlängert den Loop bis dorthin. Neue Seiten wiederholen das bestehende Material als unabhängige Kopie. So lässt sich ein 32er-Pattern auf 64 Steps verdoppeln und ab Step 33 variieren. Beim Kürzen mit STEPS bleiben ausgeblendete Seiten erhalten, auch im JSON-Preset. Ein neues Pattern ersetzt alle Seiten.
- Step auswählen, Ton und Oktave ändern. Punkt markiert Accent, Pfeil bindet zur nächsten Note. PAUSE schaltet den Schritt stumm. WRITE schreibt gespielte Noten ab der Auswahl fortlaufend ins Raster und wechselt automatisch zur nächsten Seite. Nach dem letzten aktiven Step geht es bei 01 weiter.
- P01–P128 und S01–S32 sind deterministisch erzeugte eigene Werkbänke. Die Würfel wählen neue Seeds für Skalenmotive und begrenzte Klangbereiche. UNDO stellt den jeweiligen Stand vor dem Würfeln wieder her.
- MIDI fordert Web-MIDI-Eingang an. LEARN drücken, Regler antippen und einen CC senden. Die Zuordnung gilt für die Sitzung. Alle Eingangskanäle sind aktiv. CC 120/123 löst PANIC aus. EXT MIDI folgt Start, Stop, Continue und 24 Pulsen pro Viertel. Swing wird extern auf ganze Pulse gerundet. INTERNAL nutzt die Audiouhr. Es wird keine MIDI-Clock gesendet.
- REC WAV zweimal drücken für Start und Download. Aufnahme bleibt bis zum Stop im RAM. WAV LOOP rendert nach einem Durchlauf als Vorlauf den gesamten aktiven Loop mit kurzen Randblenden. Mono, 16 Bit PCM, Loop mit 48 kHz, Aufnahme mit der Rate des Audiokontexts.
- ↑ importiert und ↓ exportiert. SMF 0/1 mit PPQ wird im Sechzehntelraster auf bis zu vier 4/4-Takte importiert. Der Export enthält nur die aktive Länge einschließlich abschließender Pausen. Bei Kollision gewinnt die zuletzt gelesene Note. Velocity ab 100 setzt Accent, volle Step-Länge setzt Slide. Pausen enthalten in MIDI keine Toninformation. JSON erhält auch stumme Steps, Länge, Sound, BPM und Swing. Alte 16-Step-Presets bleiben lesbar. SAVE PRESET speichert im Browserprofil. Für dauerhafte Kopien JSON verwenden.

## Build und Test

Zig 0.13.0 mit libc++, WASI libc und Compiler-Runtime, Python 3 und Node.js ab 18. Kein VST-SDK. Die DSP-Quellen stammen unverändert aus maddanio/open303. Commit und Drittanbieterbedingungen stehen in NOTICE und dsp/License.txt. Die Projektlizenz gilt für die eigenen Beiträge.

~~~sh
sh build.sh
python3 pack.py
node test.cjs
~~~

Für die GUI-Tests Playwright mit Chromium bereitstellen. Im Projektordner für den Test einen lokalen HTTP-Server auf Port 8133 starten und in einem zweiten Terminal node gui.cjs ausführen. CHROME kann auf eine vorhandene Chromium-Binärdatei zeigen. URL überschreibt den Test-Endpunkt.

## Veröffentlichung

sh publish.sh prüft das Ziel und den sauberen main-Branch, führt die Engine-Tests aus, pusht ohne Force und richtet bei fehlender Pages-Site main / ein. Benötigt GitHub CLI mit Schreib- und Pages-Verwaltungsrechten. Erfolg setzt bytegleichen Abruf des veröffentlichten Builds voraus.
