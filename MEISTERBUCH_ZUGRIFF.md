# Meisterbuch-Cloud im AT HUB

## Vorbereitet

Unter `projekte-wissen.html` verbindet „Mit Google verbinden und Zugriff prüfen“ den Browser direkt mit Google Drive. Der separate Lesezugriff verändert die bestehende Arbeitszeit-/Finanzanmeldung nicht. Der HUB liest die zentrale Masterdatei, durchsucht alle erreichbaren Unterordner einschließlich weiterer Seiten und prüft V5 und die separaten V6-Ergänzungen. Dateien werden anschließend in Google Drive geöffnet. Inhalte werden weder als HTML ausgeführt noch im Repository, localStorage oder Service-Worker-Cache gespeichert. Das Zugriffstoken bleibt bis zum Ablauf oder Trennen im Arbeitsspeicher. Eine erneute Sitzung benötigt eine erneute Verbindung; eine unbegrenzte Hintergrundverbindung ist nicht eingerichtet.

V5 ist im Client fest auf die durch Alexander Thiel freigegebene Datei begrenzt. Änderungen an der Masterdatei allein aktivieren keine neue Hauptfassung. Eine neue Hauptversion benötigt eine ausdrückliche Freigabe und eine entsprechende Codeänderung. Der Client führt keine Schreiboperationen in Drive aus.

## Google-Konfiguration durch den Kontoinhaber

Die bestehende Browser-Client-ID aus `drive-config.js` wird verwendet.

1. Im zugehörigen Google-Cloud-Projekt die Google Drive API aktivieren.
2. In Google Auth Platform / Datenzugriff den Scope `https://www.googleapis.com/auth/drive.readonly` ergänzen. Google gewährt damit lesenden Zugriff auf alle Drive-Dateien des Kontos; dieses Modul verwendet nur den zentralen Meisterbuchordner.
3. Bei externem Testbetrieb das verwendete Google-Konto unter Zielgruppe / Testnutzer hinzufügen. Falls Google eine Verifizierung verlangt, muss diese im Cloud-Projekt bearbeitet werden.
4. Beim OAuth-Webclient die exakte JavaScript-Origin des HUB freigeben, zum Beispiel `https://saintshro.github.io`. Pfade wie `/AT-HUB/` gehören nicht in die Origin. Für lokale Tests die konkrete Origin zusätzlich eintragen, beispielsweise `http://localhost:3000`. Niemals ein Client-Secret in Browserdateien eintragen.
5. Nach Bereitstellung im HUB „Projekte & Wissen“ öffnen, mit dem Google-Konto anmelden, das auf den zentralen Ordner zugreifen kann, und den Lesezugriff bestätigen.
6. Erfolgskriterium: „Zugriff geprüft“, drei Dateilinks (Master, V5 und V6-Ergänzungen) und die Anzahl der durchsuchten Ordner. Danach jeden Link öffnen. „Verbindung trennen“ löscht den lokalen Token und fordert seinen Widerruf an.

Zentraler Ordner: https://drive.google.com/drive/folders/1ZZ5Y48B_pFdhEqqWnCIKOZtTjr_324_J

## Bereitstellung und Grenzen

Die Änderung ist im lokalen Checkout vorbereitet. Sie muss mit den vorhandenen AT-HUB-Deployment-Schritten veröffentlicht werden, bevor der Online-HUB sie anbietet. Es werden nur Anwendungscode, Links und diese Anleitung bereitgestellt; keine Masterdatei, Buchtexte oder Zugangstokens.

Automatisierte Prüfung: `node --test tests/meisterbuch-cloud.test.cjs`.
Die Tests simulieren Google-Antworten, einschließlich Pagination, verweigerter Rechte, einer abweichenden Hauptfassung und privater Cache-Ausschlüsse. Der reale OAuth-Test bleibt bis zur persönlichen Anmeldung offen. Ein Testzugriff über den Codex-Drive-Connector ersetzt diesen Test nicht.
