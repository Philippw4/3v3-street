# Spielentwurf

## Freies Training in v0.1.3

Ein Spieler trainiert allein auf einem 15 m breiten, 11 m langen Halbfeld. Der Ring liegt auf 3,05 m. Der Spieler startet gegenüber dem Korb außerhalb des Bogens. Die niedrige Seitenkamera A folgt beim Dribbeln dem Spieler und nimmt beim Aufladen den Ring ins Bild. Beim Wurf schwenkt sie vor dem Scheitelpunkt sanft nach oben. Der Ball bleibt im Stand und beim Laufen kontrolliert. Füße und Ball folgen dem tatsächlich zurückgelegten Weg und der Dribbelphase. Außerhalb der Linie gibt es drei Punkte, auf oder innerhalb der Linie zwei. Maßgeblich ist der Mittelpunkt des Spielers bei der Wurfabgabe.

Die Richtung folgt den horizontalen Kameraachsen mit leichter Trägheit. Der Stick hat 8 % Totzone. Der Sprint beginnt ab 35 % Auslenkung und endet unter 25 %. Die Grundwerte betragen 16/s für Beschleunigung, 26/s für Bremsen und 19/s für die Umkehr. Das Profil skaliert Antritt und Umkehr. Die Länge einer diagonalen Eingabe ist auf eins begrenzt. Die Attributwerte für Geschwindigkeit und Dribbling bestimmen Lauftempo und Dribbelrhythmus. Die Ausdauer reicht von 0 bis 100. Sprint verbraucht nur in Bewegung Energie. Wer gegen die Grenze drückt, erholt sich im Stand. Gehen und Stillstand regenerieren gleich schnell. Bei null endet der Sprint. Nach 14 regenerierten Einheiten ist er wieder möglich, auch wenn die Taste gehalten wird.

Der vertikale Balken läuft einmal von unten nach oben. Der weiße Rand markiert den Füllstand. Grün umfasst vorläufig ±8,5 % der persönlichen Wurfzeit. Wer länger hält, wirft zu spät. Es gibt keinen automatischen Abwurf. Im Nahbereich unter 2,2 m fließt der Korblegerwert ein, sonst Mitteldistanz oder Dreier. Es bleibt ein normaler Wurf mit Anzeige. Die Zielchance außerhalb von Grün beträgt `(Attribut / 100) × max(0, 1 − 1,75 × relativer Zeitfehler)`. Die anschließende physische Flugbahn entscheidet über den Korb. Das Feedback unterscheidet zu früh, leicht zu früh, perfekt, leicht zu spät und zu spät. Die beiden Zwischenstufen reichen bis 18 % Abweichung. Nach dem Durchgang erscheinen die Punkte. Wird während eines Moves bereits losgelassen, bleibt das Timing gespeichert. Die Wurfabgabe folgt unmittelbar auf die Bewegung. Eine zusätzliche sichtbare Ausholbewegung am Brett gehört zur Pose und verschiebt diese Regelposition nicht. Während des Fluges ist ein neuer Wurf gesperrt. Die Rückgabe erfolgt 1,05 Sekunden nach der berechneten Ankunft am Ring.

## Vorläufige Trainingswerte

Die Einzelzeiten sind Basiswerte vor den unveränderten Profilfaktoren. Die letzte Spalte zeigt die gemessene Zahl der Takte bis zum Ende eines einzelnen Moves mit Philipp, in Millisekunden gerundet. Ein Takt dauert 1/120 s.

| Move             | Kosten | v0.1.2 ms | v0.1.3 ms | Basisweg m | Ballhand | Philipp v0.2.0 ms |
| ---------------- | -----: | --------: | --------: | ---------: | -------- | ----------------: |
| Hesitation       |      3 |       480 |       380 |       0,84 | bleibt   |               375 |
| Crossover        |      4 |       440 |       350 |       1,34 | wechselt |               350 |
| Between the Legs |      4 |       540 |       450 |       0,82 | wechselt |               450 |
| Behind the Back  |      5 |       560 |       450 |       1,29 | wechselt |               450 |
| Stepback         |      5 |       520 |       410 |       1,65 | bleibt   |               408 |
| Spin Move        |      7 |       730 |       570 |       1,68 | bleibt   |               567 |

Die Kosten entsprechen Basiswert × individuellem Sprintverbrauch / 18 × lokalem Verbrauchsfaktor, gerundet auf Hundertstel. Die Simulation bucht genau einmal beim Start ab. Reicht die Energie nicht, verfällt der Befehl mit Hinweis. Genau ausreichende Energie erlaubt den vollständigen Move. Währenddessen pausieren Sprintkosten und Regeneration. Normale Bewegung und gewöhnliches Dribbling bleiben kostenfrei.

Mit `k = (Dribbling − 70) / 30` skaliert die Dauer mit `1,24 − 0,31 k` und der Weg mit `0,89 + 0,20 k`. Folgeaktionen dauern zusätzlich den Faktor `1 − 0,085 k`. Paul erhält beim Stepback den Zeitfaktor 0,90, Tim bei allen Moves 1,06. Philipp und Wolfgang kombinieren schnell, Wolfgang legt in kurzer Zeit den größten Weg zurück. Sam und Tim haben dieselbe Dribblingstufe, Tim führt Bewegungen bedächtiger aus. Keine Zufallsverluste.

