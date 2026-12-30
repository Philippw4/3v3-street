# Entwicklungsprotokoll

## Task 001 · v0.1.0

- Ausgangslage geprüft. Das verbundene Repository Philippw4/3v3-street war leer. Der Cloud-Branch feature/v0.1.0-foundation hat einen leeren Basiskommit für die Review-Differenz.
- Projekt mit festem Unterpfad aufgesetzt. Profile und Simulation vor dem Renderer umgesetzt. Das getrennte Physics-V2-Plugin benötigt die Babylon-Registrierung für Szene und TransformNode. Nach deren Ergänzung wurden die echten Kollisionen und alle Green Releases geprüft.
- Prozedurale Modelle, Court, Seitkamera, Eingabe und HUD verbunden. Für WebKit fehlende Laufzeitbibliotheken im Cloud-Arbeitsbereich bereitgestellt. Auf Shader-Bereitschaft vor der Charakterauswahl warten. Bodenschrift mit normaler Pixelgröße zeichnen, damit Chromium sie lesbar darstellt.
- E2E von parallelen Vite-Vorschauprozessen entkoppelt. Ein statischer Testserver erzwingt den Unterpfad. WASM direkt über die HTTP-Antwort prüfen, da die virtuelle Testuhr die Resource-Timing-Liste verändert. Beim Touch-Ende alle Kontakte freigeben.
- CI, Pages und PR-Unterlagen vorbereitet. Die Browserläufe sind Cloud-Tests. iPhone, GitHub-Runner und Pages müssen gesondert bestätigt werden. Keine Folgephase begonnen.
