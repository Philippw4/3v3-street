# Spielentwurf

## Freies Training in v0.1.2

Ein Spieler trainiert allein auf einem 15 m breiten, 11 m langen Halbfeld. Der Ring liegt auf 3,05 m. Der Spieler startet gegenüber dem Korb außerhalb des Bogens. Die niedrige Seitenkamera A hält Spieler und Ring im Blick. Beim Wurf schwenkt sie vor dem Scheitelpunkt sanft nach oben. Der Ball bleibt im Stand und beim Laufen kontrolliert. Füße und Ball folgen dem tatsächlich zurückgelegten Weg und der Dribbelphase. Außerhalb der Linie gibt es drei Punkte, auf oder innerhalb der Linie zwei. Maßgeblich ist der Mittelpunkt des Spielers bei der Wurfabgabe.

Die Richtung folgt den horizontalen Kameraachsen mit leichter Trägheit. Der Stick hat 8 % Totzone. Der Sprint beginnt ab 35 % Auslenkung und endet unter 25 %. Die Beschleunigung folgt mit 20/s, die Bremsung mit 30/s und die Umkehr mit 26/s. Die Länge einer diagonalen Eingabe ist auf eins begrenzt. Die Attributwerte für Geschwindigkeit und Dribbling bestimmen Lauftempo und Dribbelrhythmus. Die Ausdauer reicht von 0 bis 100. Sprint verbraucht nur in Bewegung Energie. Wer gegen die Grenze drückt, erholt sich im Stand. Gehen und Stillstand regenerieren gleich schnell. Bei null endet der Sprint. Nach 14 regenerierten Einheiten ist er wieder möglich, auch wenn die Taste gehalten wird.

Der vertikale Balken läuft einmal von unten nach oben. Der weiße Rand markiert den Füllstand. Grün umfasst vorläufig ±8,5 % der persönlichen Wurfzeit. Wer länger hält, wirft zu spät. Es gibt keinen automatischen Abwurf. Im Nahbereich unter 2,2 m fließt der Korblegerwert ein, sonst Mitteldistanz oder Dreier. Es bleibt ein normaler Wurf mit Anzeige. Die Zielchance außerhalb von Grün beträgt `(Attribut / 100) × max(0, 1 − 1,75 × relativer Zeitfehler)`. Die anschließende physische Flugbahn entscheidet über den Korb. Das Feedback unterscheidet zu früh, leicht zu früh, perfekt, leicht zu spät und zu spät. Die beiden Zwischenstufen reichen bis 18 % Abweichung. Nach dem Durchgang erscheinen die Punkte. Wird während eines Moves bereits losgelassen, bleibt das Timing gespeichert. Die Wurfabgabe folgt unmittelbar auf die Bewegung. Eine zusätzliche sichtbare Ausholbewegung am Brett gehört zur Pose und verschiebt diese Regelposition nicht. Während des Fluges ist ein neuer Wurf gesperrt. Die Rückgabe erfolgt 1,05 Sekunden nach der berechneten Ankunft am Ring.

## Vorläufige Trainingswerte

| Move             | Basiskosten | Basiszeit in s | Basisweg in m | Ballhand |
| ---------------- | ----------: | -------------: | ------------: | -------- |
| Hesitation       |           3 |           0,48 |          0,72 | bleibt   |
| Crossover        |           4 |           0,44 |          1,26 | wechselt |
| Between the Legs |           4 |           0,54 |          0,71 | wechselt |
| Behind the Back  |           5 |           0,56 |          1,22 | wechselt |
| Stepback         |           5 |           0,52 |          1,54 | bleibt   |
| Spin Move        |           7 |           0,73 |          1,62 | bleibt   |

Die Kosten entsprechen Basiswert × individuellem Sprintverbrauch / 18 × lokalem Verbrauchsfaktor, gerundet auf Hundertstel. Die Simulation bucht genau einmal beim Start ab. Reicht die Energie nicht, verfällt der Befehl mit Hinweis. Genau ausreichende Energie erlaubt den vollständigen Move. Währenddessen pausieren Sprintkosten und Regeneration. Normale Bewegung und gewöhnliches Dribbling bleiben kostenfrei.

