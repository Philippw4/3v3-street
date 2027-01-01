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

## Kontrollserie v0.2.0 nach der Ballannahme-Korrektur

Dieselben zwölf Paarungen mit jeweils zwei Seeds, unveränderte Profile. Alle 24 Spiele erreichten regulär das Ziel. Philipp gewann diesmal auf Einfach mit Seed 47 das erste Duell 23 zu 14. Wolfgang gewann die übrigen sieben. Die frühere 8:0-Serie ist ein eigener Messstand. Die kleine Stichprobe rechtfertigt keine weiteren Änderungen vor dem gemeinsamen Test.

| Stufe   | Treffer / Versuche |  Quote | Pässe | Assists | Steals | Blocks |
| ------- | -----------------: | -----: | ----: | ------: | -----: | -----: |
| Einfach |             91/167 | 54,5 % |    50 |      18 |      4 |      6 |
| Normal  |             90/183 | 49,2 % |   161 |      31 |     19 |     21 |
| Schwer  |             97/218 | 44,5 % |   237 |      41 |     38 |     40 |
| Profi   |             94/186 | 50,5 % |   180 |      47 |     32 |     27 |

372/754 (49,3 %), davon 312/620 Zweier und 60/134 Dreier. 628 Pässe, 137 Assists, 93 Steals, 94 Blocks, 205 offensive und 171 defensive Rebounds, 98 Turnovers und kein Shotclock-Verstoß. Im Mittel 133,7 simulierte Sekunden pro Spiel und 2,56 Sekunden pro erfasstem Ballbesitz (853 Abschnitte). Die 920 Moves umfassen 201 Running Cross, 149 Spin, 146 Behind, 138 Cross, 123 In & Out, 88 Hesitation, 50 Double Cross, 9 Stepback, je 7 Side Hop und Between the Legs sowie 2 Retreat. Nicht alle zwölf Varianten kamen in dieser Serie vor. Beide Teams spielen auf derselben Stufe. Die Wurfquote allein misst keinen Schwierigkeitsgrad.
