# Basketball-KI

Ein Controller pro Match hält pro Akteur die nächste erlaubte Entscheidung, Laufseite, Abrollen und geplante Wurfdauer. Position und Ballzustand stammen aus demselben Match wie beim Menschen. Nur laufende Würfe prüfen pro Simulationstick das vorher gewählte Timing. Die übrigen Entscheidungen sind gestaffelt und variieren zufällig um bis zu 18 Prozent.

| Stufe   | Basisreaktion | maximaler relativer Timingfehler | Teamspielgewicht |
| ------- | ------------: | -------------------------------: | ---------------: |
| Einfach |        390 ms |                             49 % |             0,40 |
| Normal  |        250 ms |                             32 % |             0,68 |
| Schwer  |        165 ms |                           22,5 % |             0,86 |
| Profi   |        110 ms |                             16 % |             0,96 |

Alle Parameter sind vorläufig. Keine Änderungen an Profilwerten, Ausdauer oder Aktionskosten. Der Ballführer bewertet Druck, Uhr, freie Mitspieler, Passruf, Distanz, Position, Körpergröße und Wurfstärken. Philipp sucht häufiger den Pass, Wolfgang profitiert von Tempo und Distanzquote, Paul von frühem Abschluss und Rückwärtsdribbling. Große Spieler stellen Screens und rollen ab. Sam sucht den Dunk und Tim das Post-up gegen kleinere Verteidiger.

Ab Normal bewertet die Verteidigung alle bis zu sechs möglichen Zuordnungen nach Weg plus Wechselkosten. Die nächste Hilfe kann kurz vom eigenen Mann lösen. Flügelplätze, Cuts und Rebound-Aufgaben werden nach Position, Zeit und Slot verteilt. Dies sind Heuristiken. Freilaufen, Hilferotation und Schwierigkeitsgefühl erfordern Spieltests mit Menschen.

## Reproduzierbare Liga

Mit LEAGUE als Pfad zu einer leeren JSONL-Datei und `npx vitest run tests/integration/league.test.ts` werden Einzelergebnisse aufgezeichnet. Je Modus und Stufe zwei Spiele mit Seeds 47 und 193 und echtem Havok. Ein Test bricht nach 600 simulierten Sekunden ab. Im Spiel gibt es diese Begrenzung nicht.

In der ersten Serie gab es 362 Steals und 256 Blocks auf 960 Versuche. Die Kontaktchance pro Passschritt und die Blockquote wurden reduziert. Bots lösen Box Out beim Besitzwechsel, damit keine falschen Screens entstehen. Die zweite Serie beendete alle 24 Spiele mit 384/796 Würfen, 616 Pässen, 136 Assists, 95 Steals, 115 Blocks, 234 offensiven und 175 defensiven Rebounds, 98 Turnovers und keinem Shotclock-Verstoß. Im Schnitt 136,3 simulierte Sekunden. 950 Moves, davon 209 Running Cross und nur ein Between the Legs. Flügelspiel, seltene Moves und die häufigen Blocks bleiben Balancing-Themen. Wolfgang gewann alle acht 1v1 gegen Philipp. Keine statistische Aussage über gleichstarke Teams oder die Stärke gegen Menschen.