Mit `k = (Dribbling − 70) / 30` skaliert die Dauer mit `1,24 − 0,31 k` und der Weg mit `0,89 + 0,20 k`. Folgeaktionen dauern zusätzlich den Faktor `1 − 0,085 k`. Paul erhält beim Stepback den Zeitfaktor 0,90, Tim bei allen Moves 1,06. Philipp und Wolfgang kombinieren schnell, Wolfgang legt in kurzer Zeit den größten Weg zurück. Sam und Tim haben dieselbe Dribblingstufe, Tim führt Bewegungen bedächtiger aus. Keine Zufallsverluste.

Ab 38 % der laufenden Aktion lässt sich genau ein Folgebefehl vormerken. Weitere Eingaben überschreiben ihn nicht. Auch eine neue Aktion binnen 360 ms nach Abschluss zählt zur Kombination. Der Sprint erhält beim Verlassen eines Moves bis zu 13 % Zusatztempo, das über 230 ms ausläuft. Die Sprintbeschleunigung steigt um 32 %. Das Abbremsen beim Wurf beginnt nach 180 ms Haltedauer.

## Für spätere reguläre Partien bestätigt

- Halbfeld, 3v3 als Hauptmodus, zusätzlich 2v2 und 1v1. Jeder Mensch steuert eine Figur, jedes Profil höchstens einmal pro Team. Mindestens 21 Punkte, kein allgemeines Zeitlimit. 14 Sekunden Shotclock, vollständiger Reset bei Offensivrebound. Zwei oder drei Punkte, Make it take it und automatischer Check Ball.
- Shoot for Ball beginnt mit einem ausgelosten Team. Beide Teams werfen abwechselnd von der Dreierlinie bis zum ersten Treffer. Dessen Team beginnt.
- Clear nach Defensivrebound mit vorherigem Ringkontakt. Nach Steal, Airball, Block ohne Ringkontakt oder Offensivrebound darf sofort gepunktet werden.
- Bewegung mit körperbauabhängigem Kontakt ohne Kraftattribut. Wischgesten und kombinierbare Dribblings, Ankle Breaker aus Timing und Zufall. Während des Dribblings Ballverlust nur durch Steal.
- Verteidigungsdruck in Prozent verkleinert ausschließlich das Green-Fenster. Ein ungeblockter Green Release trifft. Kein Meter bei echten Korblegern, Dunks und manuellen Alley-Oop-Abschlüssen.
- Automatische oder manuelle Empfängerwahl, situationsabhängige Passart und Fehlpässe, Anfordern des Balls, individuelle Annahme und Catch-and-Shoot.
- Gehaltene Defense-Taste richtet zum Ballführer aus, Bewegung bleibt manuell. Steals nach Timing, Position, Attributen und Zufall. Bewegungsnachteil und Cooldown nach Fehlversuch. Manuelle Screens, vereinfachte Fouls ohne Freiwürfe.
- Individuelle Sprünge, Reichweite, Blocks nach Kontakt, Timing und Chance. Freie Bälle nach Blocks und Steals. Physische Rebounds, ungefährer Indikator, manuelles Box Out, Putback als Spezialfähigkeit und Tip-ins für alle.
- Spezialfähigkeiten brauchen Ausdauer und Cooldowns. Passive Effekte sind situationsabhängig aktiv. Eigene Aktionen laden Ultimates.

## Offen

Siegvorsprung bei 20:20, gleichzeitiger Ablauf der Shotclock und Abwurf, exakte Clear-Grenze beim Übertreten, Block mit anschließendem Ringkontakt, Ballbesitz bei Aus und Fouls sowie die Reihenfolge der Werfer beim Shoot for Ball sind noch zu entscheiden.
