# Übergabe

- Einstieg über index.html. Änderungen in ui.html, app.js, synth.js und files.js vornehmen, dann mit pack.py neu bündeln. engine.cpp stellt die C-Schnittstelle für den WASM-Reaktor bereit. Die Live-Engine erhält das kompilierte Modul über processorOptions. Der Renderer verwendet dieselbe Instrument-Klasse.
- node test.cjs prüft Eindeutigkeit, DSP-Ausgabe bei 44,1 und 48 kHz, 16 Steps mit 40 % Swing, 96 externe Pulse, MIDI-Rundläufe aller Factory-Patterns und PCM-Länge.
- gui.cjs lief in Chromium über localhost. Getestet wurden 320, 375, 768 und 1280 CSS-Pixel, laufendes Worklet, getrenntes Undo, nichtleere Aufnahmen, Loop-Länge, MIDI und JSON, Tastatureingabe und simulierte CC-Zuordnung.
- Offen bleiben Hörtest, echte MIDI-Geräte, physische Touchgeräte und file:// unter einem Browser, der lokale Dateien zulässt. Der verwaltete Testbrowser sperrt diese Navigation.
- GitHub meldete für dzwerg/FYUB-ACID-303-WEB und die Pages-API HTTP 404. createRepository wurde der Integration verweigert. Kein erfolgreicher Push. Sobald das leere öffentliche Repository und die Rechte vorliegen, sh publish.sh ausführen und anschließend gui.cjs mit der ausgegebenen URL prüfen.
