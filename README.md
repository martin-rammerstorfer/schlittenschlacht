# Schlittenschlacht

Weihnachtsspiel für viele Spieler im Browser. Alle fliegen als Weihnachtsmann mit dem Schlitten über ein Dorf und werfen Geschenke in leuchtende Kamine. Wer andere abwirft oder rammt, klaut ihnen Punkte.

## Spielen

1. Seite am Beamer öffnen und "Neues Spiel am Beamer starten" drücken.
2. QR-Code mit dem Handy scannen, oder am Laptop die Seite öffnen und den Code eintippen.
3. Namen und Weihnachtsmann aussuchen, losfliegen.

Handy: links wischen zum Lenken, roter Knopf wirft. Laptop: Pfeiltasten, Leertaste, Shift für Turbo.

## Technik

Jede Version liegt in `r/<Zeitstempel>/`, der QR-Code führt zur Version des Beamers. So stört ein Update keine laufende Runde.

- `sim.js`: Spielregeln, Dorfkarte und Bots. Läuft nur beim Gastgeber (Beamer-Tab).
- `world.js`: 3D-Welt mit Three.js. `main.js`: Oberfläche und Steuerung. `audio.js`: Töne und Musik.
- `net.js`: verbindet Handys und Gastgeber über Firebase, sonst direkt per WebRTC oder über öffentliche MQTT-Vermittler.

Der Beamer-Tab muss offen bleiben, solange gespielt wird.

## Quellen

- Effekte in `snd/`: [SFX Kit von Wyzowl](https://github.com/wyzowl/sfx-kit), CC0
- `hoho.mp3`: BigSoundBank #2077 (Joseph Sardin), CC0
- Melodien: Jingle Bells (J. L. Pierpont, 1857) und Deck the Halls (traditionell), beide gemeinfrei
- [three.js](https://threejs.org) (MIT), [PeerJS](https://peerjs.com) (MIT), [Firebase](https://github.com/firebase/firebase-js-sdk) (Apache-2.0), qrcode-generator (MIT), Schriften Lilita One und Figtree (OFL)