Ab 24 % der laufenden Aktion lässt sich genau ein Folgebefehl vormerken. Weitere Eingaben überschreiben ihn nicht. Auch eine neue Aktion binnen 360 ms nach Abschluss zählt zur Kombination. Der Sprint erhält beim Verlassen eines Moves je nach Profil bis zu 10–22 % Zusatztempo, das über 230 ms ausläuft. Die Sprintbeschleunigung steigt um 32 %. Das Abbremsen beim Wurf beginnt nach 85 ms Haltedauer außerhalb aktiver Moves. Bei belegtem Puffer läuft der Ausklang ab 79 % mit Faktor 1,32. Alle Bewegungsanteile einschließlich Handwechsel bleiben erhalten.

Die normalen Preller variieren mit Laufgeschwindigkeit, Bremsung, seitlicher Bewegung und einer fortlaufenden zweiten Rhythmusphase. Wolfgang wechselt am schnellsten die Hand und beschleunigt am stärksten. Philipp verbindet präzise Richtungswechsel. Paul vergrößert den Rückwärtsschritt und die seitliche Reichweite. Sam stößt nach der Finte geradlinig vor. Tim verlagert sein Gewicht weniger und führt den Ball höher. Die Stilwerte und Wegfaktoren ergänzen die unveränderten Attribute.

## Wurftempo

| Profil   | v0.1.2 ms | v0.1.3 ms | Grün gesamt vorher ms | Grün gesamt jetzt ms |
| -------- | --------: | --------: | --------------------: | -------------------: |
| Philipp  |      1000 |       700 |                   170 |                  119 |
| Wolfgang |       950 |       665 |                 161,5 |               113,05 |
| Paul     |       800 |       560 |                   136 |                 95,2 |
| Sam      |      1100 |       770 |                   187 |                130,9 |
| Tim      |      1150 |       805 |                 195,5 |               136,85 |

Die relative Breite bleibt 17 %. Bei 60 Hz entspricht das je nach Figur etwa 5,7 bis 8,2 Bildintervallen, bei 30 Hz etwa 2,9 bis 4,1. Die Eingabezeit entscheidet auch zwischen Bildern. Die Schwierigkeit bei realer Touch-Latenz ist offen. Der lokale Tempofaktor teilt sowohl Zielzeit als auch Fensterdauer. 0,70 stellt die ursprünglichen Zeiten zum Vergleich wieder her, 1,30 ist die schnellste Einstellung. Diese Werte betreffen nur Sprungwürfe im Training.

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

## Regeln im Spielkern ab v0.1.5

Verbindliche Regeln aus dem obigen Abschnitt gelten auch online. Der gemeinsame Kern in src/match läuft mit 120 Schritten pro Sekunde. Nach zufälligem Startteam folgen die Schützen je Team in Slot-Reihenfolge. Der erste Treffer zählt nur für den Besitz. Bei Untätigkeit wird nach zwölf Sekunden gewechselt. Check Ball gibt dem ersten Slot das Spiel frei. Freie Bälle nach Steals und Blocks bleiben physisch im Feld.

Vorläufige Entscheidungen in model.ts und game.ts

- 21 Punkte und mindestens ein Punkt Abstand. Ohne allgemeines Zeitlimit. Beim Ablauf zählt ein vorher freigegebener Wurf weiter. Ball mit Auskontakt geht an das andere Team relativ zum letzten Kontakt. Foul gibt dem anderen Team den Check. Keine Freiwürfe.
- Clear nach defensiver Kontrolle eines Ringabprallers einschließlich geblockter Würfe mit Ringkontakt. Reines Brett zählt vorläufig wie Airball. Dieselbe Positionsgrenze wie beim Dreier, gemessen am Mittelpunkt. Offensivrebounds setzen auf 14 zurück.
- Druck verändert beim Sprungwurf nur die grüne Zone. Separat kann die Hand beim Sprung den Ball ablenken. Nähe zur Ring- bzw. Brettgeometrie approximiert den Kontakt für Clear. Der physische Flug selbst nutzt Havok. Pässe folgen abfangbaren Kurven. Freie und fehlgeleitete Bälle gehen an Havok über.
- MVP vorläufig nach Punkten plus doppelte Assists, Steals und Blocks plus Rebounds abzüglich doppelter Turnovers, Fouls und halber Fehlwürfe. Assist binnen vier Sekunden.

Vorläufige Entscheidungen bis zur Bestätigung durch den Product Owner stehen zusammen in `rules` in [src/match/model.ts](../src/match/model.ts). `target = 21` und `margin = 1` genügen für den Sieg. `boardClear = false` schließt die Clear-Pflicht bei ausschließlichem Brettkontakt aus. Server und lokales Spiel verwenden dieselben Werte.

## v0.2.1

Die Basis beträgt 3,72 m/s bei Attribut 100 und 6,126375 m/s im Sprint. Alle Move-Dauern inklusive der oben dokumentierten Basiswerte und Passzeiten werden vor dem Runden durch 0,85 geteilt. Für Philipp dauern die ersten sechs Einzelaktionen jetzt 53, 49, 63, 63, 57 und 79 Takte. Wurftempo und Shotclock bleiben unverändert.

Defense erlaubt 94 % des normalen Tempos und multipliziert die Reaktion auf Eingaben mit 1,42. Nächster Angreifer oder naher Ballführer beim Ausrichten. Unter 1,38 m korrigiert die Haltung bei aktiver Eingabe die Seitwärtsrichtung um höchstens 13 % der Auslenkung und dämpft das Hineinlaufen. Ohne Eingabe keine Verfolgung. Beim direkten Drive gegen eine stehende, korbseitige Defense wird die einwärts gerichtete Geschwindigkeitskomponente um 84 % reduziert. Seitwärtsbewegung bleibt erhalten. Steal mit maximal 125 ms Kontaktfenster, einer Chance und 1,12 s Sperre. Block mit 30 cm Kontaktabstand zur Hand und 0,84 s Sprungsperre. Kein Eingriff in Attribute oder Green-Regel.
