// "english|german", one text per line. "{}" stands for any value, which is translated as well.
export const TABLE = `
Contains the MQTT connection with user name, cloud version, cloud uplink and Modbus access. Passwords, keys, write access, software, network and inverter settings are left out.|Enthält MQTT-Verbindung mit Benutzername, Cloud-Version, Cloud-Verbindung und Modbus-Zugang. Passwörter, Schlüssel, Schreibzugriff, Firmware, Netzwerk- und Wechselrichtereinstellungen bleiben außen vor.
Use Modbus, the native ESPHome API or MQTT according to your ESPHome configuration.|Nutze je nach ESPHome-Konfiguration Modbus, die native ESPHome-API oder MQTT.
This firmware supports restoring the settings only.|Diese Firmware kann nur die Einstellungen wiederherstellen.
Messages appear while this page is open.|Meldungen erscheinen, solange diese Seite geöffnet ist.
Overview|Übersicht
Control|Steuerung
Readings|Messwerte
Access|Zugriff
System|System
Sections|Bereiche
Language|Sprache
Sungrow stick|Sungrow-Stick
Local control|Lokale Steuerung
← System|← System
Cancel|Abbrechen
Close|Schließen
Save|Speichern
Discard|Verwerfen
On|Ein
Off|Aus
Yes|Ja
No|Nein
Open|Offen
Closed|Geschlossen
Connected|Verbunden
Connecting…|Verbinde…
Reconnecting…|Verbinde erneut…
Show|Öffnen
Refresh|Aktualisieren
unknown|unbekannt
online|erreichbar
offline|nicht erreichbar
{} · offline|{} · nicht erreichbar
Looking for an inverter…|Suche Wechselrichter…
No inverter|Kein Wechselrichter
No inverter found.|Kein Wechselrichter gefunden.
No inverter found yet.|Noch kein Wechselrichter gefunden.
Waiting for readings…|Warte auf Messwerte…
The inverter does not answer|Der Wechselrichter antwortet nicht
The stick does not answer|Der Stick antwortet nicht
Everything is running normally|Alles läuft normal
{} active fault(s)|{} aktive Störung(en)
Inverter: {}|Wechselrichter: {}
No fault reported by the inverter.|Der Wechselrichter meldet keine Störung.
Updated just now|Soeben aktualisiert
Updated {} s ago|Vor {} s aktualisiert
Solar|Sonne
Battery|Akku
House|Haus
Grid|Netz
producing|erzeugt
no sun|keine Sonne
charging|lädt
discharging|entlädt
idle|ruht
usage|Verbrauch
import|Bezug
export|Einspeisung
balanced|ausgeglichen
at the meter|am Zähler
Energy flow between solar, battery, house and grid|Energiefluss zwischen Sonne, Akku, Haus und Netz
Today|Heute
Solar yield|Sonnenstrom
Yield|Ertrag
Battery charged|Akku geladen
Battery discharged|Akku entladen
Grid import|Netzbezug
Grid export|Einspeisung
More values|Weitere Werte
AC power|Wirkleistung
Total yield|Gesamtertrag
Power limit|Leistungsgrenze
Unlimited|Unbegrenzt
Limit {}|Grenze {}
Active power limitation active|Wirkleistungsbegrenzung aktiv
Running today|Laufzeit heute
Connections|Verbindungen
Control by Home Assistant and EVCC|Steuern durch Home Assistant und EVCC
Allowed|Erlaubt
Blocked|Gesperrt
Programs reading via Modbus|Programme, die über Modbus lesen
{} of 4 connections|{} von 4 Verbindungen
Sungrow iSolarCloud|Sungrow iSolarCloud
Not connected|Nicht verbunden
Custom readings|Eigene Messwerte
More readings can be added under System, Custom readings.|Weitere Messwerte lassen sich unter System, Eigene Messwerte anlegen.
Register profile not reachable.|Registerprofil nicht erreichbar.
Test running|Testbetrieb
Disabled|Deaktiviert
Who is in control?|Wer steuert gerade?
Inverter automatic mode|Automatik des Wechselrichters
Forced: charging|Vorgabe: Akku laden
Forced: discharging|Vorgabe: Akku entladen
Forced: battery on hold|Vorgabe: Akku angehalten
External EMS or VPP|Externe Steuerung
Unknown mode|Unbekannte Betriebsart
EVCC and Home Assistant can take over at any time while control is allowed under Access.|EVCC und Home Assistant können jederzeit übernehmen, solange das Steuern unter „Zugriff“ erlaubt ist.
Changes on this page also work when control by EVCC and Home Assistant is blocked. The web login is enough.|Änderungen auf dieser Seite wirken auch dann, wenn das Steuern durch EVCC und Home Assistant gesperrt ist. Die Anmeldung genügt.
State of charge|Ladestand
Operating mode|Betriebsart
The buttons only fill in the fields below. Nothing is written until you confirm.|Die Tasten füllen nur die Felder darunter aus. Geschrieben wird erst nach deiner Bestätigung.
Automatic|Automatik
Charge from grid|Aus dem Netz laden
Write these protection values?|Diese Schutzwerte schreiben?
These values protect the grid. Only the electrician may change them.|Diese Werte schützen das Netz. Nur der Elektriker darf sie ändern.
Rule broken:|Regel verletzt:
Rule not checked here (a value is not read; the dongle checks it):|Regel hier nicht geprüft, der Stick prüft sie:
Default|Standard
Range|Bereich
register range|technisch möglicher Bereich
not read|nicht gelesen
storage|Speicher
residential/string|Haus/String
ZS incremental|ZS inkrementell
Volt-Watt voltage breakpoint 1 (start of active-power reduction).|Spannungspunkt 1: Ab hier sinkt die Leistung.
Volt-Watt voltage breakpoint V1 (start of active-power reduction) (V).|Spannungspunkt V1: Ab hier sinkt die Leistung (V).
Copy|Kopieren
Copied ✓|Kopiert ✓
Copying failed|Kopieren fehlgeschlagen
Nothing to copy|Nichts zu kopieren
Hold battery|Akku anhalten
Hold battery: the battery neither charges nor discharges, not even from the sun.|Akku anhalten: Der Akku lädt und entlädt nicht, auch nicht mit Sonnenstrom.
Change the language?|Sprache wechseln?
Change language|Sprache wechseln
Changes on this page that are not saved yet are lost.|Noch nicht gespeicherte Änderungen auf dieser Seite gehen verloren.
Change the inverter?|Wechselrichter wechseln?
Change inverter|Wechselrichter wechseln
No connection to the stick. The states shown may be out of date.|Keine Verbindung zum Stick. Die angezeigten Zustände können veraltet sein.
No connection|Keine Verbindung
This page may not be available in safe mode.|Im abgesicherten Modus ist diese Seite möglicherweise nicht erreichbar.
The previous version is running again|Die vorherige Fassung läuft wieder
The new version did not start. Nothing else has changed.|Die andere Fassung ist nicht gestartet. Sonst hat sich nichts geändert.
The inverter reports a problem|Der Wechselrichter meldet ein Problem
The inverter is stopped|Der Wechselrichter ist angehalten
Battery limits|Grenzen des Akkus
Grid export and backup|Einspeisung und Notstrom
Power limit of the inverter|Leistungsgrenze des Wechselrichters
Rarely needed|Selten gebraucht
Changes are written after you confirm and are then read back.|Änderungen werden erst nach deiner Bestätigung geschrieben und danach zurückgelesen.
Review changes|Änderungen prüfen
No changes|Keine Änderungen
{} change(s) not written yet|{} Änderung(en) noch nicht geschrieben
Write these changes?|Diese Änderungen schreiben?
Write|Schreiben
Current value: {}|Aktuell: {}
Allowed: {} to {}|Erlaubt: {} bis {}
Please enter a value.|Bitte einen Wert eingeben.
Please enter a value from {} to {}.|Bitte einen Wert von {} bis {} eingeben.
The minimum must be below the maximum.|Das Minimum muss unter dem Maximum liegen.
The inverter will stop. Solar power and battery are then off.|Der Wechselrichter wird angehalten. Sonnenstrom und Akku stehen dann still.
Queued, waiting for the inverter…|Vorgemerkt, warte auf den Wechselrichter…
Confirmed by the inverter ✓|Vom Wechselrichter bestätigt ✓
Not confirmed yet. Please check the current value.|Noch nicht bestätigt. Bitte den aktuellen Wert prüfen.
Not written: {}|Nicht geschrieben: {}
Not written, because an earlier value failed or was not confirmed.|Nicht geschrieben, weil ein Wert davor fehlschlug oder nicht bestätigt wurde.
This inverter offers no control.|Dieser Wechselrichter lässt sich hier nicht steuern.
Backup mode (off-grid option)|Notstrombetrieb
Battery charging start power|Laden beginnt ab
Battery discharging start power|Entladen beginnt ab
Battery max charge power|Ladeleistung höchstens
Battery max discharge power|Entladeleistung höchstens
EMS mode|Betriebsart
Export power limit|Einspeisung höchstens
Export power limit mode|Einspeisung begrenzen
Battery forced charge/discharge command|Vorgabe für den Akku
Battery forced charge/discharge power|Leistung der Vorgabe
Start/stop|Wechselrichter ein/aus
Battery max SOC|Höchstens laden bis
Battery min SOC|Mindestens im Akku lassen
Power limitation adjustment|Leistungsgrenze in kW
Power limitation setting|Leistungsgrenze in Prozent
Power limitation switch|Leistung begrenzen
Reserved SOC for backup|Reserve für Notstrom
Self-consumption mode (default)|Eigenverbrauch (Standard)
Forced mode|Vorgabe
External EMS|Externe Steuerung (EMS)
VPP|Virtuelles Kraftwerk (VPP)
MicroGrid|Inselnetz
Stop (default)|Anhalten (Standard)
Forced charge|Laden
Forced discharge|Entladen
Enabled|Eingeschaltet
stopped|Angehalten
started|Gestartet
stop pending: {}|Wird angehalten: {}
start pending: {}|Startet: {}
start failed: {}|Start fehlgeschlagen: {}
output ramping|Leistung wird heruntergefahren
standby|Bereitschaft
starting|fährt hoch
time-out ({})|Zeit abgelaufen ({})
reconnection delay ({} s)|Wartezeit vor dem Zuschalten ({} s)
reconnection delay extended (grid trip {}/{})|Wartezeit verlängert (Netzfehler {}/{})
still stopped (key stop or rapid shutdown)|noch angehalten (Schalter oder Schnellabschaltung)
still stopped ({})|noch angehalten ({})
Find a reading|Messwert suchen
for example cell or temperature|zum Beispiel Zelle oder Temperatur
Nothing found. Try a shorter word.|Nichts gefunden. Versuch es mit einem kürzeren Wort.
Solar modules|Sonne
Cells and modules|Zellen und Module
Energy|Energiemengen
Grid and meter|Netz und Zähler
House and backup|Haus und Notstrom
Inverter|Wechselrichter
Device|Gerät
{} readings|{} Werte
{} · profile|{} · Profil
Loading devices…|Lade Geräte…
No devices found on the bus.|Keine Geräte am Bus gefunden.
Could not load the devices · {}|Geräte konnten nicht geladen werden · {}
Could not show the devices · {}|Anzeigefehler · {}
No live readings yet.|Noch keine Messwerte.
Readings not available · {}|Messwerte nicht verfügbar · {}
Technical details|Technische Angaben
Device information|Geräteinformationen
String inverter|String-Wechselrichter
Residential PV inverter|PV-Wechselrichter
Residential hybrid inverter|Hybrid-Wechselrichter
Meter|Zähler
Smart Meter|Stromzähler
Via inverter · address {}|Über Wechselrichter · Adresse {}
Sungrow logger|Sungrow-Logger
Charger|Wallbox
Energy Bridge|Energy Bridge
Type {}|Typ {}
{} · address {} · {}|{} · Adresse {} · {}
searching|Suche läuft
Index|Nummer
Device code|Gerätecode
Protocol|Protokoll
Protocol code|Protokollcode
Inverter type|Wechselrichtertyp
XML family|XML-Familie
Status|Status
sent|gesendet
received|empfangen
timeouts|ohne Antwort
loss|Verlust
data age|Alter der Daten
Protection and grid code|Netzschutz und Netzcode
Grid protection limits, read only here. To change them use |Grenzwerte des Netzschutzes, hier nur zum Lesen. Ändern unter\x20
Installation|Installation
Reading…|Lese…
Read incomplete.|Nicht alles gelesen.
Read error · {}|Lesefehler · {}
Country ({})|Land ({})
Grid code ({})|Netzcode ({})
Grid standard ({})|Netznorm ({})
Grid type ({})|Netzart ({})
Register ({})|Register ({})
Serial number|Seriennummer
Stack online|Akkuturm erreichbar
Firmware version|Softwarestand
Battery operating status|Betriebszustand
Battery voltage|Akkuspannung
Battery current|Akkustrom
Battery temperature|Akkutemperatur
Battery SOC|Ladestand
Battery SOH|Gesundheit des Akkus
Total battery charge|Geladen gesamt
Total battery discharge (BMS)|Entladen gesamt (Akku-Zähler)
Cell voltage max|Höchste Zellspannung
Cell voltage min|Niedrigste Zellspannung
Cell voltage max position (raw)|Höchste Zellspannung, Position (Rohwert)
Cell voltage min position (raw)|Niedrigste Zellspannung, Position (Rohwert)
Cell voltage max module|Höchste Zellspannung in Modul
Cell voltage max cell|Höchste Zellspannung in Zelle
Cell voltage min module|Niedrigste Zellspannung in Modul
Cell voltage min cell|Niedrigste Zellspannung in Zelle
Cell voltage spread|Abstand der Zellspannungen
Module temperature max|Höchste Modultemperatur
Module temperature min|Niedrigste Modultemperatur
Module temperature max position (raw)|Höchste Modultemperatur, Position (Rohwert)
Module temperature min position (raw)|Niedrigste Modultemperatur, Position (Rohwert)
Module temperature max module|Höchste Temperatur in Modul
Module temperature min module|Niedrigste Temperatur in Modul
Module {} cell voltage max|Modul {}, höchste Zellspannung
Module {} cell voltage min|Modul {}, niedrigste Zellspannung
Module {} cell type code|Modul {}, Zelltyp
Module {} SOC|Modul {}, Ladestand
Module {} manufacturing date|Modul {}, hergestellt am
Module {} date code|Modul {}, Datumscode
Pack {} serial number|Modul {}, Seriennummer
DC contactor status|Akkuschütz
Faulted modules (bitmap)|Gestörte Module (Bitmaske)
Cycle count|Ladezyklen
Discharge/charge ratio|Verhältnis Entladen zu Laden
Lifetime discharge throughput|Entladen seit Beginn
Lifetime charge throughput|Geladen seit Beginn
Internal resistance|Innenwiderstand
Deep discharge count|Tiefentladungen
Charging time under low-temperature alarm|Ladezeit bei Kältealarm
Time under low-temperature alarm|Zeit mit Kältealarm
Rated power|Nennleistung
Max. discharge power|Größte Entladeleistung
Rated capacity|Nennkapazität
BMS request flags|Anforderungen des Akkus (Bits)
Balancing status|Zellausgleich
Low-SOC rest calibration|Kalibrierung bei niedrigem Ladestand
Discharge cut-off SOC|Entladeschluss
Active faults|Aktive Störungen
Active fault codes|Codes der Störungen
First active fault|Erste Störung
Charging not allowed|Laden nicht erlaubt
Discharging not allowed|Entladen nicht erlaubt
Forced charge request|Akku fordert Laden an
Device type code|Gerätetyp-Code
Device model|Modell
Rated active power|Nennleistung
Output type|Anschluss
ARM software version|ARM-Softwarestand
DSP software version|DSP-Softwarestand
Daily yield|Ertrag heute
Monthly yield|Ertrag im Monat
Yearly yield|Ertrag im Jahr
Total on-grid operating time|Betriebszeit am Netz gesamt
Internal air temperature|Temperatur im Gerät
Total DC power|Leistung der Solarmodule
Total apparent power|Scheinleistung
AFCI fault count|Lichtbogenfehler
MPPT{} Voltage|Eingang {}, Spannung
MPPT{} Current|Eingang {}, Strom
MPPT{} Power|Eingang {}, Leistung
MPPT total power|Alle Eingänge, Leistung
String {} voltage|String {}, Spannung
String {} current|String {}, Strom
Line {} voltage|Spannung zwischen {}
{} (SG map)|{} (SG-Register)
{} (SH map)|{} (SH-Register)
{} (public map)|{} (öffentliches Register)
{} (raw)|{} (Rohwert)
Grid frequency (SG map, {} Hz)|Netzfrequenz (SG-Register, {} Hz)
Phase {} voltage|Phase {}, Spannung
Phase {} current|Phase {}, Strom
Phase {} active power|Phase {}, Leistung
Phase {} reactive power|Phase {}, Blindleistung
Phase {} apparent power|Phase {}, Scheinleistung
Phase {} power factor|Phase {}, Leistungsfaktor
Phase {} forward active energy|Phase {}, Bezug
Phase {} reverse active energy|Phase {}, Einspeisung
Total active power|Wirkleistung
Total reactive power|Blindleistung
Total power factor|Leistungsfaktor
Operating status|Betriebszustand
Transient state|Vorübergehender Zustand
Insulation impedance to ground|Isolationswiderstand
Daily running time|Laufzeit heute
Grid frequency|Netzfrequenz
Power limitation reason|Grund der Leistungsbegrenzung
Negative voltage to ground|Minuspol gegen Erde
Bus voltage|Zwischenkreisspannung
Meter reactive power|Zähler, Blindleistung
Meter grid frequency|Zähler, Netzfrequenz
Meter active power|Zähler, Leistung
Meter phase {} voltage|Zähler Phase {}, Spannung
Meter phase {} current|Zähler Phase {}, Strom
Meter phase {} active power|Zähler Phase {}, Leistung
Maximum apparent power|Größte Scheinleistung
Rated reactive power|Nennblindleistung
DRM state|Vorgabe des Netzbetreibers (DRM)
Reactive power mode|Blindleistungsregelung
Active power limit setpoint|Leistungsgrenze
Backup phase {} voltage|Notstrom Phase {}, Spannung
Backup phase {} current|Notstrom Phase {}, Strom
Backup phase {} power|Notstrom Phase {}, Leistung
Backup frequency|Notstrom, Frequenz
Backup power|Notstrom, Leistung
Inverter firmware version|Softwarestand Wechselrichter
Communication module firmware version|Softwarestand Stick
Battery firmware version|Softwarestand Akku
{}-to-ground voltage|{} gegen Erde
Export power|Einspeiseleistung
Load power|Verbrauch
Grid import power|Netzbezug
Grid export power|Einspeisung
Daily export energy|Eingespeist heute
Total export energy|Eingespeist gesamt
Daily import energy|Netzbezug heute
Total import energy|Netzbezug gesamt
Daily direct energy consumption|Direkt verbraucht heute
Total direct energy consumption|Direkt verbraucht gesamt
Battery type|Akkutyp
Battery capacity|Akkukapazität
Battery power|Akkuleistung
BMS max. charging current|Ladestrom höchstens (Akku)
BMS max. discharging current|Entladestrom höchstens (Akku)
BMS total discharge energy|Entladen gesamt (Akku-Zähler)
Daily PV yield|Sonnenstrom heute
Total PV yield|Sonnenstrom gesamt
Daily PV export energy|Sonnenstrom eingespeist heute
Total PV export energy|Sonnenstrom eingespeist gesamt
Daily battery charge from PV|Akku aus Sonne geladen heute
Total battery charge from PV|Akku aus Sonne geladen gesamt
Daily battery charge energy|Akku geladen heute
Total battery charge energy|Akku geladen gesamt
Daily battery discharge energy|Akku entladen heute
Total battery discharge energy|Akku entladen gesamt
Daily self-consumption rate|Eigenverbrauchsquote heute
Daily AC output energy|AC-Abgabe heute
Total AC output energy|AC-Abgabe gesamt
Daily AC input energy|AC-Aufnahme heute
Total AC input energy|AC-Aufnahme gesamt
Power flow status|Energiefluss (Bits)
Power flow|Energiefluss
Power factor|Leistungsfaktor
Active power|Wirkleistung
Reactive power|Blindleistung
Apparent power|Scheinleistung
Forward active energy (import)|Bezug gesamt
Reverse active energy (export)|Einspeisung gesamt
Forward reactive energy|Blindarbeit Bezug
Reverse reactive energy|Blindarbeit Einspeisung
Idle|Ruht
Standby|Bereitschaft
Running|Läuft
Fault|Störung
Shutdown|Abgeschaltet
Update|Update
Correction|Korrektur
Test|Test
Offline|Nicht erreichbar
No module|Kein Modul
Unreadable|Nicht lesbar
Balancing (capacity)|Ausgleich (Kapazität)
Balancing (voltage)|Ausgleich (Spannung)
Inactive|Nicht aktiv
Some modules calibrated|Einige Module kalibriert
All modules calibrated|Alle Module kalibriert
Reserved|Reserviert
Single-phase|Einphasig
Three-phase (3P4L)|Dreiphasig (mit Neutralleiter)
Three-phase (3P3L)|Dreiphasig (ohne Neutralleiter)
Stop|Stopp
Start|Start
Awaiting startup|Wartet auf Start
Emergency stop|Not-Halt
Initial standby|Erste Bereitschaft
Microgrid operation|Inselnetzbetrieb
Starting|Fährt hoch
Off-grid DC charging|Laden ohne Netz
Derating running|Läuft mit verringerter Leistung
Update failed|Update fehlgeschlagen
Running (maintain mode)|Läuft (Akku-Pflege)
Running (forced mode)|Läuft (Vorgabe)
Running (backup mode)|Läuft (Notstromreserve)
Running (off-grid)|Läuft (ohne Netz)
Uninitialized|Nicht eingerichtet
Key stop|Am Schalter angehalten
AFCI self-test shutdown|Lichtbogen-Selbsttest
Intelligent station building|Automatische Inbetriebnahme
Safe mode|Abgesicherter Modus
Open loop|Offener Regelkreis
Communication fault|Verbindungsfehler
Restarting|Startet neu
Running (external EMS)|Läuft (externe Steuerung)
Emergency charging|Notladung
Recovering from fault|Erholt sich von einer Störung
Dispatched running|Läuft mit Leistungsvorgabe
Running with alarm|Läuft mit Warnung
Standby (low PV)|Bereitschaft (zu wenig Sonne)
No power limitation|Keine Begrenzung
Temperature or microgrid derating|Wegen Temperatur oder Inselnetz verringert
Active power limitation|Leistung begrenzt
Grid undervoltage|Netzspannung zu niedrig
Grid overvoltage|Netzspannung zu hoch
Grid overfrequency|Netzfrequenz zu hoch
Grid underfrequency|Netzfrequenz zu niedrig
Power factor below 1|Leistungsfaktor unter 1
Optimizer overtemperature|Optimierer zu warm
Feed-in limitation (without meter)|Einspeisung begrenzt (ohne Zähler)
Feed-in limitation|Einspeisung begrenzt
Soft start|Sanftanlauf
PV input power limit|Eingangsleistung begrenzt
Ripple control|Rundsteuerung
Charging derating at low grid voltage|Laden verringert, Netzspannung niedrig
Reactive power regulation|Blindleistungsregelung
High PV voltage|Modulspannung hoch
High altitude|Große Höhe
Undertemperature|Zu kalt
Alarm|Warnung
Module temperature abnormal|Modultemperatur auffällig
Generation limit control|Erzeugung begrenzt
No DRM dispatching|Keine Vorgabe
Fixed Q(T)|Feste Blindleistung
Fixed power factor|Fester Leistungsfaktor
Q(U) (volt-var)|Q(U), abhängig von der Spannung
SVG mode|Nur Blindleistung (SVG)
Narada lead-acid|Narada Blei-Säure
Other lead-acid|Anderer Blei-Säure-Akku
No battery|Kein Akku
Other battery|Anderer Akku
Sungrow modular battery|Sungrow Modulakku
{} high-voltage Li-ion|{} Lithium, Hochvolt
{} Li-ion|{} Lithium
Country/region|Land
Country/region (str_pv map)|Land (str_pv-Register)
Grid standard|Netznorm
Grid type|Netzart
Power company|Netzbetreiber
Grid undervoltage recovery|Unterspannung, Rückkehr
Grid overvoltage recovery|Überspannung, Rückkehr
Grid overfrequency recovery|Überfrequenz, Rückkehr
Grid underfrequency recovery|Unterfrequenz, Rückkehr
Grid undervoltage level {} trip|Unterspannung Stufe {}, Abschaltung
Grid overvoltage level {} trip|Überspannung Stufe {}, Abschaltung
Grid underfrequency level {} trip|Unterfrequenz Stufe {}, Abschaltung
Grid overfrequency level {} trip|Überfrequenz Stufe {}, Abschaltung
Reconnect (fault recovery) time|Wartezeit nach Fehler
Reconnect frequency lower limit|Zuschalten, Frequenz mindestens
Reconnect frequency upper limit|Zuschalten, Frequenz höchstens
Reconnect voltage lower limit|Zuschalten, Spannung mindestens
Reconnect voltage upper limit|Zuschalten, Spannung höchstens
Volt-watt response|Leistung nach Spannung P(U)
Volt-watt {}|P(U) {}
Volt-var {}|Q(U) {}
{} (high word)|{} (oberes Wort)
Grid undervoltage level {} protection threshold|Unterspannung Stufe {}, Grenze
Grid undervoltage level {} protection delay|Unterspannung Stufe {}, Verzögerung
Grid overvoltage level {} protection threshold|Überspannung Stufe {}, Grenze
Grid overvoltage level {} protection delay|Überspannung Stufe {}, Verzögerung
Grid underfrequency level {} protection threshold|Unterfrequenz Stufe {}, Grenze
Grid underfrequency level {} protection delay|Unterfrequenz Stufe {}, Verzögerung
Grid overfrequency level {} protection threshold|Überfrequenz Stufe {}, Grenze
Grid overfrequency level {} protection delay|Überfrequenz Stufe {}, Verzögerung
Undervoltage level {} protection threshold|Unterspannung Stufe {}, Grenze
Undervoltage level {} protection delay|Unterspannung Stufe {}, Verzögerung
Overvoltage level {} protection threshold|Überspannung Stufe {}, Grenze
Overvoltage level {} protection delay|Überspannung Stufe {}, Verzögerung
Underfrequency level {} protection threshold|Unterfrequenz Stufe {}, Grenze
Underfrequency level {} protection delay|Unterfrequenz Stufe {}, Verzögerung
Overfrequency level {} protection threshold|Überfrequenz Stufe {}, Grenze
Overfrequency level {} protection delay|Überfrequenz Stufe {}, Verzögerung
Grid overvoltage recovery threshold|Überspannung, Rückkehrgrenze
Grid undervoltage recovery threshold|Unterspannung, Rückkehrgrenze
Grid overfrequency recovery threshold|Überfrequenz, Rückkehrgrenze
Grid underfrequency recovery threshold|Unterfrequenz, Rückkehrgrenze
Overvoltage protection recovery threshold|Überspannung, Rückkehrgrenze
Undervoltage protection recovery threshold|Unterspannung, Rückkehrgrenze
Overfrequency protection recovery threshold|Überfrequenz, Rückkehrgrenze
Underfrequency protection recovery threshold|Unterfrequenz, Rückkehrgrenze
Power ramp-up|Leistungsanstieg
Active power ramp-up|Leistungsanstieg
Active power ramp-up rate|Leistungsanstieg, Tempo
Active power ramp-down rate|Leistungsabsenkung, Tempo
Active power ramp rate control|Leistungsänderung begrenzen
Active power rising gradient|Anstieg der Leistung
10-min overvoltage protection|Überspannungsschutz, 10 Minuten
10-minute overvoltage protection|Überspannungsschutz 10 Minuten, Auslösewert
10-min overvoltage protection threshold|Überspannungsschutz 10 Minuten, Grenze
10-min overvoltage recovery threshold|Überspannungsschutz 10 Minuten, Rückkehrgrenze
Grid reconnection time|Wartezeit bis zum Zuschalten
Enable HV derating (charging)|Laden bei hoher Spannung verringern
Inflection point voltage {}|Knickpunkt {}, Spannung
{} Ref.|{} Sollwert
Recovery time from fault|Wartezeit nach Fehler
Protection level|Schutzstufen
Reactive power regulation mode|Art der Blindleistungsregelung
PF|Leistungsfaktor
Pf|Leistungsfaktor
Reactive power ratio|Blindleistungsanteil
DRM|Vorgabe des Netzbetreibers (DRM)
Active power regulation at grid overvoltage|Leistung bei Überspannung verringern
Active power regulation at grid undervoltage|Leistung bei Unterspannung regeln
Underfrequency uprating|Mehrleistung bei Unterfrequenz
Reactive power response|Blindleistung, verzögerte Reaktion
Reactive power response time|Blindleistung, Reaktionszeit
Protection threshold|Schutzgrenze
Single/multi protection|Ein- oder mehrstufiger Schutz
Overfrequency derating|Weniger Leistung bei Überfrequenz
Overfrequency derating recovery threshold|Überfrequenz-Absenkung, Rückkehrgrenze
Overfrequency derating curve|Überfrequenz-Absenkung, Kennlinie
Overfrequency derating delay|Überfrequenz-Absenkung, Verzögerung
Recovery waiting time after overfrequency derating|Überfrequenz-Absenkung, Wartezeit danach
Active power recovery rate after overfrequency derating|Überfrequenz-Absenkung, Anstieg danach
Active power decrease rate during overfrequency derating|Überfrequenz-Absenkung, Tempo
Underfrequency uprating recovery frequency|Unterfrequenz-Anhebung, Rückkehrgrenze
Underfrequency uprating curve|Unterfrequenz-Anhebung, Kennlinie
Underfrequency uprating delay|Unterfrequenz-Anhebung, Verzögerung
Active power increase rate during underfrequency uprating|Unterfrequenz-Anhebung, Tempo
Recovery waiting time after underfrequency uprating|Unterfrequenz-Anhebung, Wartezeit danach
Active power recovery rate after underfrequency uprating|Unterfrequenz-Anhebung, Rückkehrtempo
Reference power of underfrequency uprating|Unterfrequenz-Anhebung, Bezugsleistung
Grid voltage rise suppression|Spannungsanstieg im Netz begrenzen
Recovery threshold|Rückkehrgrenze
Automatic fault recovery|Selbstständig neu starten nach Fehler
LVRT|Netzstützung bei Unterspannung (LVRT)
HVRT|Netzstützung bei Überspannung (HVRT)
Speed control|Tempo begrenzen
Grid testing before connection|Netzprüfung vor dem Zuschalten
Grid connection frequency lower limit|Zuschalten, Frequenz mindestens
Grid connection frequency upper limit|Zuschalten, Frequenz höchstens
Grid connection voltage lower limit|Zuschalten, Spannung mindestens
Grid connection voltage upper limit|Zuschalten, Spannung höchstens
Grid connection testing duration|Dauer der Netzprüfung
{} protection level|{} Schutzstufe
{} grid unbalance support|{} Stützung bei Schieflast
{} zero power mode|{} Nullleistung
LVRT voltage {}|LVRT Spannung {}
LVRT time {}|LVRT Zeit {}
HVRT voltage {}|HVRT Spannung {}
HVRT time {}|HVRT Zeit {}
Active power soft start after fault|Sanftanlauf nach Fehler
Active power soft start time after fault|Sanftanlauf nach Fehler, Dauer
Grid overvoltage derating time|Absenkung bei Überspannung, Dauer
Grid undervoltage uprating time|Anhebung bei Unterspannung, Dauer
Q(U) curve|Q(U)-Kennlinie
QU_EnableMode|Q(U), Freigabe
Single stage|Einstufig
Multiple level|Mehrstufig
Curve {}|Kennlinie {}
Yes, limited by PF|Ja, begrenzt durch Leistungsfaktor
Rated Power|Nennleistung
Maximum power|Höchstleistung
Real-time power|Momentanleistung
Germany|Deutschland
Austria|Österreich
Australia|Australien
Belgium|Belgien
Brazil|Brasilien
Denmark|Dänemark
France|Frankreich
Italy|Italien
Spain|Spanien
Netherlands|Niederlande
Luxembourg|Luxemburg
Poland|Polen
Sweden|Schweden
Finland|Finnland
Ireland|Irland
Hungary|Ungarn
Romania|Rumänien
Czech Republic|Tschechien
United Kingdom|Vereinigtes Königreich
United States|USA
Germany(DE) VDE|Deutschland (VDE)
Others ({})|Andere ({})
Write access|Wer darf steuern?
Inverter writes enabled|Steuern durch Home Assistant und EVCC
On: Home Assistant and EVCC may control the inverter. Off: both keep reading but cannot change anything. The setting survives a restart.|Ein: Home Assistant und EVCC dürfen den Wechselrichter steuern. Aus: Beide lesen weiter mit, können aber nichts verstellen. Die Einstellung bleibt nach einem Neustart erhalten.
MQTT can never write. This page may control regardless of the switch once you are logged in.|MQTT darf nie schreiben. Diese Seite darf nach der Anmeldung unabhängig vom Schalter steuern.
Inverter writes ok|Erfolgreich geschrieben seit dem Start
Inverter writes failed|Fehlgeschlagen seit dem Start
Inverter last write|Zuletzt geschrieben
Local access|Zugriff im Heimnetz
Modbus-TCP server|Modbus-Zugang
Home Assistant and EVCC read through this. Only devices in your home network may read, at most 4 connections at once.|Darüber lesen Home Assistant und EVCC. Nur Geräte im Heimnetz dürfen lesen, höchstens 4 Verbindungen gleichzeitig.
Modbus-TCP clients|Verbindungen gerade
Modbus-TCP requests|Anfragen seit dem Start
Modbus-TCP errors|Anfragen mit Fehlerantwort
MQTT connected|MQTT verbunden
Data for the Sungrow app|Daten für die Sungrow-App
Cloud uplink|Daten an Sungrow senden
Without this connection the Sungrow app shows no new readings.|Ohne diese Verbindung zeigt die Sungrow-App keine neuen Werte.
Cloud writes|Steuern durch die Sungrow-Cloud
Off: read only. Sungrow receives readings but cannot change the inverter. Clock, sending interval and cloud server of the stick can still be set by the cloud.|Aus: nur lesen. Sungrow bekommt Messwerte, kann den Wechselrichter aber nicht verstellen. Uhrzeit, Sendeabstand und Cloud-Server des Sticks kann die Cloud weiterhin einstellen.
Connected, read only|Verbunden, nur lesen
Connected, may control|Verbunden, darf steuern
Sungrow can change inverter settings.|Sungrow kann Einstellungen am Wechselrichter ändern.
Sungrow receives readings but cannot change the inverter.|Sungrow bekommt Messwerte, kann den Wechselrichter aber nicht verstellen.
Cloud connected|Verbunden mit iSolarCloud
Cloud publish count|Gesendete Datenpakete
Cloud last publish|Zuletzt gesendet
Cloud last error|Letzter Fehler
Cloud last command|Letzter Befehl
Cloud last control command|Letzter Steuerbefehl
Cloud broker|Server
Turn this off?|Ausschalten?
Turn this on?|Einschalten?
Turn off|Ausschalten
Turn on|Einschalten
EVCC can then no longer charge or hold the battery. Home Assistant cannot control the inverter either.|EVCC kann den Akku dann nicht mehr laden oder sperren. Auch Home Assistant kann den Wechselrichter nicht mehr steuern.
Home Assistant and EVCC may then control the inverter.|Home Assistant und EVCC dürfen dann den Wechselrichter steuern.
Home Assistant and EVCC then get no readings from the inverter.|Home Assistant und EVCC bekommen dann keine Werte mehr vom Wechselrichter.
The Sungrow app then gets no new readings.|Die Sungrow-App bekommt dann keine neuen Werte mehr.
Sungrow could then change inverter settings through the cloud.|Sungrow könnte dann über die Cloud Einstellungen am Wechselrichter ändern.
Switching…|Wird umgeschaltet…
Done ✓|Erledigt ✓
Failed: {}|Fehlgeschlagen: {}
Stick|Stick
Restart|Neu starten
Takes about 15 seconds. The inverter keeps running.|Dauert etwa 15 Sekunden. Der Wechselrichter läuft weiter.
RS485 rescan|Angeschlossene Geräte neu suchen
Search|Suchen
After changes to the wiring: looks for inverter, meter and battery again.|Nach Änderungen an der Verkabelung: sucht Wechselrichter, Zähler und Akku erneut.
Uptime|Läuft seit
Last reset|Letzter Neustart
Reset reason|Grund
IP address|IP-Adresse
WiNet hardware|Hardware
Restart the stick?|Stick neu starten?
Home Assistant and EVCC get no readings for about 15 seconds. The inverter keeps running.|Home Assistant und EVCC bekommen etwa 15 Sekunden keine Werte. Der Wechselrichter läuft weiter.
The stick is restarting|Stick startet neu
Command accepted…|Befehl angenommen…
The stick is booting…|Stick fährt hoch…
This page reconnects by itself.|Diese Seite verbindet sich von selbst wieder.
Back online|Wieder da
The stick answers again after {} seconds.|Der Stick antwortet nach {} Sekunden wieder.
No restart noticed|Kein Neustart erkannt
The stick answered all the time. Please try again.|Der Stick hat durchgehend geantwortet. Bitte noch einmal versuchen.
The stick does not answer yet|Der Stick antwortet noch nicht
No answer for {} seconds. Please check power and network, then reload this page.|Seit {} Sekunden keine Antwort. Bitte Strom und Netzwerk prüfen und die Seite dann neu laden.
Restart (safe mode)|Abgesicherter Neustart
Only for recovery: starts without readings, Modbus and cloud. The next normal restart ends it.|Nur zur Rettung: startet ohne Messwerte, Modbus und Cloud. Der nächste normale Neustart beendet das.
Home Assistant and EVCC get no readings until the next normal restart.|Home Assistant und EVCC bekommen bis zum nächsten normalen Neustart keine Werte.
Recovery and developer tools|Rettung und Entwicklerwerkzeuge
Dump identity file|Identitätsdatei ins Protokoll schreiben
List ext flash files|Dateien im Speicher auflisten
Run|Ausführen
The result appears in the log.|Das Ergebnis steht im Protokoll.
Usage reporting|Nutzungsberichte an den Entwickler
Sends an anonymous daily report and crash reports to the developer of Rewired-S.|Sendet täglich einen anonymen Bericht und Absturzberichte an den Entwickler von Rewired-S.
Software|Software
Two versions are stored on the stick: the running one and one to fall back to.|Auf dem Stick liegen zwei Fassungen: die laufende und eine zum Zurückwechseln.
Running now|Läuft gerade
Also stored|Liegt bereit
Switch to the other version|Zur anderen Fassung wechseln
Check an update file|Update-Datei prüfen
Compares the checksum in this browser. Nothing is installed.|Vergleicht die Prüfsumme im Browser. Es wird nichts installiert.
Custom software {}|Eigene Software {}
Sungrow original {}|Original von Sungrow {}
none|keine
no valid software|keine gültige Software
Location in memory: {}|Speicherplatz: {}
Network fallback: {}.|Netzwerk-Rückfall: {}.
Switch the software?|Software wechseln?
The stick restarts into: {}|Der Stick startet dann mit: {}
With the Sungrow original this page, MQTT and Modbus settings disappear. The Sungrow page then answers under https. Coming back requires a new update.|Mit dem Original von Sungrow verschwinden diese Seite, MQTT und die Modbus-Einstellungen. Die Sungrow-Seite ist dann unter https erreichbar. Zurück geht es nur mit einem neuen Update.
Switch|Wechseln
The other version is starting|Die andere Fassung startet
The browser may warn about the certificate of the Sungrow page. That is normal for this stick.|Der Browser warnt eventuell vor dem Zertifikat der Sungrow-Seite. Das ist bei diesem Stick normal.
The Sungrow page then opens by itself.|Die Sungrow-Seite öffnet sich dann von selbst.
The Sungrow original is starting. Its page opens in {} seconds.|Das Sungrow-Original startet. Die Seite öffnet sich in {} Sekunden.
Open now|Jetzt öffnen
The Sungrow original did not start in time. The stick tries again by itself ({} attempts left).|Das Sungrow-Original ist nicht rechtzeitig gestartet. Der Stick versucht es von selbst noch einmal (noch {} Versuche).
The Sungrow original did not start this time. Nothing has changed, please try again.|Das Sungrow-Original ist diesmal nicht gestartet. Es hat sich nichts geändert, bitte noch einmal versuchen.
This flash layout has no other OTA slot.|Es gibt keinen zweiten Speicherplatz.
The other slot holds no bootable image.|Dort liegt keine startbare Software.
The other slot holds the stock Sungrow app: booting it is the way back to stock.|Das ist der Rückweg zur Original-Software.
The other slot holds another Rewired-S build.|Dort liegt eine andere eigene Fassung.
The other slot holds another Rewired-S build ({}).|Dort liegt eine andere eigene Fassung ({}).
Back up settings|Einstellungen sichern
Contains the MQTT connection with user name, cloud version, cloud uplink, Modbus access and custom readings. Passwords, keys, write access, software, network and inverter settings are left out.|Enthält MQTT-Verbindung samt Benutzername, Cloud-Version, Cloud-Verbindung, Modbus-Zugang und eigene Messwerte. Passwörter, Schlüssel, Schreibzugriff, Software, Netzwerk- und Wechselrichtereinstellungen fehlen.
Save file|Datei speichern
Load file|Datei laden
The current settings were saved to a file.|Die aktuellen Einstellungen liegen jetzt in einer Datei.
Waiting for {}|Warte auf {}
Settings unavailable|Einstellungen nicht verfügbar
Wait for the register test to end before saving.|Zum Sichern das Ende des Registertests abwarten.
File too large|Datei zu groß
File too large.|Datei zu groß.
Apply registers|Register übernehmen
Replace the active registers including Modbus aliases?|Aktive Register samt Modbus-Aliassen ersetzen?
Replace|Ersetzen
Registers restored.|Register wiederhergestellt.
Register profile|Registerprofil
Empty|Leer
Fill in the forms|Formulare ausfüllen
MQTT and cloud version|MQTT und Cloud-Version
The values are filled in under Access. Check them and save there.|Die Werte werden unter „Zugriff“ eingetragen. Dort prüfen und speichern.
Restored from a file, not saved yet. Please check and save.|Aus einer Datei geladen, noch nicht gespeichert. Bitte prüfen und speichern.
{} already matches.|{} ist schon so eingestellt.
Preview, nothing changed yet.|Vorschau, noch nichts geändert.
Not a valid settings file. Nothing was changed.|Keine gültige Einstellungsdatei. Es wurde nichts geändert.
For experts|Für Fachleute
You do not need these pages day to day.|Im Alltag brauchst du diese Seiten nicht.
Solar module curve, grid waveform, stored faults|Kennlinie der Solarmodule, Netzkurve, gespeicherte Störungen
Recordings|Aufzeichnungen
Log|Protokoll
Connections and system messages|Verbindungen und Systemmeldungen
Read more registers and calculate values|Weitere Register auslesen und Werte berechnen
Grid code setup|Netzcode einrichten
Country and grid standard, for the electrician only|Land und Netznorm, nur für den Elektriker
Protection settings|Schutzeinstellungen
Single protection values, for the electrician only|Einzelne Schutzwerte, nur für den Elektriker
Diagnostics|Diagnose
Diagnostic values|Diagnosewerte
Raw battery values|Rohwerte des Akkus
Other|Sonstiges
Diagnostics report|Diagnosebericht
Send the report to the developer or download it as a file.|Den Bericht an den Entwickler senden oder als Datei herunterladen.
Send diagnostics|Bericht senden
Download report|Bericht herunterladen
Report contents|Inhalt des Berichts
Send|Senden
Automatic reporting is off in this dongle's configuration; sending is manual only.|Automatische Berichte sind abgeschaltet. Gesendet wird nur von Hand.
Diagnostics upload is not configured in this build.|Senden ist in dieser Fassung nicht eingerichtet.
Sending…|Wird gesendet…
Sent. Reference {}: quote it in a bug report.|Gesendet. Kennung {}, bitte im Fehlerbericht angeben.
Not sent: {}.|Nicht gesendet: {}.
upload failed|Übertragung fehlgeschlagen
the build and board|Fassung und Hardware
the detected devices and their register map|erkannte Geräte und ihre Register
feature state (cloud, MQTT, Modbus-TCP, writes)|Zustand von Cloud, MQTT, Modbus und Schreibzugriff
memory use|Speicherbelegung
the reset journal|Liste der Neustarts
the recent log tail|die letzten Protokollzeilen
Serial numbers, the Wi-Fi name and network addresses are replaced before the report leaves the dongle.|Seriennummern, WLAN-Name und Netzwerkadressen werden vorher ersetzt.
Ext flash mounted|Zusatzspeicher bereit
Ext flash chip|Zusatzspeicher
Identity valid|Identitätsdatei gültig
Identity source|Quelle der Identität
Button|Taste am Stick
PSRAM size|Arbeitsspeicher
ESPHome version|ESPHome-Fassung
WiFi signal|WLAN-Signal
Heap free|Freier Speicher
BCU {} Roh-U32|Akku-Rohwert {}
BMS {}|Akku: {}
SBH probe {}|Testabfrage {}
battery soc|Ladestand
battery soh|Gesundheit
battery temperature|Temperatur
battery voltage|Spannung
battery current|Strom
module temperature min|niedrigste Modultemperatur
module temperature max|höchste Modultemperatur
cell voltage min|niedrigste Zellspannung
cell voltage max|höchste Zellspannung
cell voltage spread|Abstand der Zellspannungen
module {} cell voltage min|Modul {}, niedrigste Zellspannung
module {} cell voltage max|Modul {}, höchste Zellspannung
Web login|Anmeldung an dieser Seite
These credentials apply to this page. To reset them hold the button on the stick for 30 seconds.|Diese Zugangsdaten gelten für diese Seite. Zum Zurücksetzen die Taste am Stick 30 Sekunden gedrückt halten.
The default login (admin / rewired-s) is active. Anyone who knows it can control the inverter in your network. Please set your own.|Der Standardzugang (admin / rewired-s) ist aktiv. Wer ihn kennt, kann den Wechselrichter im Heimnetz steuern. Bitte eigene Zugangsdaten festlegen.
User name|Benutzername
Password|Passwort
New password|Neues Passwort
Repeat new password|Neues Passwort wiederholen
Current password|Aktuelles Passwort
8–63 characters without a colon|8 bis 63 Zeichen ohne Doppelpunkt
Change login|Zugangsdaten ändern
Saving…|Wird gespeichert…
Saved.|Gespeichert.
Login changed. Your browser will ask for the new one on the next request.|Zugangsdaten geändert. Der Browser fragt gleich nach den neuen.
Enter the current password.|Bitte das aktuelle Passwort eingeben.
Username: 1–31 characters.|Benutzername: 1 bis 31 Zeichen.
Username: letters, digits and punctuation, no ':'.|Benutzername: Buchstaben, Ziffern und Satzzeichen, kein Doppelpunkt.
Username must not start or end with a space.|Der Benutzername darf nicht mit einem Leerzeichen beginnen oder enden.
Password: 8–63 characters.|Passwort: 8 bis 63 Zeichen.
Password: printable characters, no ':'.|Passwort: druckbare Zeichen, kein Doppelpunkt.
The two passwords differ.|Die beiden Passwörter sind verschieden.
MQTT to Home Assistant|MQTT zu Home Assistant
An additional route for the readings. Not needed when Home Assistant already reads through Modbus or ESPHome.|Ein zusätzlicher Weg für die Messwerte. Nicht nötig, wenn Home Assistant schon über Modbus oder ESPHome liest.
Broker address|Adresse des MQTT-Servers
Leave empty to turn MQTT off|Leer lassen schaltet MQTT aus
Port|Port
Leave empty to keep the stored password.|Leer lassen behält das gespeicherte Passwort.
Delete|Löschen
Discovery prefix|Discovery-Präfix
Encryption|Verschlüsselung
Encrypt with TLS (usually port 8883)|Mit TLS verschlüsseln (meist Port 8883)
Keep stored password|Gespeichertes Passwort behalten
No password stored|Kein Passwort gespeichert
unchanged|unverändert
192.0.2.20 or broker.lan|192.0.2.20 oder broker.lan
The broker is set in this dongle's configuration (secrets.yaml); change it there and rebuild.|Der Server steht fest in der Firmware und lässt sich hier nicht ändern.
Runtime MQTT settings are not part of this build.|MQTT lässt sich in dieser Fassung nicht einstellen.
Re-enter the password or explicitly clear it for an imported broker.|Bitte das Passwort neu eingeben oder „Löschen“ ankreuzen.
not in this build|nicht enthalten
off — no broker set|Aus
connected|Verbunden
not connected: {}|Nicht verbunden: {}
connecting…|Verbinde…
Host: 127 characters at most.|Adresse: höchstens 127 Zeichen.
Host: a host name or IP address, no spaces.|Adresse: Name oder IP-Adresse ohne Leerzeichen.
Host: a name or address, not a URL.|Adresse: nur Name oder IP-Adresse, ohne „://“.
Port: 1–65535.|Port: 1 bis 65535.
Username: 63 characters at most.|Benutzername: höchstens 63 Zeichen.
Password: 127 characters at most.|Passwort: höchstens 127 Zeichen.
Password: printable characters only.|Passwort: nur druckbare Zeichen.
Discovery prefix: 31 characters at most.|Discovery-Präfix: höchstens 31 Zeichen.
Discovery prefix: letters, digits, '_', '-' and '/'.|Discovery-Präfix: Buchstaben, Ziffern, „_“, „-“ und „/“.
Discovery prefix must not start or end with '/'.|Discovery-Präfix darf nicht mit „/“ beginnen oder enden.
Reported software version|Gemeldeter Softwarestand
Sungrow is told this version, so the system looks unchanged there. Normally there is nothing to do here.|Diesen Stand bekommt Sungrow gemeldet, damit die Anlage dort unverändert aussieht. Im Normalfall gibt es hier nichts zu tun.
Reported version|Gemeldet wird
Found in the Sungrow original|Im Original gefunden
Use found version|Gefundene verwenden
Use default|Standard verwenden
Own version|Eigene Angabe
Like WINET-SV300.001.03.P024. Leave empty to reset.|Zum Beispiel WINET-SV300.001.03.P024. Leer lassen setzt zurück.
Apply|Übernehmen
Now reporting {}.|Gemeldet wird jetzt {}.
Expected a stock version such as WINET-SV200.001.00.P046.|Erwartet wird ein Original-Stand wie WINET-SV200.001.00.P046.
Not available in this build.|In dieser Fassung nicht enthalten.
{} (set here)|{} (hier eingestellt)
{} (set in the configuration)|{} (fest in der Firmware)
{} (read from the stock image in the other slot)|{} (aus dem Original gelesen)
{} (the built-in default for this board)|{} (Standard)
Queued|Vorgemerkt
Writes disabled|Schreiben ist gesperrt
Not allowed|Nicht erlaubt
Value out of range|Wert außerhalb des erlaubten Bereichs
Device offline|Gerät nicht erreichbar
Busy — retry|Gerade beschäftigt, bitte noch einmal
Invalid request|Ungültige Anfrage
Confirmation needed|Bestätigung fehlt
Preview expired — preview again|Vorschau abgelaufen, bitte neu laden
Writes not available|Schreiben nicht verfügbar
Set in the configuration|Fest in der Firmware
Current password is wrong|Aktuelles Passwort ist falsch
Passwords differ|Passwörter sind verschieden
Could not store|Speichern fehlgeschlagen
Not armed|Nicht freigegeben
No other slot|Kein zweiter Speicherplatz
No valid image in the other slot|Dort liegt keine gültige Software
Boot record not written|Wechsel nicht gespeichert
Value out of range: {}|Wert außerhalb des erlaubten Bereichs: {}
Not allowed: {}|Nicht erlaubt: {}
Failed to fetch|Keine Verbindung zum Stick
Software file|Update-Datei
Installing works only from the Sungrow original, through its own update page. This keeps the way back open.|Installiert wird nur aus dem Original von Sungrow heraus, über dessen Update-Seite. So bleibt der Rückweg erhalten.
Pause|Anhalten
Continue|Fortsetzen
Clear|Leeren
Scroll automatically|Automatisch mitlaufen
System messages, live|Systemmeldungen, live
Messages appear while this page is open. The Modbus history is kept until the next restart.|Meldungen erscheinen, solange diese Seite offen ist. Der Modbus-Verlauf bleibt bis zum nächsten Neustart.
Live device log|Live-Protokoll
Number of events|Anzahl Ereignisse
Event, client, FC …|Ereignis, Client, FC …
Filter history|Verlauf filtern
Modbus events|Modbus-Ereignisse
Modbus connections|Modbus-Verbindungen
Loading history…|Lade Verlauf…
Save selection as file|Auswahl als Datei speichern
History not available|Verlauf nicht verfügbar
{} / {} events · {} overwritten|{} / {} Ereignisse · {} überschrieben
Captures|Aufzeichnungen
Ask the inverter for an I-V curve of its PV strings, a recording of the grid waveform or its stored fault recordings, then view them here or download the raw file for analysis. Captures are kept until the dongle restarts.|Hier misst der Wechselrichter die Kennlinie der Solarmodule, zeichnet die Netzkurve auf oder gibt gespeicherte Störungen aus. Die Dateien bleiben bis zum nächsten Neustart des Sticks erhalten.
Captures are not part of this firmware build.|Aufzeichnungen sind in dieser Fassung nicht enthalten.
I-V scan|Kennlinie der Solarmodule
Grid waveform|Netzkurve
Grid waveform ({})|Netzkurve ({})
Fault recordings|Gespeicherte Störungen
Fault recordings ({} record)|Gespeicherte Störungen ({})
Fault recordings ({} records)|Gespeicherte Störungen ({})
Exports the inverter's stored fault recordings (the newest 10, one per trip). Nothing new is recorded; the inverter copies its store first, and its readings freeze while it does (about 20 s per record).|Gibt die zehn neuesten gespeicherten Störungen aus. Es wird nichts neu aufgezeichnet. Die Messwerte stehen dabei still, etwa 20 Sekunden je Störung.
Polling pauses for the file transfer (a few seconds; longer for a large grid recording).|Während der Übertragung gibt es einige Sekunden keine neuen Messwerte.
time unknown|Zeit unbekannt
: scanning · {} s of about {} s|: misst · {} s von etwa {} s
(estimated from the number of PV inputs; the inverter does not report which input it is on)|(geschätzt nach der Zahl der Eingänge)
{} · inverter reports code {}|{} · Wechselrichter meldet Code {}
Run I-V scan…|Kennlinie messen…
Record grid waveform…|Netzkurve aufzeichnen…
Export fault recordings…|Störungen ausgeben…
The inverter sweeps each PV input from the operating point down to 50 V, about 30 s per input. PV output dips while it runs.|Der Wechselrichter fährt jeden Eingang bis auf 50 V herunter, etwa 30 Sekunden je Eingang. Die Solarleistung sinkt solange.
This inverter does not report I-V scan support.|Dieser Wechselrichter bietet das nicht an.
The inverter records the grid waveform (the cycle count is passed to it as is). Values freeze for a few seconds while it copies the recording.|Der Wechselrichter zeichnet die Netzkurve auf. Die Messwerte stehen dabei einige Sekunden still.
Cycles|Netzperioden
{} (device {})|{} (Gerät {})
{} (device {}), offline|{} (Gerät {}), nicht erreichbar
Run an I-V scan|Kennlinie der Solarmodule messen?
The inverter interrupts normal MPPT and sweeps every PV input from the operating point down to 50 V. Output drops while it scans (about {} s).|Der Wechselrichter unterbricht den normalen Betrieb und fährt jeden Eingang bis auf 50 V herunter. Die Solarleistung sinkt solange (etwa {} s).
Start scan|Messung starten
Record the grid waveform|Netzkurve aufzeichnen?
The inverter records {} cycle(s) of the grid waveform and copies it to its flash.|Der Wechselrichter zeichnet {} Netzperiode(n) auf und speichert sie.
Start recording|Aufzeichnung starten
Export the fault recordings|Gespeicherte Störungen ausgeben?
Start export|Ausgabe starten
Starting…|Startet…
Started.|Gestartet.
Refused: {}|Abgelehnt: {}
No captures yet.|Noch keine Aufzeichnungen.
Results|Ergebnisse
Open the waveform viewer|Netzkurven ansehen
Open the I-V viewer|Kennlinien ansehen
Capture|Aufzeichnung
Started|Begonnen
Result|Ergebnis
Size|Größe
Took|Dauer
Download|Herunterladen
file|Datei
metadata|Zusatzdaten
view|ansehen
ok|in Ordnung
Waveforms|Netzkurven
Loading recordings…|Lade Aufzeichnungen…
Could not list the recordings: {}|Aufzeichnungen nicht lesbar: {}
No grid or fault recordings on the dongle|Keine Netzkurven oder Störungen auf dem Stick
Record the grid waveform or export the fault recordings on the Recordings page. Recordings stay on the dongle until it restarts.|Unter „Aufzeichnungen“ kannst du eine Netzkurve aufnehmen oder gespeicherte Störungen ausgeben. Sie bleiben bis zum nächsten Neustart erhalten.
Go to Recordings|Zu den Aufzeichnungen
Could not load recording {}: {}|Aufzeichnung {} nicht lesbar: {}
Grid recordings|Netzkurven
Record|Aufzeichnung
Fault record {} of {}|Störung {} von {}
Fault record {} of {} · slot {} · inverter clock|Störung {} von {} · Platz {} · Uhr des Wechselrichters
Slot {} of 10 · inverter clock|Platz {} von 10 · Uhr des Wechselrichters
Code {}|Code {}
{} cycles|{} Netzperioden
{} cycle|{} Netzperiode
{} cycles · {}|{} Netzperioden · {}
{} cycle · {}|{} Netzperiode · {}
Previous recording in the list ( [ )|Vorherige Aufzeichnung ( [ )
Next recording in the list ( ] )|Nächste Aufzeichnung ( ] )
‹ Previous|‹ Zurück
Next ›|Weiter ›
Zoom out|Verkleinern
Source|Quelle
Fault recording|Gespeicherte Störung
Requested recording|Eigene Aufzeichnung
Cycle setting|Netzperioden
Sample rate|Abtastrate
Window|Zeitraum
Channels|Kanäle
Download file|Datei herunterladen
Metadata|Zusatzdaten
Drag across a trace to zoom · double-click to zoom out · ← → move the cursor|Ziehen vergrößert · Doppelklick verkleinert · ← → bewegen die Markierung
Waveforms. Arrow keys move the cursor, plus and minus zoom, Escape zooms out.|Kurven. Pfeiltasten bewegen die Markierung, Plus und Minus vergrößern und verkleinern, Escape zeigt alles.
Status word {} bit {}|Statuswort {} Bit {}
No fault bits set at the trigger|Beim Auslösen war keine Störung gesetzt
Status at the trigger|Zustand beim Auslösen
Status words 0-3 {} · transient 26-27 {}|Statuswörter 0-3 {} · vorübergehend 26-27 {}
Show or hide {}|{} ein- oder ausblenden
rms {}|Effektivwert {}
ripple {} p-p|Welligkeit {} (Spitze-Spitze)
Cursor|Markierung
· sample {} of {}|· Messpunkt {} von {}
Point at a trace to read every channel at that moment|Auf eine Kurve zeigen, um alle Kanäle abzulesen
Channel {}|Kanal {}
Channel|Kanal
{} to {}|{} bis {}
Other channels|Andere Kanäle
Raw counts. A name with ? is read from the waveform's shape, not matched to an inverter value|Rohwerte. Namen mit ? sind aus der Kurvenform geschlossen
All channels as a table|Alle Kanäle als Tabelle
Ch|Kanal
Signal|Messwert
Min|Kleinster
Max|Größter
Mean|Mittel
AC rms|Effektivwert
Frequency|Frequenz
Grid voltage|Netzspannung
cos(output angle)|Kosinus des Ausgangswinkels
Active-power limit|Leistungsgrenze
Inverter output voltage|Ausgangsspannung
Inverter current|Ausgangsstrom
Current reference template|Sollkurve Strom
PWM compare|PWM-Vergleichswert
PV{} voltage|Eingang {}, Spannung
PV{} current|Eingang {}, Strom
Control mode|Regelart
Control state|Regelzustand
Battery converter enable|Akkuwandler, Freigabe
Battery converter mode|Akkuwandler, Betriebsart
DC bus|Zwischenkreis
Bus upper half|Zwischenkreis, obere Hälfte
Bus lower half|Zwischenkreis, untere Hälfte
Bus halves|Hälften des Zwischenkreises
Backup port current|Strom am Notstromausgang
Leakage current|Fehlerstrom
Output phase angle|Phasenwinkel Ausgang
Grid phase angle|Phasenwinkel Netz
Phase angles|Phasenwinkel
AC voltage|Wechselspannung
AC current|Wechselstrom
The grid, and the inverter's own output on its side of the grid relay|Netz und Ausgang des Wechselrichters vor dem Netzrelais
Inverter output and the backup port|Ausgang und Notstromausgang
Bus voltage; its ripple is at twice mains frequency|Die Welligkeit hat die doppelte Netzfrequenz
The two capacitor halves; together they make the bus|Beide Kondensatorhälften ergeben zusammen den Zwischenkreis
At the inverter's battery input|Am Akkueingang des Wechselrichters
Discharge is positive|Entladen ist positiv
PV inputs {} and {}|Solareingänge {} und {}
PV currents|Solarströme
Input voltage|Eingangsspannung
Inputs 1 to 3; input 4 is in the table|Eingänge 1 bis 3, Eingang 4 steht in der Tabelle
The grid angle the inverter tracks, and its own output angle (radians)|Netzwinkel und eigener Ausgangswinkel (Bogenmaß)
The residual (earth leakage) current; the DSP records it in 0.1 mA steps and splits it against the grid angle as a leakage monitor does|Fehlerstrom gegen Erde, in Schritten von 0,1 mA
The inverter bridge's duty command in carrier counts (0 to 2778 at 18 kHz); it repeats at twice mains frequency because the modulator switches legs every half cycle|Ansteuerung der Wechselrichterbrücke in Zählschritten (0 bis 2778 bei 18 kHz)
I-V curves|Kennlinien der Solarmodule
Loading I-V scans…|Lade Kennlinien…
I-V scans|Kennlinien
I-V scan · {}|Kennlinie · {}
Scan|Messung
Could not list the I-V scans: {}|Kennlinien nicht lesbar: {}
No I-V scans on the dongle|Keine Kennlinien auf dem Stick
Run an I-V scan on the Recordings page. Scans stay on the dongle until it restarts.|Unter „Aufzeichnungen“ kannst du eine Kennlinie messen. Sie bleibt bis zum nächsten Neustart erhalten.
Could not load I-V scan {}: {}|Kennlinie {} nicht lesbar: {}
{} inputs|{} Eingänge
{} input|{} Eingang
Inputs|Eingänge
Input|Eingang
All inputs|Alle Eingänge
Points per input|Messpunkte je Eingang
Points|Messpunkte
Sweep|Messbereich
{} V down to {} V|{} V bis {} V
{} of {}|{} von {}
File|Datei
The sweep runs from the operating point down to 50 V, so the curve does not reach open circuit or short circuit.|Gemessen wird vom Arbeitspunkt bis 50 V. Leerlauf und Kurzschluss fehlen deshalb.
PV input {}|Solareingang {}
Not swept: the inverter reports no voltage on this input|Nicht gemessen: Dieser Eingang hat keine Spannung
Current|Strom
Power|Leistung
{} against voltage, {} over V|{} über der Spannung, {} über V
{} ({}) against voltage (V)|{} ({}) über der Spannung (V)
V range|Spannung von bis
I range|Strom von bis
I repeat|Strom, Wiederholung
MPP V|Bester Punkt, V
MPP I|Bester Punkt, A
MPP P|Bester Punkt, W
MPP {}|Bester Punkt {}
I-V record {} has no end marker|Kennlinie {} ist unvollständig
Installer settings|Schutzeinstellungen
Device {} is not an identified device.|Gerät {} wurde nicht erkannt.
device {}|Gerät {}
{}: installer settings are not supported for this inverter type ({}).|{}: Für diesen Wechselrichter gibt es hier keine Einstellungen ({}).
({} · {} settings)|({} · {} Einstellungen)
({} · {} settings · offline)|({} · {} Einstellungen · nicht erreichbar)
Expert settings. Changing grid-protection / power-regulation values on a live grid-tied inverter is a |Nur für den Elektriker. Falsche Werte für Netzschutz und Leistungsregelung können gegen die Anschlussbedingungen verstoßen und gefährlich sein.\x20
compliance and safety matter — only change what you understand. To apply a whole country/standard profile use |Ändere nur, was du sicher kennst. Ein ganzes Länderprofil stellst du ein unter\x20
Setup|Netzcode einrichten
Developer/expert parameters — incorrect values can damage the inverter.|Entwicklerwerte. Falsche Angaben können den Wechselrichter beschädigen.
Range {}|Bereich {}
Rule: {}|Regel: {}
register {}|Register {}
Register {}|Register {}
{} vs {}|{} gegen {}
{} pending change(s)|{} offene Änderung(en)
Rule broken: {}|Regel verletzt: {}
Rule not checked here (a value is not read; the dongle checks it): {}|Regel hier nicht geprüft, der Stick prüft sie: {}
Writes {} register(s) in {} frame(s), country/standard registers first.|Schreibt {} Register in {} Paketen, zuerst Land und Norm.
Apply {} change(s)|{} Änderung(en) übernehmen
Applying {} register(s)…|Schreibe {} Register…
Rejected: {}|Abgelehnt: {}
No progress reported by the dongle.|Der Stick meldet keinen Fortschritt.
Timed out waiting for the apply.|Zeit beim Schreiben abgelaufen.
Applied with {} failed register(s).|Geschrieben, {} Register fehlgeschlagen.
Applied {} register(s) ✓|{} Register geschrieben ✓
between {} and {}|zwischen {} und {}
at least {}|mindestens {}
at most {}|höchstens {}
must be {}|muss {} sein
Grid-code setup|Netzcode einrichten
this inverter has no grid-code XML family|für diesen Wechselrichter gibt es keine Netzcode-Familie
this standard is not offered for the inverter's family|diese Norm gibt es für diesen Wechselrichter nicht
the inverter's capability bitmap (register 5520) has not been polled yet; try again in a minute|der Wechselrichter wurde noch nicht vollständig gelesen, bitte in einer Minute noch einmal
the inverter did not answer register 5479 (machine type), which selects the profile variant|der Wechselrichter hat seinen Gerätetyp nicht gemeldet (Register 5479)
no profile variant for machine type {} (register 5479)|kein Profil für Gerätetyp {} (Register 5479)
this standard needs a grid-type parameter, which no shipped profile supports|diese Norm braucht eine Netzart, die kein Profil unterstützt
{} of {} written|{} von {} geschrieben
{} ok|{} in Ordnung
{} failed|{} fehlgeschlagen
deadline in {} s|noch {} s
Frame|Paket
Registers|Register
Exception|Fehlercode
pending|wartet
Grid-code setup is not supported for this inverter type ({}).|Für diesen Wechselrichter lässt sich der Netzcode hier nicht einstellen ({}).
Reading the inverter's country, standard and machine type…|Lese Land, Norm und Gerätetyp…
Setup options unavailable: {}|Auswahl nicht verfügbar: {}
some reads did not complete|nicht alles gelesen
Descriptor registers|Zuständige Register
country {}|Land {}
grid code {}|Netzcode {}
power switch {}|Ein/Aus {}
Current country|Land
Current grid code|Netzcode
Current standard|Norm
Feature bits|Merkmale (Bits)
Machine type (5479)|Gerätetyp (5479)
Choose a standard…|Norm wählen…
Profile|Profil
Country|Land
Standard|Norm
The preview reads every register the profile writes; nothing is written until you confirm.|Die Vorschau liest alle betroffenen Register. Geschrieben wird erst nach deiner Bestätigung.
not read yet (read during the preview)|noch nicht gelesen
variant {}: 5479 ∈ {}, {} registers|Variante {}: 5479 ∈ {}, {} Register
PV/ES chosen from register 5479 = {}. {}.|Gewählt nach Register 5479 = {}. {}.
One profile.|Ein Profil.
One profile, {} registers.|Ein Profil, {} Register.
Reading the inverter's current values…|Lese die aktuellen Werte…
Preview failed: {}|Vorschau fehlgeschlagen: {}
The inverter did not answer the preview reads within 30 s. Choose the standard again to retry.|Der Wechselrichter hat 30 Sekunden nicht geantwortet. Bitte die Norm noch einmal wählen.
The dongle could not read the inverter: {}.|Der Stick konnte den Wechselrichter nicht lesen: {}.
This profile cannot be applied: {}.|Dieses Profil lässt sich nicht anwenden: {}.
Every register now matches the profile.|Alle Register entsprechen dem Profil.
{} of {} registers still differ.|{} von {} Registern weichen noch ab.
{} of {} registers change.|{} von {} Registern ändern sich.
Variant {} (register 5479 = {}).|Variante {} (Register 5479 = {}).
{} write frame(s).|{} Schreibpakete.
Skipped, outside the power-stage range: {}.|Ausgelassen, außerhalb des Bereichs der Leistungsstufe: {}.
Only changed registers|Nur geänderte Register
Register|Register
Setting|Einstellung
Current value|Aktuell
New|Neu
Apply profile…|Profil anwenden…
Register 5479 = {} → variant {} of {} (5479 ∈ {}).|Register 5479 = {} → Variante {} von {} (5479 ∈ {}).
Single profile (no machine-type variant).|Ein Profil ohne Varianten.
Apply grid profile|Netzprofil anwenden?
Variant|Variante
Writes all {} registers, like the stock dongle; {} of them change. The country register goes first, then the standard's protection and power-quality settings.|Schreibt alle {} Register wie die Original-Software, davon ändern sich {}. Zuerst das Land, danach die Schutzwerte der Norm.
Grid-protection settings are a compliance matter: apply only the standard your network operator requires.|Nur die Norm anwenden, die der Netzbetreiber verlangt.
Write {} registers|{} Register schreiben
Applying…|Wird geschrieben…
After apply:|Danach:
Preview again|Vorschau neu laden
Start inverter…|Wechselrichter starten…
Start inverter|Wechselrichter starten
After a profile is applied the stock dongle starts the inverter by writing 0xCF to register {}.|Nach dem Anwenden startet die Original-Software den Wechselrichter mit 0xCF in Register {}.
Write 0xCF (start) to register {} of {}?|0xCF (Start) in Register {} von {} schreiben?
Start queued ✓|Start vorgemerkt ✓
Profile too large|Profil zu groß
Invalid WiNet-S2 profile|Ungültiges Profil
Sensor ID|Sensor-ID
Display name|Anzeigename
Unit|Einheit
Active|Aktiv
RTU address|RTU-Adresse
Function|Funktion
Register address|Registeradresse
Data type|Datentyp
Byte order|Bytefolge
Interval (s)|Intervall (s)
Bit mask|Bitmaske
Shift right|Rechtsverschiebung
Factor|Faktor
Offset|Versatz
Minimum|Minimum
Maximum|Maximum
Invalid raw values (comma)|Ungültige Rohwerte (Komma)
Decimals|Nachkommastellen
TCP alias|TCP-Alias
Device class|Geräteklasse
State class|Zustandsklasse
Calculation from earlier IDs (+ − * / min max)|Berechnung aus vorherigen IDs (+ − * / min max)
Profile version 1 with at most 32 entries expected.|Profilversion 1 mit bis zu 32 Einträgen erwartet.
Unknown profile field.|Unbekanntes Profilfeld.
Every sensor needs a unique ID of lower-case letters, digits or underscores (1–40 characters, a letter first).|Jeder Sensor braucht eine eindeutige ID mit Kleinbuchstaben, Ziffern oder Unterstrichen (1–40 Zeichen, zuerst ein Buchstabe).
Enter at most eight raw values as non-negative integers.|Bis zu acht Rohwerte als nichtnegative Ganzzahlen eingeben.
{} · Invalid field “{}”|{} · Ungültiges Feld „{}“
Error: {}|Fehler: {}
Profile larger than 12,000 bytes.|Profil größer als 12.000 Byte.
Custom readings and calculated values|Eigene und berechnete Messwerte
Read more registers of the inverter here, or calculate a value from others. Changes only become active when you save.|Hier liest du weitere Register des Wechselrichters aus oder berechnest Werte aus anderen. Wirksam wird alles erst mit „Profil speichern“.
Loading register profile…|Lade Registerprofil…
Save profile|Profil speichern
Register profile as JSON|Registerprofil als JSON
Test for 60 s|60 s testen
No changes.|Keine Änderungen.
Stored profile not available.|Gespeichertes Profil nicht verfügbar.
{} · Check reserved ID, RTU address, unit, FC or formula.|{} · Reservierte ID, RTU-Adresse, Einheit, FC oder Formel prüfen.
Profile looks valid · final check on the device|Profil formal gültig · endgültige Prüfung auf dem Gerät
Please correct the entries first.|Bitte zuerst die Eingaben korrigieren.
Replace the current draft?|Aktuellen Entwurf ersetzen?
Loading version…|Lade Version…
Version {} compared with the stored profile|Version {} gegenüber dem gespeicherten Profil
Show JSON|JSON anzeigen
Load as draft|Als Entwurf laden
No versions stored yet.|Noch keine Versionen gespeichert.
Loading standards…|Lade Standards…
Standard sensor|Standardsensor
Edit standard|Standard bearbeiten
Stored · V{} · {}|Gespeichert · V{} · {}
Profile changed. Export the draft and reload.|Profil geändert. Entwurf exportieren und neu laden.
Active profile changed. Export the draft and reload.|Aktives Profil geändert. Entwurf exportieren und neu laden.
Draft|Entwurf
New ID|Neue ID
std_ is reserved for standards.|std_ ist für Standards reserviert.
Duplicate|Duplizieren
Remove|Entfernen
Remove sensor “{}” from the draft?|Sensor „{}“ aus dem Entwurf entfernen?
At most 32 sensors.|Maximal 32 Sensoren.
No current readings · {}|Keine aktuellen Messwerte · {}
TCP aliases replace existing answers. Checked the addresses and the effect on EVCC?|TCP-Aliase ersetzen vorhandene Leseantworten. Adressen und Auswirkungen auf EVCC geprüft?
Test the whole profile for 60 seconds?|Gesamtes Profil 60 Sekunden testen?
Checked the changes against V{} and save them permanently?|Änderungen gegenüber V{} geprüft und dauerhaft speichern?
Test started.|Test gestartet.
Profile applied.|Profil übernommen.
Choose standards|Standards auswählen
Add sensor|Sensor hinzufügen
Import JSON|JSON importieren
Export JSON|JSON exportieren
Reload|Neu laden
Discard the draft?|Entwurf verwerfen?
Version history|Versionsverlauf
Show versions|Versionen anzeigen
Edit JSON|JSON bearbeiten
Format JSON|JSON formatieren
Show last valid state|Letzten gültigen Stand anzeigen
Changes compared with the stored profile|Änderungen gegenüber dem gespeicherten Profil
Help on fields, byte order and TCP aliases|Hilfe zu Feldern, Bytefolge und TCP-Aliassen
OK|OK
Saved|Gespeichert
In normal use|Dauerbetrieb
Test running, returns by itself|Testbetrieb, kehrt selbst zurück
Draft not saved|Entwurf nicht gespeichert
Profile sensor {}|Sensor {}
Grid transient overvoltage|Netz: kurzzeitige Überspannung
Grid power outage|Netzausfall
DC injection too high|Gleichstromanteil im Netz zu hoch
Excess leakage current|Fehlerstrom zu hoch
Grid abnormal|Netz außerhalb der Grenzwerte
10-minute grid overvoltage|Netzüberspannung im 10-Minuten-Mittel
DC bus instantaneous overvoltage|Zwischenkreis: kurzzeitige Überspannung
DC bus overvoltage|Zwischenkreis: Überspannung
PV{} overcurrent|PV{} Überstrom
PV{} reverse polarity|PV{} verpolt
PV{} current sensor fault|PV{} Stromsensor gestört
Boost {} short circuit|Hochsetzsteller {} Kurzschluss
Bus unbalance (average)|Zwischenkreis unsymmetrisch (Mittelwert)
Bus unbalance (instantaneous)|Zwischenkreis unsymmetrisch (Momentanwert)
DC bus unbalance|Zwischenkreis unsymmetrisch
Inverter bridge overtemperature|Leistungsteil zu heiß
Internal overtemperature|Gerät innen zu heiß
Internal undertemperature|Gerät innen zu kalt
Relay fault|Relais gestört
Low insulation resistance|Isolationswiderstand zu niedrig
Leakage current sensor fault|Fehlerstromsensor gestört
Inverter self-check fault|Selbsttest des Wechselrichters fehlgeschlagen
PV input configuration abnormal|PV-Eingänge falsch eingestellt
Current sensor fault|Stromsensor gestört
AC surge protector alarm|Überspannungsschutz AC meldet
DC surge protector alarm|Überspannungsschutz DC meldet
Arc fault (AFCI)|Lichtbogen erkannt (AFCI)
Hardware inverter overcurrent|Überstrom im Wechselrichter (Hardware)
Grid self-check failed|Netz-Selbsttest fehlgeschlagen
Ground wire fault|Schutzleiter gestört
Hardware DC bus overvoltage|Zwischenkreis: Überspannung (Hardware)
Hardware PV overcurrent|PV-Überstrom (Hardware)
Input/output power mismatch|Eingangs- und Ausgangsleistung passen nicht zusammen
Voltage sensor channel fault|Spannungsmessung gestört
DC current sensor channel fault|Gleichstrommessung gestört
PV input overvoltage|PV-Eingang: Überspannung
Battery relay check failed|Prüfung des Batterierelais fehlgeschlagen
Frequency derating active|Leistung wegen Netzfrequenz verringert
Battery protocol code|Batterie: Protokollkennung
Battery protocol version|Batterie: Protokollversion
Serving inverter address|Adresse des zugehörigen Wechselrichters
Serving inverter model class|Modellklasse des zugehörigen Wechselrichters
Status word {} (unidentified)|Statuswort {} (nicht zugeordnet)
Three-phase|Dreiphasig
Communication address|Kommunikationsadresse
Total yield (SG map, {} kWh)|Gesamtertrag (SG-Tabelle, {} kWh)
Total yield ({} kWh)|Gesamtertrag ({} kWh)
Function flags|Funktionskennungen
Function flags {}|Funktionskennungen {}
PLC network ID|PLC-Netzkennung
Daily import energy (Modbus-TCP export)|Netzbezug heute (Modbus-TCP)
Remote server connection|Verbindung zum Fernserver
Export power limit min|Einspeisegrenze, kleinster Wert
Export power limit max|Einspeisegrenze, größter Wert
BDC rated power|Nennleistung Batteriewandler
Certification software version|Zertifizierte Softwareversion
Status {} bit {}|Status {} Bit {}
Optimizer installation type|Einbauart der Optimierer
Device model (new)|Gerätemodell (neu)
Software version|Softwareversion
PCB version|Platinenversion
Min. charging power|Kleinste Ladeleistung
Max. charging power|Größte Ladeleistung
Total delivered energy|Geladene Energie gesamt
Charging power|Ladeleistung
Session energy|Energie dieser Ladung
CP voltage|CP-Spannung
Charging status|Ladestatus
Unplugged|Nicht angesteckt
EMS start|Start durch EMS
RFID start|Start durch RFID
Charging suspended (charger)|Laden pausiert (Wallbox)
Charging suspended (EV)|Laden pausiert (Auto)
Charging complete|Fertig geladen
Manufacturer|Hersteller
Protocol version|Protokollversion
Link status|Verbindungsstatus
Fault status|Störungsstatus
{} h {} min|{} Std. {} min
({} · {} setting)|({} · {} Einstellung)
Grid protection limits, read only here. To change them use|Grenzwerte des Netzschutzes, hier nur zum Lesen. Ändern unter
{} registers|{} Register
{}: HTTP {}|Der Stick meldet einen Fehler bei {} (HTTP {})
HTTP {}|Der Stick meldet Fehler {}
Power control|Leistungsregelung
Active power settings|Wirkleistung
Active power regulation|Wirkleistungsregelung
Protection parameters|Schutzwerte
System parameters|Systemwerte
Operation parameters|Betriebswerte
Advanced settings|Erweitert
Other parameters|Weitere Werte
Grid anomaly protection|Schutz bei Netzfehlern
Reactive power settings|Blindleistung
Reactive power regulation selection|Auswahl der Blindleistungsregelung
Active and reactive power parameters|Wirk- und Blindleistung
Power regulation parameters|Leistungsregelung
Grid overvoltage active power|Wirkleistung bei Netzüberspannung
LVRT parameters|Durchfahren bei Unterspannung (LVRT)
HVRT parameters|Durchfahren bei Überspannung (HVRT)
Running time|Betriebszeit
Initialize protection parameter|Schutzwerte, Grundeinstellung
{} › {} › {}|{} › {} › {}
{} › {}|{} › {}
(keep)|(unverändert)
Enables active-power ramp-up limiting at start-up/reconnection.|Begrenzt den Leistungsanstieg beim Einschalten und Wiederzuschalten.
Active-power ramp-up rate at start-up/reconnection (% per minute).|Leistungsanstieg beim Einschalten und Wiederzuschalten (% je Minute).
Rate at which active power ramps up after connecting (% per minute).|Leistungsanstieg nach dem Zuschalten (% je Minute).
Enables 10-minute average overvoltage protection (sustained overvoltage).|Schutz gegen anhaltende Überspannung im 10-Minuten-Mittel.
Enables 10-minute average overvoltage protection (sustained grid overvoltage).|Schutz gegen anhaltende Netzüberspannung im 10-Minuten-Mittel.
Enables 10-minute average overvoltage protection.|Schutz gegen Überspannung im 10-Minuten-Mittel.
10-minute average overvoltage trip threshold (V).|Abschaltschwelle für das 10-Minuten-Mittel (V).
10-minute overvoltage protection trip threshold (V).|Abschaltschwelle für das 10-Minuten-Mittel (V).
10-minute overvoltage trip threshold (V).|Abschaltschwelle für das 10-Minuten-Mittel (V).
10-minute overvoltage trip threshold — inverter disconnects above this voltage (V).|Abschaltschwelle für das 10-Minuten-Mittel, darüber schaltet der Wechselrichter ab (V).
Enables reducing battery charge power when grid voltage is high.|Senkt die Ladeleistung des Akkus bei hoher Netzspannung.
Grid voltage breakpoint {} for high-voltage charge derating (V).|Spannungspunkt {} für die gesenkte Ladeleistung (V).
Select the grid country/region, which loads that region's default protection limits.|Land oder Region wählen. Dabei werden die dort üblichen Schutzwerte geladen.
Select the grid country/region. The grid-profile apply then writes that region's protection limits; the power stage itself does not reload defaults on a country change.|Land oder Region wählen. Die Schutzwerte schreibt erst das Netzprofil, der Wechselrichter lädt sie beim Wechsel nicht selbst.
Select the grid country/region (the country register stock writes first during setup).|Land oder Region wählen. Dieses Register wird bei der Einrichtung zuerst geschrieben.
Select the grid standard/version (e.g. AS/NZS 4777.2:2020 region A/B/C).|Netznorm und Fassung wählen (zum Beispiel AS/NZS 4777.2:2020 Region A, B oder C).
Select grid connection type by size band (single/three-phase power range).|Netzanschluss nach Leistung wählen (ein- oder dreiphasig).
Delay after a grid fault clears before the inverter reconnects (seconds).|Wartezeit nach einem Netzfehler bis zum Wiederzuschalten (Sekunden).
Time the grid must stay within limits after a fault before the inverter leaves the fault state (seconds); the normal reconnection delay then follows.|So lange muss das Netz nach einem Fehler in Ordnung sein, bis die Störung endet (Sekunden). Danach folgt die übliche Wartezeit.
Choose single-level or multi-level protection trip curves.|Schutz mit einer oder mehreren Stufen wählen.
Undervoltage trip threshold, {} — disconnects below this voltage (V).|Unterspannung, {}: darunter wird abgeschaltet (V).
Overvoltage trip threshold, {} — disconnects above this voltage (V).|Überspannung, {}: darüber wird abgeschaltet (V).
Underfrequency trip threshold, {} — disconnects below this frequency (Hz).|Unterfrequenz, {}: darunter wird abgeschaltet (Hz).
Overfrequency trip threshold, {} — disconnects above this frequency (Hz).|Überfrequenz, {}: darüber wird abgeschaltet (Hz).
Undervoltage trip threshold, {} (V).|Abschaltschwelle Unterspannung, {} (V).
Overvoltage trip threshold, {} (V).|Abschaltschwelle Überspannung, {} (V).
Underfrequency trip threshold, {} (Hz).|Abschaltschwelle Unterfrequenz, {} (Hz).
Overfrequency trip threshold, {} (Hz).|Abschaltschwelle Überfrequenz, {} (Hz).
Trip delay for the {} undervoltage threshold (seconds).|Verzögerung bei Unterspannung, {} (Sekunden).
Trip delay for the {} overvoltage threshold (seconds).|Verzögerung bei Überspannung, {} (Sekunden).
Trip delay for the {} underfrequency threshold (seconds).|Verzögerung bei Unterfrequenz, {} (Sekunden).
Trip delay for the {} overfrequency threshold (seconds).|Verzögerung bei Überfrequenz, {} (Sekunden).
level {}|Stufe {}
stage {}|Stufe {}
level-1|Stufe 1
level-2|Stufe 2
stage-1|Stufe 1
stage-2|Stufe 2
Voltage the grid must fall back below after an overvoltage trip before reconnecting (V).|Nach Überspannung wieder zuschalten unterhalb von (V).
Voltage the grid must rise back above after an undervoltage trip before reconnecting (V).|Nach Unterspannung wieder zuschalten oberhalb von (V).
Frequency the grid must fall back below after an overfrequency trip before reconnecting (Hz).|Nach Überfrequenz wieder zuschalten unterhalb von (Hz).
Frequency the grid must rise back above after an underfrequency trip before reconnecting (Hz).|Nach Unterfrequenz wieder zuschalten oberhalb von (Hz).
Reactive-power control mode: Off, fixed power factor, fixed Q, Q(P) or Volt-VAR Q(V).|Art der Blindleistungsregelung: aus, fester Leistungsfaktor, festes Q, Q(P) oder Q(U).
Fixed power factor setpoint (signed, +lead/-lag).|Fester Leistungsfaktor (Vorzeichen: + voreilend, - nacheilend).
Fixed power factor setpoint used in power-factor reactive mode (signed, +lead/-lag).|Fester Leistungsfaktor für diese Betriebsart (+ voreilend, - nacheilend).
Enables Demand Response Mode (DRM/DRED) external power control.|Erlaubt die Leistungssteuerung von außen (DRM/DRED).
Volt-Watt voltage breakpoint {} (V).|Spannungspunkt {} der P(U)-Kurve (V).
Volt-Watt voltage breakpoint {} (full curtailment) (V).|Spannungspunkt {} der P(U)-Kurve, volle Abregelung (V).
Volt-Watt voltage breakpoint {}.|Spannungspunkt {} der P(U)-Kurve.
Volt-Watt voltage breakpoint {} (full curtailment).|Spannungspunkt {} der P(U)-Kurve, volle Abregelung.
Enables the Volt-Watt P(V) curve that curtails active power as grid voltage rises.|P(U)-Kurve: senkt die Leistung bei steigender Netzspannung.
Enables grid voltage-rise suppression (Volt-Watt): reduce active power when grid voltage climbs.|P(U)-Regelung: senkt die Leistung bei steigender Netzspannung.
Delay before Volt-Watt overvoltage derating takes effect (seconds).|Verzögerung der P(U)-Abregelung (Sekunden).
Enables under-frequency active-power increase (raise output when frequency drops).|Erhöht die Leistung bei sinkender Netzfrequenz.
Enables under-frequency active-power increase (raise output when grid frequency drops).|Erhöht die Leistung bei sinkender Netzfrequenz.
Enables over-frequency active-power reduction (curtail power when frequency rises).|Senkt die Leistung bei steigender Netzfrequenz.
Enables over-frequency active-power reduction (Freq-Watt): curtail power when grid frequency rises.|Senkt die Leistung bei steigender Netzfrequenz.
Under-frequency uprating frequency breakpoint {} (Hz).|Frequenzpunkt {} für mehr Leistung bei Unterfrequenz (Hz).
Over-frequency droop frequency breakpoint {} (Hz).|Frequenzpunkt {} für weniger Leistung bei Überfrequenz (Hz).
Over-frequency droop frequency breakpoint {}.|Frequenzpunkt {} für weniger Leistung bei Überfrequenz.
Over-frequency droop response curve selection ({}).|Kennlinie bei Überfrequenz ({}).
Under-frequency uprating response curve selection ({}).|Kennlinie bei Unterfrequenz ({}).
Volt-VAR Q(U) curve selection ({}).|Q(U)-Kennlinie ({}).
A, B or C|A, B oder C
A or B|A oder B
Volt-VAR enable mode: on, off, or on but limited by the power-factor setting.|Q(U)-Regelung: an, aus oder an mit Grenze durch den Leistungsfaktor.
Frequency below which the inverter may restore power after over-frequency curtailment (Hz).|Unterhalb dieser Frequenz darf die Leistung nach Überfrequenz wieder steigen (Hz).
Frequency above which the inverter restores normal output after under-frequency uprating (Hz).|Oberhalb dieser Frequenz gilt nach Unterfrequenz wieder die normale Leistung (Hz).
Wait time after frequency recovers before restoring active power (seconds).|Wartezeit nach Rückkehr der Frequenz, bis die Leistung wieder steigt (Sekunden).
Wait time before restoring normal power after under-frequency uprating (seconds).|Wartezeit nach Unterfrequenz bis zur normalen Leistung (Sekunden).
Rate at which active power is restored after over-frequency curtailment (% per minute).|Leistungsanstieg nach Überfrequenz (% je Minute).
Delay before over-frequency active-power derating responds (seconds).|Verzögerung der Regelung bei Überfrequenz (Sekunden).
Delay before under-frequency active-power uprating responds (seconds).|Verzögerung der Regelung bei Unterfrequenz (Sekunden).
Power base used for under-frequency uprating (rated, maximum or real-time power).|Bezugsleistung bei Unterfrequenz (Nenn-, Höchst- oder aktuelle Leistung).
Enables timed reactive-power response (controls how fast reactive power follows demand).|Zeitverhalten der Blindleistung: legt fest, wie schnell sie folgt.
Reactive-power response time constant (seconds).|Zeitkonstante der Blindleistung (Sekunden).
Enables Low-Voltage Ride-Through — stay connected through brief grid voltage dips.|Bleibt bei kurzen Spannungseinbrüchen am Netz (LVRT).
Enables High-Voltage Ride-Through — stay connected through brief grid voltage swells.|Bleibt bei kurzen Spannungsspitzen am Netz (HVRT).
Enables {} support during unbalanced grid faults.|{} auch bei unsymmetrischen Netzfehlern.
Enables LVRT zero-power mode (hold output at zero during the dip).|LVRT ohne Leistung: speist während des Einbruchs nicht ein.
Enables HVRT zero-power mode (hold output at zero during the swell).|HVRT ohne Leistung: speist während der Spitze nicht ein.
{} hold time for a ride-through point (milliseconds).|{}: Haltezeit an diesem Punkt (Millisekunden).
{} hold time for the next ride-through point (milliseconds).|{}: Haltezeit am nächsten Punkt (Millisekunden).
Enables grid testing before connection — check grid is within limits before energising.|Prüft vor dem Zuschalten, ob das Netz in Ordnung ist.
How long the grid must stay within limits before connecting (seconds).|So lange muss das Netz vor dem Zuschalten in Ordnung sein (Sekunden).
Enables active-power soft start (gradual ramp) after a fault.|Sanfter Leistungsanstieg nach einer Störung.
Enables raising active power when grid voltage is low (undervoltage uprating).|Erhöht die Leistung bei niedriger Netzspannung.
Undervoltage uprating voltage breakpoint {} (V).|Spannungspunkt {} für mehr Leistung bei Unterspannung (V).
Delay before grid-undervoltage active-power uprating takes effect (seconds).|Verzögerung der höheren Leistung bei Unterspannung (Sekunden).
New Zealand|Neuseeland
South Africa|Südafrika
Mexico – {}|Mexiko – {}
Greece (Land)|Griechenland (Festland)
Greece (mainland)|Griechenland (Festland)
Greece (Islands)|Griechenland (Inseln)
Greece (islands)|Griechenland (Inseln)
France (FR)|Frankreich (FR)
Germany ({})|Deutschland ({})
United Arab Emirates|Vereinigte Arabische Emirate
Vorarlberg State|Vorarlberg
Device info|Geräteangaben
Firmware versions|Firmwarefassungen
Heap largest block|Größter freier Speicherblock
Heap min free|Kleinster freier Speicher seit dem Start
Loop time|Durchlaufzeit
PSRAM free|Freier Zusatzspeicher
PSRAM info|Zusatzspeicher
Running partition|Laufender Speicherplatz
Watchdog edge count|Lebenszeichen an die Überwachung
Watchdog running|Überwachung läuft
Log level|Ausführlichkeit des Protokolls
Settings|Einstellungen
Range {} ({})|Bereich {} ({})
stock range|von Sungrow vorgegeben
range of the stock profiles|aus den Sungrow-Profilen
W32B5 {} · W29B12 {}|W32B5 {} · W29B12 {}
set|gesetzt
clear|nicht gesetzt
{} · {} · {}|{} · {} · {}
(device {})|(Gerät {})
(device {} · offline)|(Gerät {} · offline)
Active power ramp-up rate (% of rated per minute).|Leistungsanstieg (% der Nennleistung je Minute).
The forced power is 0 W. The battery then neither charges nor discharges.|Die Leistung der Vorgabe steht auf 0 W. Der Akku lädt oder entlädt dann nicht.
Active-power reference at Volt-Watt point {} (% of rated).|Leistung am Punkt {} der P(U)-Kurve (% der Nennleistung).
Volt-Watt active-power limit at voltage breakpoint {} (% of rated).|Leistungsgrenze am Spannungspunkt {} (% der Nennleistung).
Active-power limit at Volt-Watt voltage breakpoint {} (% of rated).|Leistungsgrenze am Spannungspunkt {} (% der Nennleistung).
Active-power level at under-frequency breakpoint {} (% of rated).|Leistung am Punkt {} bei Unterfrequenz (% der Nennleistung).
Active-power level at over-frequency breakpoint {} (% of rated).|Leistung am Punkt {} bei Überfrequenz (% der Nennleistung).
Active-power level at over-frequency breakpoint {} (% of rated/reference).|Leistung am Punkt {} bei Überfrequenz (% der Nenn- oder Bezugsleistung).
Active-power level at undervoltage uprating breakpoint {} (% of rated).|Leistung am Punkt {} bei Unterspannung (% der Nennleistung).
Volt-VAR voltage breakpoint {} of the reactive-power Q(V) curve (V).|Spannungspunkt {} der Q(U)-Kurve (V).
Volt-VAR voltage breakpoint {} as % of nominal.|Spannungspunkt {} der Q(U)-Kurve (% der Nennspannung).
Reactive power at Volt-VAR breakpoint {} (% of rated; + absorb / - supply).|Blindleistung am Punkt {} (% der Nennleistung, + aufnehmen, - abgeben).
Reactive-power limit as a percentage of apparent power rating.|Grenze der Blindleistung in % der Nennscheinleistung.
Active-power ramp-up rate (% of rated per minute).|Leistungsanstieg (% der Nennleistung je Minute).
Enables ramp-rate limiting of active/reactive power changes.|Begrenzt, wie schnell sich Wirk- und Blindleistung ändern.
Enables ramp-rate limiting of active/reactive power changes (smooth power ramps).|Begrenzt, wie schnell sich Wirk- und Blindleistung ändern.
Maximum rate of active/reactive power decrease (% per minute).|Schnellste Absenkung der Leistung (% je Minute).
Maximum rate of active/reactive power increase (% per minute).|Schnellster Anstieg der Leistung (% je Minute).
Maximum rate of active/reactive power decrease (% of rated per minute).|Schnellste Absenkung der Leistung (% der Nennleistung je Minute).
Maximum rate of active/reactive power increase (% of rated per minute).|Schnellster Anstieg der Leistung (% der Nennleistung je Minute).
Delay before reconnecting to the grid after conditions return to normal (seconds).|Wartezeit bis zum Wiederzuschalten, wenn das Netz wieder in Ordnung ist (Sekunden).
10-minute overvoltage recovery threshold the voltage must fall below to reconnect (V).|Unterhalb dieser Spannung wird nach dem 10-Minuten-Schutz wieder zugeschaltet (V).
Enables automatic reconnection after a protection trip instead of needing a manual restart.|Schaltet nach einer Abschaltung selbst wieder zu, ohne Neustart von Hand.
Number of protection levels/stages used for the trip curves (1-5).|Anzahl der Schutzstufen (1 bis 5).
Number of Low-Voltage Ride-Through protection levels/points (1-5).|Anzahl der Punkte bei Unterspannung (LVRT, 1 bis 5).
Number of High-Voltage Ride-Through protection levels/points (1-5).|Anzahl der Punkte bei Überspannung (HVRT, 1 bis 5).
Lowest grid frequency allowed to connect/reconnect to the grid (Hz).|Kleinste Netzfrequenz zum Zuschalten (Hz).
Highest grid frequency allowed to connect/reconnect to the grid (Hz).|Größte Netzfrequenz zum Zuschalten (Hz).
Lowest grid frequency allowed to connect/reconnect (Hz).|Kleinste Netzfrequenz zum Zuschalten (Hz).
Highest grid frequency allowed to connect/reconnect (Hz).|Größte Netzfrequenz zum Zuschalten (Hz).
Lowest grid voltage allowed to connect/reconnect, as % of nominal.|Kleinste Netzspannung zum Zuschalten (% der Nennspannung).
Highest grid voltage allowed to connect/reconnect, as % of nominal.|Größte Netzspannung zum Zuschalten (% der Nennspannung).
Rate at which active power ramps up after connecting to the grid (% per minute).|Leistungsanstieg nach dem Zuschalten (% je Minute).
Duration of the active-power soft start after a fault (seconds).|Dauer des sanften Anstiegs nach einer Störung (Sekunden).
Rate of active-power reduction during over-frequency (% per minute).|Absenkung der Leistung bei Überfrequenz (% je Minute).
Rate of active-power increase during under-frequency (% per minute).|Anstieg der Leistung bei Unterfrequenz (% je Minute).
Rate at which active power returns to normal after under-frequency uprating (% per minute).|Rückkehr zur normalen Leistung nach Unterfrequenz (% je Minute).
Rule: {} ≤ {}|Regel: {} ≤ {}
Rule: {} ≥ {}|Regel: {} ≥ {}
{} ≤ {}|{} ≤ {}
{} ≥ {}|{} ≥ {}
Channel {} active power|Kanal {} Wirkleistung
Channel {} reactive power|Kanal {} Blindleistung
Channel {} phase {} active power|Kanal {} Phase {} Wirkleistung
Channel {} phase {} reactive power|Kanal {} Phase {} Blindleistung
Channel {} phase {} current|Kanal {} Phase {} Strom
Channel {} forward active energy|Kanal {} Netzbezug
Channel {} reverse active energy|Kanal {} Einspeisung
BMS capability word|Fähigkeiten des Akkus (Bits)
Saudi Arabia|Saudi-Arabien
Saudi Arabia (SA)|Saudi-Arabien (SA)
South Korea|Südkorea
Bosnia and Herzegovina|Bosnien und Herzegowina
Grid code|Netzcode
MPP {} W at {} V / {} A|Bester Punkt {} W bei {} V und {} A
Writes all {} registers, like the stock dongle; {} of them change.|Schreibt alle {} Register wie die Original-Software, {} davon ändern sich.
{} @{}: no valid app image|{} @{}: keine gültige Software
I understand that the Sungrow original will be deleted.|Ich habe verstanden, dass das Sungrow-Original gelöscht wird.
Really delete the Sungrow original?|Sungrow-Original wirklich löschen?
This is the last question. After this there is no direct way back to the Sungrow software. The safe way is: cancel, switch to the original and install the ZIP there.|Das ist die letzte Nachfrage. Danach gibt es keinen direkten Weg mehr zurück zur Sungrow-Software. Der sichere Weg: abbrechen, zum Original wechseln und dort das ZIP installieren.
Delete original and install|Original löschen und installieren
Careful: this deletes the Sungrow original|Achtung: Das löscht das Sungrow-Original
The stick only has room for two versions, and the running one cannot replace itself. An update from here therefore overwrites the Sungrow original.|Auf dem Stick ist nur Platz für zwei Fassungen, und die laufende kann sich nicht selbst ersetzen. Ein Update von hier überschreibt deshalb das Sungrow-Original.
Recommended way: switch to the Sungrow original above and install the ZIP on its update page. The original then stays on the stick.|Empfohlener Weg: oben zum Sungrow-Original wechseln und das ZIP auf dessen Update-Seite installieren. Dann bleibt das Original auf dem Stick.
the Sungrow original would be overwritten|das Sungrow-Original würde überschrieben
Installing the update|Update wird installiert
Install an update|Update installieren
Update file|Update-Datei
Install|Installieren
Installed ✓|Installiert ✓
This is not an update file for this stick.|Das ist keine Update-Datei für diesen Stick.
Ready: {}|Bereit: {}
Install this update?|Dieses Update installieren?
This version stays on the stick to fall back to: {}|Zum Zurückwechseln bleibt auf dem Stick: {}
This version is overwritten: {}|Überschrieben wird: {}
The Sungrow original is then gone from the stick. Bringing it back needs the backup, and that way has not been tested on the device yet.|Das Sungrow-Original ist danach nicht mehr auf dem Stick. Zurück geht es nur mit der Sicherung, und dieser Weg ist am Gerät noch nicht getestet.
Home Assistant and EVCC get no readings for about a minute. The inverter keeps running.|Home Assistant und EVCC bekommen etwa eine Minute keine Werte. Der Wechselrichter läuft weiter.
Transferring the file…|Datei wird übertragen…
The stick checks and saves the software. This takes about half a minute…|Der Stick prüft und speichert die Software. Das dauert etwa eine halbe Minute…
The stored versions could not be read. Please reload the page.|Die gespeicherten Fassungen ließen sich nicht lesen. Bitte die Seite neu laden.
Installation failed, there is no version to fall back to now. The running one continues. Please install again: {}|Installation fehlgeschlagen, zum Zurückwechseln liegt jetzt nichts bereit. Die laufende Fassung läuft weiter. Bitte noch einmal installieren: {}
Installed, but not started yet: {}|Installiert, aber noch nicht gestartet: {}
No answer, so the result is unknown. Please check the stored versions above: {}|Keine Antwort, das Ergebnis ist unbekannt. Bitte oben die gespeicherten Fassungen prüfen: {}
Inverter: {} ({})|Wechselrichter: {} ({})
Nothing was installed: {}|Es wurde nichts installiert: {}
Connection lost during the transfer|Verbindung während der Übertragung verloren
The new version is starting|Neue Fassung startet
If it does not start, the stick returns to the previous version by itself.|Startet sie nicht, soll der Stick selbst zur vorherigen Fassung zurückkehren.
Choose a signed file. The stick checks the signature first and writes nothing if it does not match.|Wähle eine signierte Datei. Der Stick prüft zuerst die Signatur und schreibt nichts, wenn sie nicht stimmt.
no file received|keine Datei angekommen
confirmation expired|Bestätigung abgelaufen
not an update file|keine Update-Datei
transfer out of order|Übertragung gestört
transfer incomplete|Übertragung unvollständig
signature does not match|Signatur stimmt nicht
not enough memory, restart the stick and try again|zu wenig freier Speicher, bitte Stick neu starten und noch einmal versuchen
file is damaged|Datei ist beschädigt
no second slot|kein zweiter Speicherplatz
the stick has just started, try again in two minutes|der Stick ist gerade erst gestartet, bitte in zwei Minuten noch einmal
could not write the second slot|zweiter Speicherplatz ließ sich nicht beschreiben
the written software failed its check|gespeicherte Software hat die Prüfung nicht bestanden
written but not started; use the switch to the other version|bitte „Zur anderen Fassung wechseln“ benutzen
Address 200, raw 32-bit registers, read every 60 s.|Adresse 200, 32-Bit-Rohregister, alle 60 s gelesen.
Report, memory, raw values, recovery tools|Bericht, Speicher, Rohwerte, Rettung
readings|Werte
reading|Wert
Report and tools|Bericht und Werkzeuge
Expert pages|Seiten für Fachleute
Experts|Fachleute
Parts of this page|Teile dieser Seite
View only|Nur ansehen
Nothing can be changed here by accident.|Hier lässt sich nichts aus Versehen ändern.
Allow changes|Ändern freischalten
Changes are allowed|Ändern ist freigeschaltet
Until you leave this page or lock it again.|Gilt, bis du die Seite verlässt oder wieder sperrst.
Lock again|Wieder sperren
Allow changes on this page?|Ändern auf dieser Seite freischalten?
Fields and buttons on this page then work. Wrong values can disturb the inverter or the readings.|Danach funktionieren die Felder und Knöpfe auf dieser Seite. Falsche Werte können den Wechselrichter oder die Messwerte stören.
This applies only here and ends when you leave the page.|Das gilt nur hier und endet, sobald du die Seite verlässt.
Battery now|Akku jetzt
Health|Gesundheit
Temperature|Temperatur
State|Zustand
Two measuring points|Zwei Messstellen im Vergleich
Battery and inverter measure separately. Small differences are normal.|Akku und Wechselrichter messen getrennt. Kleine Unterschiede sind normal.
From the battery|Vom Akku
From the inverter|Vom Wechselrichter
Voltage|Spannung
Charged in total|Geladen gesamt
Discharged in total|Entladen gesamt
Solar power now|Solarleistung jetzt
All modules|Alle Solarmodule
Inputs of the inverter|Eingänge am Wechselrichter
Input {}|Eingang {}
Module strings|Modulstränge
String {}|Strang {}
House now|Haus jetzt
Consumption|Verbrauch
Self-consumption today|Eigenverbrauch heute
House at the backup port|Haus am Backup-Anschluss
The house is permanently connected to the backup port of the inverter. Values here are the normal supply and do not mean a power cut.|Das Haus hängt dauerhaft am Backup-Anschluss des Wechselrichters. Werte hier sind die normale Versorgung und bedeuten keinen Stromausfall.
Phase L{}|Phase L{}
Together|Zusammen
Frequency at the backup port|Frequenz am Backup-Anschluss
Grid now|Netz jetzt
Measured by the smart meter|Vom Smart Meter gemessen
The meter sits at the grid connection. A minus sign means feeding into the grid.|Der Zähler sitzt am Netzanschluss. Ein Minus bedeutet Einspeisung.
Meter reading, import|Zählerstand Bezug
Meter reading, export|Zählerstand Einspeisung
Frequency at the meter|Frequenz am Zähler
Measured by the inverter|Vom Wechselrichter gemessen
Voltage to ground|Spannung gegen Erde
At the inverter's own grid terminal.|Am Netzanschluss des Wechselrichters selbst.
Total|Gesamt
Used directly in the house|Direkt im Haus verbraucht
Solar power exported|Davon Sonnenstrom eingespeist
Battery charged from the sun|Akku aus Sonne geladen
Delivered by the inverter|Vom Wechselrichter abgegeben
Taken in by the inverter|Vom Wechselrichter aufgenommen
Solar yield, longer periods|Solarertrag, längere Zeiträume
This month|Dieser Monat
This year|Dieses Jahr
Inverter now|Wechselrichter jetzt
Output power|Ausgangsleistung
Temperature inside|Temperatur im Gerät
Energy flow|Energiefluss
Reason for limiting|Grund der Begrenzung
Cells now|Zellen jetzt
Highest cell voltage|Höchste Zellspannung
Lowest cell voltage|Niedrigste Zellspannung
Highest module temperature|Höchste Modultemperatur
Lowest module temperature|Niedrigste Modultemperatur
Where in the battery|Wo im Akku
Module|Modul
Module {}|Modul {}
Cell|Zelle
Difference|Unterschied
Country and basics|Land und Grundlagen
Reconnecting|Wiederzuschalten
Voltage limits|Spannungsgrenzen
Frequency limits|Frequenzgrenzen
Power and voltage|Leistung nach Spannung
Power and frequency|Leistung nach Frequenz
Power changes|Leistungsänderung
Group|Gruppe
Cells|Zellen
Grid protection|Netzschutz
Devices|Geräte
By module|Nach Modul
A small difference between the highest and lowest cell is good. It grows when the battery is almost full or empty.|Ein kleiner Unterschied zwischen höchster und niedrigster Zelle ist gut. Er wächst, wenn der Akku fast voll oder leer ist.
Highest cell|Höchste Zelle
Lowest cell|Niedrigste Zelle
Further readings|Weitere Werte
External control, time left|Externe Steuerung, Restzeit
Not active|Nicht aktiv
Switched off|Abgeschaltet
Normal operation|Normalbetrieb
Shutdown at a power limit of 0 %|Abschalten bei Leistungsgrenze 0 %
Limit for grid import|Grenze für Netzbezug
Limits and external control|Grenzen und externe Steuerung
Read again|Neu lesen
not supported|Nicht vorhanden
Read only, not updated by itself.|Nur lesen, aktualisiert sich nicht von selbst.
Technical data|Technische Daten
Search all readings, for example cell or temperature|Alle Messwerte durchsuchen, zum Beispiel Zelle oder Temperatur
Search results|Suchergebnis
Start and stop|Ein- und Ausschalten
Set once during installation. Normally there is nothing to do here.|Wird einmal bei der Einrichtung gesetzt. Normalerweise ist hier nichts zu tun.
The buttons only fill in the fields below. Nothing is written until you confirm in a second step.|Die Knöpfe füllen nur die Felder darunter aus. Geschrieben wird erst, wenn du im zweiten Schritt bestätigst.
Who may control|Wer darf steuern
Home network|Heimnetz
Sungrow cloud|Sungrow-Cloud
Login|Anmeldung
Backup|Sicherung
Only needed after changes to the wiring: looks for inverter, meter and battery again. Nothing is changed on the devices.|Nur nach Änderungen an der Verkabelung nötig: sucht Wechselrichter, Zähler und Akku neu. An den Geräten wird nichts verändert.
Custom software|Eigene Software
Home Assistant gets its readings through Modbus and the ESPHome connection. MQTT is a third way and not needed for it.|Home Assistant bekommt die Messwerte über Modbus und die ESPHome-Verbindung. MQTT ist ein dritter Weg und dafür nicht nötig.
More readings can be added under Experts, Custom readings.|Weitere Messwerte lassen sich unter Fachleute, Eigene Messwerte anlegen.
PV generating|Sonne liefert
Battery charging|Akku lädt
Battery discharging|Akku entlädt
Load consuming|Haus verbraucht
Exporting to grid|Einspeisung ins Netz
Importing from grid|Bezug aus dem Netz
Load feeding back|Haus speist zurück
No active faults|Keine Störung
Software restart after {}|Neustart durch Software nach {}
Reboot request from {}|Neustart angefordert von {}
{} · readings|{} · Messwerte
{} · clock set|{} · Uhr gestellt
{} · settings read|{} · Einstellungen gelesen
{} · settings written|{} · Einstellungen geschrieben
clock set ({})|Uhr gestellt ({})
settings read ({})|Einstellungen gelesen ({})
settings written ({})|Einstellungen geschrieben ({})
Register {} = {} · {} · {}|Register {} = {} · {} · {}
PV shutdown|PV-Abschaltung
Charge cycles|Ladezyklen
Interface|Schnittstelle
Interface log|Mitschnitt der Schnittstelle
Line between stick and inverter|Leitung zwischen Stick und Wechselrichter
Only listens and sends nothing itself. It runs while this page is open; the log stays in the browser and is not stored on the stick.|Hört nur mit und sendet selbst nichts. Läuft, solange diese Seite offen ist. Der Mitschnitt liegt im Browser und wird nicht auf dem Stick gespeichert.
“Not requested” is the interesting part: data that arrived although the stick had not asked for it. Late or damaged replies are counted there too.|Spannend ist „Ungefragt“: Daten, die ankamen, obwohl der Stick nichts gefragt hatte. Verspätete oder beschädigte Antworten zählen dort auch mit.
Start listening|Mithören starten
Listening|Hört mit
Listening · {} missed|Hört mit · {} verpasst
Not started · {}|Nicht gestartet · {}
Connection lost, trying again|Verbindung weg, neuer Versuch läuft
Kinds of messages|Arten von Nachrichten
Messages|Nachrichten
Kind|Art
Request|Anfrage
Reply|Antwort
Refused|Abgelehnt
Not requested|Ungefragt
Times|Anzahl
Everything|Alles
Save as file|Als Datei speichern
The log can contain serial numbers. Check it before you pass it on.|Der Mitschnitt kann Seriennummern enthalten. Prüfe ihn, bevor du ihn weitergibst.
Nothing recorded yet.|Noch nichts aufgezeichnet.
Read access|Diagnosezugang
Lets a diagnostic client read recent Modbus events or request a temporary RS485 trace using its own key.|Ein Diagnoseprogramm kann mit einem eigenen Schlüssel Modbus-Ereignisse lesen oder einen kurzzeitigen RS485-Mitschnitt anfordern.
Count|Menge
`;
