# Entscheidungen

| Status    | Entscheidung                                                                                           | Folge                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Bestätigt | Repository 3v3-street und Vite-Basis /3v3-street/                                                      | Alle Browserprüfungen laufen am echten Unterpfad.                                                      |
| Umgesetzt | Node 24.22.3 LTS, TypeScript 6.0.3 strict, Vite 8.4.6, Babylon.js 9.40.0, Havok 1.3.14                 | Versionen über .nvmrc und npm-Lockfile reproduzierbar.                                                 |
| Umgesetzt | Physics V2 in eigener Szene mit fester Schrittweite                                                    | Keine doppelte Aktualisierung durch Renderframes. Kein SharedArrayBuffer, COOP oder COEP erforderlich. |
| Umgesetzt | Eine statische Seite und eingebettete prozedurale Grafik                                               | Keine SPA-Rewrites, Drittanbieter-CDNs, Konten oder Serverprozesse im Betrieb.                         |
| Umgesetzt | Court, Kamera und Ballgrafik in rendering, Regeln und Ballzustand im Spielcode                         | Kleine, verwendete Module statt leerer Platzhalter.                                                    |
| Vorläufig | 6,75-m-Bogen mit 6,60-m-Ecken, Fußmittelpunkt, ±8,5 % Green, minimale Sprint-Erholung und Distanzkurve | Nach Praxisprüfung kalibrieren.                                                                        |
| Vorläufig | Konservative Abwurfzone unter dem Brett und automatische Ballrückgabe                                  | Funktionierende Übung auch ohne Rebound- oder Nahabschluss-System.                                     |
| Offen     | Havok auf echter iOS-Hardware, Speichernutzung und 60 FPS                                              | Bei bestätigten Problemen kann BallPhysics eine andere Implementierung erhalten.                       |
| Vorschlag | Online-Architektur aus ARCHITECTURE.md                                                                 | Keine Backend-Abhängigkeit dieses Builds.                                                              |
