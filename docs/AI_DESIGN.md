# Basketball-KI

Ein Controller pro Match hält pro Akteur die nächste erlaubte Entscheidung, Laufseite, Abrollen und geplante Wurfdauer. Position und Ballzustand stammen aus demselben Match wie beim Menschen. Das Laufziel wird zwischen Entscheidungen festgehalten. Der Bot steuert es mit denselben Regeln wie ein Mensch in jedem Schritt an. Die Wurfdauer wird vorab gewählt. Bei weniger als drei Sekunden Rest oder freiem Ball nutzt die KI die unteren 72 % des jeweiligen Reaktionsbereichs.

| Stufe             |    Reaktion | maximaler relativer Timingfehler | Teamspielgewicht | Fehlinterpretation |
| ----------------- | ----------: | -------------------------------: | ---------------: | -----------------: |
| Einfach           | 700–1100 ms |                             66 % |             0,32 |               36 % |
| Normal (Standard) |  450–750 ms |                             43 % |             0,58 |               21 % |
| Schwer            |  250–500 ms |                             29 % |             0,80 |               12 % |
| Profi             |  150–350 ms |                             21 % |             0,91 |              6,5 % |

Die konkreten Reaktionsfenster haben Vorrang vor den pauschalen 60 %. Aus den Mittelpunkten ergeben sich außerhalb von Drucksituationen ungefähr 43, 42, 44 und 44 Prozent der vorherigen Entscheidungshäufigkeit. Verpasste Wurfgelegenheiten und falsche Schritte bei Finten sind möglich. Verteidiger reagieren auf die beobachtete Passposition.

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

## Kontrollserie v0.2.1

| Stufe   | Treffer / Versuche | Pässe | Assists | Steals | Blocks | Ø Sekunden |
| ------- | -----------------: | ----: | ------: | -----: | -----: | ---------: |
| Einfach |             82/215 |    40 |      15 |      2 |      6 |        162 |
| Normal  |             96/213 |   107 |      21 |      5 |     11 |        180 |
| Schwer  |             84/168 |   194 |      38 |     23 |     15 |        148 |
| Profi   |             93/224 |   268 |      47 |     34 |     44 |        186 |

24 reguläre Spielenden ohne Shotclock-Verstoß. 4.056,74 simulierte Sekunden, 112.807 aktive Havok-Schritte in 1.268 ms und 858 ms für KI inklusive Steuerung. Kleine Serie, Bots gegen Bots. Profi blockt weiterhin oft.

## 007 · Rollen

Philipp baut auf und zieht häufiger zum Korb. Wolfgang verkürzt die Pause zwischen Dribbling-Entscheidungen, soweit die gemeinsamen Combo-Regeln es erlauben. Die Distanzspieler wechseln vom Flügel in die Ecke, wenn der Flügel zugestellt ist. Sam schneidet zum Ring, Tim hält den tiefen Post. Beide priorisieren freie Abschlüsse und nahe Abpraller. Reaktionsintervalle, Wurffehler und Fehlentscheidungsraten der vier Stufen bleiben unverändert. Bot und Mensch verwenden dieselben Aktionen.
