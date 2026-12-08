# Personal und Einsatz

## Datenquellen

- Mitarbeiter_Master bleibt die einzige Quelle für Namen, Personalnummern und Beschäftigungsstatus. Der HUB liest die aktuelle Tabelle bei jeder Verbindung.
- Die neue private Mappe „AT HUB – Personal und Einsatz“ enthält Boxen, Fahrzeuge, Anhänger, Zuordnungen, Gespräche, Einschätzungen, Ausbildungsbelege und deren Quellen.
- Historische Boxenbesetzungen wurden ausschließlich als VORSCHLAG übernommen. Sie aktivieren keine heutige Zuordnung. Prüfen, Datum ergänzen und gegebenenfalls bestätigen. Insbesondere können historische Rollen voneinander abweichen; Quellen bleiben unverändert.
- V5 bleibt die verbindliche Meisterbuchfassung. V6 bleibt separat. Der Azubi-Katalog ist ein Arbeitsentwurf mit offenen fachlichen/betrieblichen Prüfungen; er erteilt keine technische oder rechtliche Berechtigung.

## Bedienung

1. Unter Mitarbeiter oder Translogistik „Personal und Einsatz“ öffnen.
2. Mit dem berechtigten Google-Konto verbinden. Die App fordert nur spreadsheets.readonly an. Es handelt sich um Leserechte für die Tabellen des Kontos; verwendet werden ausschließlich die zwei festgelegten Quellen.
3. Mitarbeiter auswählen, Zuordnungen und Prüfhinweise ansehen. Bearbeitung erfolgt in der privaten Mappe über den Link „Arbeitsmappe öffnen und Einträge pflegen“.
4. Mitarbeiterdaten ausschließlich im Mitarbeiter_Master ändern. Keine Stammdatenkopien in der Arbeitsmappe pflegen.
5. Für Zuordnungen eigene eindeutige IDs verwenden. Personalnummer als Text, maximal acht Ziffern. Datumsfelder ISO YYYY-MM-DD oder DD.MM.YYYY. Gültig_bis leer bedeutet offen.
6. Eine aktuelle Bestätigung erfordert eindeutige Fremdschlüssel, bestätigte Box, gültigen Zeitraum, Rolle, Prüfer und Nachweis. Überschneidungen werden blockiert. Fahrzeug-/Anhängerstatus werden als separate Prüfhinweise angezeigt. Die bestätigte zeitliche Personen-/Boxzuordnung bleibt davon getrennt; sie ist keine fahrpersonalrechtliche oder betriebliche Einsatzfreigabe.
7. Zur Aktualisierung erneut verbinden. Token und angezeigte Personendaten werden bei Trennen, Tokenablauf oder Verlassen entfernt. Keine Speicherung in localStorage/sessionStorage, kein privater Service-Worker-Cache.

## Grenzen

Die Mappe ist zunächst nicht geteilt. Tabellenblätter sind keine getrennten Berechtigungsbereiche. Gespräche und Bewertungen nur zuständigen Personen zugänglich machen; bei verschiedenen Empfängerkreisen separate Dateien verwenden. Keine Gesundheits-/Diagnosedaten oder besonderen Kategorien hier erfassen. Bewerbungsleitfaden ist eine Vorlage, keine Bewerberdatenbank. Keine automatische Eignungsbewertung oder Personalentscheidung.

Der Transporter ist nur als unbestätigter Datensatz vorhanden. Exakte Masse, Kennzeichen und Nachweise fehlen. Anzahl und Kennzeichen der 7,49-t-Lkw sowie der Tandem-/Drehschemelanhänger sind noch zu erfassen. Lenk-, Ruhe- und Arbeitszeitrecht wird durch dieses Modul nicht berechnet. Gefährdungsbeurteilung, Befähigung, Originalvorgaben und rechtliche Quellenprüfung bleiben offen.

## Technische Prüfung

`node --test tests/*.test.cjs`

`python tests/personal-browser.py` (Playwright und Chromium erforderlich; ausschließlich synthetische Personen und simulierte OAuth-Antworten).

Die echten Quellen wurden über den Drive-Connector gelesen und die native Arbeitsmappe zurückgelesen. Browserprüfungen verwenden synthetische Daten. Der reale OAuth-Test im HUB benötigt die persönliche Anmeldung des berechtigten Kontos. Browser-Client-ID und erlaubte JavaScript-Origin bleiben unverändert; ggf. spreadsheets.readonly im Google-Cloud-Projekt freigeben.

## Vollständiger Quellbestand

Die vier bereitgestellten Personal-/Stammlisten sind als Import_506_Personal, Import_604_Personal, Import_506_Stamm und Import_604_Stamm in der privaten Mappe abgelegt. Zellwerte wurden zurückgelesen; die Darstellung ist vereinheitlicht und ersetzt nicht die Originaldateien. Der strukturierte Bestand enthält 39 Boxen, 34 belegte Fahrzeugkennzeichen und 17 Anhängerkennzeichen. Der frühere ungeklärte Transporter-Datensatz bleibt zusätzlich erhalten. Es wurden keine bestätigten Massen oder Fahrzeugbauarten aus Kennzeichen abgeleitet.

66 Quellpositionen sind als Vorschläge bzw. überholte Quellenhistorie dokumentiert. Bestätigte Nutzerkorrekturen haben Vorrang. Alte HIST-Vorschläge bleiben mit Status BEENDET erhalten. Die Standardansicht blendet überholte Zuordnungen aus; sie können über den Historie-Schalter angezeigt werden. Alle vier Quellansichten sind direkt unter der Person-/Gruppenauswahl aufklappbar.

## Aktualisierung 08.12.2026

Aktuell_506_Stamm, Aktuell_604_Stamm und Import_BKF_20261208 enthalten die neuen Nutzerdateien. Ältere Quellen bleiben unverändert. Änderungen und nicht eindeutig übernehmbare Angaben stehen in eigenen privaten Protokollblättern. Bestehende Beschäftigungsstatus werden nicht aus der bloßen Anwesenheit in einer Statusliste geändert. Abweichende Personalnummern werden nicht anhand eines ähnlichen Namens zusammengeführt; Original-Nachweise und präzisere Dokumentdaten werden nicht durch bekannte gerundete Altstände ersetzt.

## Korrekturen eintragen

Das Blatt Daten_pruefen enthält stabile Prüffall-IDs, Name, Personalnummer, Alt-/Neuwert, Empfehlung, Meine Korrektur, Entscheidung, Kommentar und eine Vorschau. Die Bearbeitung erfolgt direkt in der privaten Google-Tabelle. Der HUB fordert weiterhin nur Leserechte an. Es gibt keine automatische Hintergrundübernahme: Nach dem Eintragen wird im Chat „Korrekturen übernehmen“ beauftragt. Codex muss vor einer Übernahme Fall-ID, Zielperson, Feldtyp und aktuellen Masterwert erneut prüfen; offene/vertagte Fälle bleiben unverändert. Identitätsänderungen dürfen nicht allein durch Namensähnlichkeit erfolgen. Status und Übernahmeprotokoll werden erst nach erfolgreicher Prüfung und Rücklesen gesetzt.
