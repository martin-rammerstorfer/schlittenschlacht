# Schlittenschlacht

Weihnachtsspiel für viele Spieler im Browser. Alle fliegen als Weihnachtsmann mit dem Schlitten über ein Dorf und werfen Geschenke in leuchtende Kamine. Wer andere abwirft oder rammt, klaut ihnen Punkte.

## Spielen

1. Seite am Beamer öffnen und "Neues Spiel am Beamer starten" drücken.
2. QR-Code mit dem Handy scannen, oder am Laptop die Seite öffnen und den Code eintippen.
3. Namen und Weihnachtsmann aussuchen, losfliegen.

Handy: links wischen zum Lenken, roter Knopf wirft. Laptop: Pfeiltasten, Leertaste, Shift für Turbo.

## Technik

- `sim.js`: Spielregeln, Dorfkarte und Bots. Läuft nur beim Gastgeber (Beamer-Tab).
- `world.js`: 3D-Welt mit Three.js. `main.js`: Oberfläche und Steuerung. `audio.js`: Töne.
- `net.js`: verbindet Handys und Gastgeber über öffentliche MQTT-Vermittler. Kein eigener Server nötig.

Der Beamer-Tab muss offen bleiben, solange gespielt wird.

Fremde Teile: Three.js (MIT), qrcode-generator (MIT), Schriften Lilita One und Figtree (OFL).
