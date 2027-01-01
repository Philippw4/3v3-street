# Hostingprüfung für eine private Alpha

Abruf im Cloud-Lauf des Auftrags 005. Tarifangaben in USD, vor Einrichtung erneut prüfen. Keine Buchung, keine Zahlungsdaten hinterlegt, angefallene externe Hostingkosten 0 USD.

## Empfehlung für den ersten Internettest

Ein einzelner [Render Free Web Service](https://render.com/docs/free) in [Frankfurt](https://render.com/docs/regions) mit Node 24, GitHub-Integration und TLS. [WebSockets](https://render.com/docs/websocket) haben dort kein festes Zeitlimit, Instanzwechsel und Deployments trennen sie. 750 Stunden pro Workspace und Kalendermonat, Schlaf nach 15 Minuten ohne eingehenden HTTP- oder WebSocket-Verkehr. Aufwecken etwa eine Minute. Vor dem Test Health aufrufen. [Preise](https://render.com/pricing) nennen 512 MB und weniger als eine CPU sowie 5 GB Inklusivtraffic im Hobby-Workspace. Zusätzlicher Traffic laut Tabelle 0,15 USD/GB. Ohne hinterlegte Zahlungsmethode stoppt Render die Gratisdienste beim Überschreiten. Die Dokumentation berücksichtigt Konten ohne Zahlungsmittel. Ob Render bei einer konkreten Anmeldung eine Kartenprüfung verlangt, wurde nicht mit einem Konto getestet. Dann abbrechen.

## Alternative

[Railway Free](https://railway.com/pricing) nennt bei Abruf 5 USD monatliches Nutzungsguthaben, anfangs Trial mit 5 USD für 30 Tage, keine Kreditkarte, bis zu 1 vCPU und 0,5 GB pro Dienst, Schlaf nach wenigen Minuten ohne ausgehenden Verkehr. Verbrauchsabhängig, keine garantierte Stundenzahl. Egress 0,05 USD/GB, CPU und Speicher verbrauchen ebenfalls Guthaben. [Tarifdetails](https://docs.railway.com/reference/pricing/plans), [Amsterdam](https://docs.railway.com/reference/regions), [TLS und öffentliches Netzwerk](https://docs.railway.com/reference/public-networking). Node-Dienst über GitHub möglich. Genaue Cold-Start-Dauer, WebSocket-Haltedauer, Region und etwaige Zusatzlimits im konkreten Free-Konto bleiben ungeprüft. Vor einem Wechsel WSS mit aktivem Spiel über volle Dauer testen. Kein automatischer Wechsel auf einen bezahlten Tarif freigegeben.

## Grenzen

Bei etwa 18,9 kB/s reiner Nutzlast je Client ergeben zwei Gäste etwa 136 MB pro Stunde vor Transport-Overhead. Bei 5 GB wären rechnerisch knapp 37 Stunden zu zweit möglich, wenn kein anderer Verbrauch anfällt. Dies ist eine Obergrenze für den gemessenen Verkehr und kein Tarifversprechen. Sechs gleichzeitige Räume auf der Cloud-Testmaschine erlauben keine Aussage über geteilte Gratis-CPUs. Zunächst einen Raum mit zwei Geräten testen. Keiner der beiden Tarife ist als dauerhaft latenzstabiler Betrieb belegt. Keine horizontale Skalierung mit In-Memory-Räumen.

## Bereitstellung

Das [Blueprint-Format](https://render.com/docs/blueprint-spec) in [render.yaml](../render.yaml) ist gegen das offizielle [Schema](https://render.com/schema/render.yaml.json) geprüft. Ein einzelner Free-Webdienst in Frankfurt bezieht den Branch über [GitHub](https://render.com/docs/github). [Node](https://render.com/docs/node-version) wird über .nvmrc auf 24.22.3 festgelegt. Der Anbieter setzt PORT. Der Server benötigt kein GPU-Gerät. Babylon NullEngine und das aus node_modules geladene Havok-WASM liefen unter Linux mit Node 24. Havok, Speicherdruck und WSS hinter dem tatsächlichen Render-Proxy sind erst nach Einrichtung nachweisbar. Ein Konto mit bereits hinterlegtem Zahlungsmittel birgt bei Mehrverbrauch ein Kostenrisiko. Ohne verifizierten Kostenschutz keine Einrichtung.
