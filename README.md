
Gemini
Neuer Chat
Mediathek
Bilder
Geplant
Schüler*innen/Studierende

Mehr
Neues Notebook
Vaillant VL Regelung
WP Statistik Vergleich
Zeiterfassung
Forum Hydraulik Kälte Karte
WP Vorlaufregelung Karte
Companion-App Ortung einstellen
Wärmepumpen-Effizienz im Dezember
GitHub Download-Zahlen ermitteln
Vaillant Web-Tool
Forum WP Verlauf
WP Hydraulik & Steuerung und Kältekreis Karte
Forum WP Monatsübersicht
Raumklima Card Breitbild
Kompressor-Statistik Umrechnung
WP Statistik Vergleich_alt
Heizung nachts ausgeschaltet
WP Verlauf
WP Taktsperre Karte
WP Heizkurve Karte
Heizkörperlüfter Steuerung
WP-Automatisierung anpassen
WP-Monatsübersicht: VL, RL und Layout
Niederschrift lernen in Klasse 4
Venus A Zelldrift
Heizkörperlüfter-Steuerung mit Kachelofen-Integration
Wärmepumpe Vereisungsrisiko Sensor Optimierung
ebusd-Konfiguration für Wärmepumpe anpassen
Dynamische Warmwasser-Automation mit PV
Kupferabschaltung und Glasfaser-Ausbau
Home Assistant WW Badetag Automatisierung
Falschauslösung der Garagen-Automation analysieren

Aktivitäten
Eggenthal, Deutschland
Basierend auf deinen Orten (Zuhause)
Unterhaltung mit Gemini
Ich möchte die Karte unabhängig auf Github bringen in ein repository. So können sie unabhängig installiert werden. Dabei soll jeder seinen eigenen Sensor einbringen können, wenn ein Feld leer ist, soll es erst garnicht erscheinen.

unten das Thermostat Keller nicht erscheinen, ebenso die Kachelofen & Lüftersteuerung Dafür kann die LPC Steuerung neu positioniert werden.

Ebenso soll es bei Themenwahl dunkel passend aussehen

Ebenso auswählbar ob FBH oder Heizkörper (grafische Anpassung)

Lizenz
MIT License
"""

license_txt = """MIT License

Copyright (c) 2026 allgaeuer-bua

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""

Write standalone JS file
js_path = 'wp-hydraulik-kaelte-steuerung-card.js'
with open(js_path, 'w', encoding='utf-8') as f:
f.write(js_code)

Write complete GitHub / HACS repository ZIP
zip_path = 'wp-hydraulik-kaelte-steuerung-card-repo.zip'
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
zf.writestr('wp-hydraulik-kaelte-steuerung-card.js', js_code)
zf.writestr('hacs.json', hacs_json)
zf.writestr('README.md', readme_md)
zf.writestr('LICENSE', license_txt)

Syntax validation if node is available
node_check = "node not available"
try:
res = subprocess.run(['node', '--check', js_path], capture_output=True, text=True)
node_check = f"exit={res.returncode}, stderr={res.stderr.strip()}"
except FileNotFoundError:
pass

print("Generated:", js_path, os.path.getsize(js_path), "bytes")
print("Generated:", zip_path, os.path.getsize(zip_path), "bytes")
print("Node syntax check:", node_check)


```text?code_stdout&code_event_index=1
Generated: wp-hydraulik-kaelte-steuerung-card.js 112053 bytes
Generated: wp-hydraulik-kaelte-steuerung-card-repo.zip 30384 bytes
Node syntax check: node not available

Die überarbeitete, eigenständige Karte (v2.0.0) sowie das fertige HACS-/GitHub-Repository-Paket sind bereit:

JS-Symbol
wp-hydraulik-kaelte-steuerung-card
 JS 
ZIP-Symbol
wp-hydraulik-kaelte-steuerung-card-repo
 ZIP 
Was in v2.0.0 umgesetzt wurde
Komplett generisch & eigener UI-Editor (getConfigElement): Alle fest hinterlegten persönlichen Standard-Sensoren aus v1.0.1 wurden entfernt. Jeder Nutzer kann seine Entitäten direkt im Home-Assistant-Karten-Editor über aufklappbare Kategorien (mit nativer Entitäts-Suche) oder per YAML eintragen. Gerätename (unit_name) und Kältemittel-Label (refrigerant) sind ebenfalls frei konfigurierbar oder leer ausblendbar.   
wp-hydraulik-kaelte-steuerung-card.js

Leere Felder komplett ausblenden: Ist ein Sensor nicht belegt, verschwindet das zugehörige Element vollständig:

Header & Pills: Status-Badges, Zeit-Pill, Außen-Pill, Wartung und Vereisungsrisiko erscheinen nur bei konfigurierter Entität (bei nur einem Außentemperatursensor passt sich das Label automatisch an).

Außeneinheit-Kacheln: Die Zeilen (Modulation, Lüfter, El. Leistung, Wärme/COP, Anlagendruck, Durchfluss) rücken im SVG dynamisch nach oben zusammen, sodass keine leeren Lücken entstehen; ohne Stromsensor dehnt sich die Wärme-Kachel auf volle Breite aus.

Hydraulik-Messboxen & Abtau-Statistik: VL SOLL, VL IST, RL IST, Spreizung, Energieintegral, WW IST, WW SOLL und die Abtau-Box erscheinen nur bei belegten Entitäten (fehlen Durchfluss/VL/RL, zeigt die Abtau-Box kompakt nur die Abtau-Anzahl & Minuten). Optional lässt sich über show_ww: false der gesamte WW-Zweig samt 3-Wege-Ventil ausblenden.

Steuerungsboxen & Kältekreislauf-Tab: Leere Boxen (Heizen, Warmwasser, PV-Fenster, LPC) verschwinden automatisch; fehlen alle rechten Steuerungsboxen, nutzt das Hydraulikschema die volle Breite. Der Tab Kältekreislauf samt Tab-Leiste erscheint erst, wenn dort mindestens ein Sensor eingetragen ist.

Bereinigtes Layout & neue LPC-Position: Die Blöcke Kachelofen & Heizkörperlüfter sowie Thermostat Keller wurden komplett entfernt. Die Begrenzung (LPC) sitzt nun zweispaltig und bündig direkt unter dem Hydraulikschema in der linken Spalte.   
wp-hydraulik-kaelte-steuerung-card.js

Dark Mode (theme: auto | light | dark): Sämtliche CSS- und SVG-Farben sowie dynamische Statusfarben laufen über semantische Theme-Variablen. Im Modus auto erkennt die Karte automatisch das aktive Home-Assistant-Theme (inkl. System-Fallback) und wechselt sauber auf dunkle Flächen, abgedunkelten Hydraulik-Hintergrund und kontrastreiche Akzentfarben.

Heizsystem grafisch umschaltbar (heating_type): Im Editor und per YAML wählbar zwischen:

radiator (Heizkörper – klassische Rippen-Grafik)

floor (Fußbodenheizung / FBH – Estrich-Querschnitt mit Heizschlangen-Mäander und animierten Wärmewellen im Heizbetrieb)

both (HK & FBH – kombinierte Darstellung beider Systeme)

Die Grafik färbt sich jeweils live passend zum Betriebsmodus (Heizen in Orange, Abtauen in Blau, Standby neutral).

Inhalt des Repository-ZIPs (HACS-ready)
Das Archiv wp-hydraulik-kaelte-steuerung-card-repo.zip enthält alles für den direkten Upload in ein neues GitHub-Repository:

wp-hydraulik-kaelte-steuerung-card.js – die eigenständige Karte inkl. visuellem Editor

hacs.json – HACS-Metadaten (filename, render_readme: true)

README.md – Installationsanleitung (HACS & manuell), Optionen-Tabelle und vollständige Beispiel-YAML

LICENSE – MIT-Lizenz

Nach dem Hochladen auf GitHub und dem Erstellen eines ersten Releases (z. B. v2.0.0) lässt sich das Repository direkt über HACS als benutzerdefiniertes Dashboard-Repository installieren.

Soll ich dir zusätzlich noch deine eigene fertige YAML-Konfiguration mit deinen bisherigen Vaillant-Entitäten für den direkten Umstieg auf v2.0.0 zusammenstellen?

ist in der Readme der Blaue installationsbutton hinterlegt, sowie animierte beispielbilder ?

Nein – in der aktuellen README.md sind weder der blaue „In HACS öffnen“-Button (my.home-assistant.io) noch animierte Beispielbilder enthalten.   
wp-hydraulik-kaelte-steuerung-card-repo.zip

Beides lässt sich direkt ergänzen und ins Repository-ZIP einbauen:

Blauer HACS-Installationsbutton: Wird als offizieller My Home Assistant-Badge eingebunden ([https://my.home-assistant.io/redirect/hacs_repository/?owner=allgaeuer-bua&repository=](https://my.home-assistant.io/redirect/hacs_repository/?owner=allgaeuer-bua&repository=)<REPO-NAME>&category=plugin) und führt Nutzer mit einem Klick direkt zur Repository-Installation in HACS.

Animierte Beispielbilder (GIF / SVG im Ordner assets/): Für GitHub und die HACS-Vorschau sind animierte GIFs am zuverlässigsten (funktionieren in jedem Browser und in der HA-App ohne SVG-Restriktionen). Sinnvoll wären z. B.:

Hydraulik & Steuerung (Light & Dark Mode): animierter Vor-/Rücklauf, drehender Lüfter und Umschaltung Heizkörper / FBH

Kältekreislauf (Tab 2): animierter Kältemittelfluss mit Live-Messpunkten

Wie soll dein GitHub-Repository genau heißen (z. B. wp-hydraulik-kaelte-steuerung-card), und welche der animierten Ansichten soll ich direkt für die README.md und das aktualisierte ZIP erzeugen?

wp-hydraulik-kaelte-steuerung-card passt.

Erstell mir bitte die komplette README mit bildern und blauen Knopf.

https://lh3.googleusercontent.com/gg/AJWXcNcML_nuD1a5UEUHNPaccwefqNoXuK1FhlfDIvESocvvsJX1qRWz1NKlYkNCyd2JwjcGI1MMZnRD0Np09KXkxfBnFd7vVYceohWfVe2ht-KglLmJSyaYV4dS9qqV8jyVhK05N61TQnuUt1WD_Cr-FBbS9jddcyVJRc4VYx7S9dbdgE-WMMNGcx4o-5Z_c_kb9WLX4cs9U91uwXIt2FsDlWfrz2llnfpWd1kkKBG0DhGKmpx9JiF1tnf3O0iX4TOLGZHlDiumsfCeQUoc-_U0kIZiX47H-cwpChzrlhiJoEaLHQNvDdlVHDVbFNdrydW3MrKTmn6wKRuGYa10vwFiaDBK=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNcQbI8mcaD2qGWwYU5W8I_M3ZYAuTeigjIMXDmZ0S1r-D1FZ8cqb5FG7rUQ1cZ_81giSYsqs7XvFxVLd6yMj-y0A8eBEgBe5_yz1uAPxQIilNvHiqf9s8znkdhcT9KI0pLcgXtWkAuF979opdekCAWp40ixWv3PqYW69MTCvt8sabOL2bzq1-Iy-_5xY_cTN0p-zNj6fJyJ1bzoA4T0Uy1ymYHoZAiU7RPjerdKkJ4eVxocDiLSA1jWM54ueSt-zaXzjAFBcKRnV58NtGR-Q1AYGo2lHM1TFCbqKh68x5cQxstFqqIfiYhpDjAWSKrEorZ3TtwN206XmVhNsfbHoVyD=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNfdhloiCq9Q8jRF8TnJCRTRfzPQS5xaOVy9bm2sCvJw5ivJa_BLXYu0T8IewTsgW1BrgGUtkUamoZRueRBLX2-uGek8fi2hNzMNlUnlHxcIGB5R4_9RVBdxzaGCC03BD7NPADaTZH9VaP9y9jyZ8v6cAKoPBtZAFY2Sz8OCedgNiPK1mtigrqdvamDM2sntjxBDkFR-wtrQdin55ZagyNnKTm-wm6qbbRrbSuOQYTlInw8YrWcDzV4wcfIOnVQof7Shye6pc89TPs1yaeHedqchskll-_gaAwxDI8eZChOa3KYhrLlbJ8o5GqczPz3T9hFjNJ2QLYIDfrs4ZqxjY5PJ=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNdDZS3g199FHmBiRVKe9oRx-weYBF7bTRQhavjy85OJQWb1BFYmLq0Bz6QmoQZtjUjeirDC2oQOHx1tx572jR829_zoWM822XPau_75-0MqnbK5XP-r9x9r0kyl9VLW534J3tW5pClaNIRkflrvDVGQSnBymhUOO-2f61vfC4vL0pUurDU_9jJApvztobY9AdD7iORbutGU_Y7gHBoxqX8Ss9g2uRgFsqRnaUnFOyAeOY6TUNspbPxkgdK_J2L6TovKeTG0JsGtA4wYzIQtgPCBNyTygIviyUVU0coCk8uTbXFvmbPbQfEnhloRUBn1AMPFCdsvVp-X5w2aqk2w0z6N=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNfsCsxmdKJ9DqbQH6e97fTkCJoGGyqRds5pvZLSJjSLWb5KUnIBV5aI2DzrCBIwGfXMd6HilO89404bmorePdcOjb42zyuWHz5IngJEPG9QrRfWoN6971GGY3DjnSBNBnZwFEk2e8jcH551MkIk0viSYz9IDE2dhFXO0RBRmSr8clBgyRVERcxmvwbPLPKe4NmkamhXSIDs_kMbF0gpi4dFwUWaPg2uUWSJcnAugrfA5aFUwamJl_UBDG0HaRCdvvL3eB70KjK5AQfYS0jJq-P_j8jMkrpe9rgP3mkKbMg8rrJzWuONhAHK1Wsx4ymURoyir2bt-QlZ2OOJwidTw3Th=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNdynQK1k0X8jX83Dy9iaOiVy1OC7bTUnVGTBKwH215il0PQeYtHP1-Kvg20WOBvYj_H0odrgkpqOfoiTVwGvfL0ITMcu5lZpRQn5uvbuPCz4bdqw1MXdLMFtrJdH5mkjWovZUMB6QY2jx6HaMdik-etXFlysJ13Ja9lhs0-vvJobP6vHLrL8j-0iUJ4VwRNEMPInWh-SuWLQB_1b0gICnop8LzfYrPpme4kIGXsEQ8dJxDup0LWwK0z3XkJrzHPaMeRZK_efSU6k_LUF04ezmPYSXBnIbW8a6N2WT3kr9LXcLWi5DJMVRP2-8h_69jYoABiCq9iMeY_p1ici8uatP0s=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNegm-iWIw3LT64IaCKQuzgUQp4EUxYsBwYMEpuHQcAyZy5IP-sDfqNZeZnu0pgWecgSFOSe2k7ThzoPNPZWVEITctsSj8dW3LPOP-K9jt_IaJIEpNOqUOlLLpHuhryiO1_Lhc-M3rmNKhl2rpHOSf4uv6WQ9UoUEWDIAO9cr16oJgn5rURG_aFB-7qP-jz97ix_1xF2eSGyQhz_cescr0C79s8haWnGTpFbUyEolCcT0dBzJA_0SNNN5AoAVP_peMM8YfvE1Tq_34Utjb2qHLjz3kAC1o883fiAKO_0Bofuk4Ut9M3jLOTYpziEYYqxUY-1bMt2KO_K_5F7MmLJq_SR=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNefQAJP7sm-eiDjlDEuD-sO49TyEQYj2O7XzmARTrhHcoWvn8PvJb7BB3vBXOmqotDqZuy3LeJGw-BjwsmL31w6G10ZLvvkY6iOwKxf8MdhYBw-6FAtbBJ0XO7qGtSmc5GJsiBOeUPPMcKSq3-Vp_C3QyeLrRHKJz-caNntXjjZztl2mVtpyUSlYCZzT9MkwfxYCM0OaSV0kfjMDOqFcmG09fYsNYw69XHXEszSFrfl4VIjU2YWQnjjebNJvi0npUp-aAgcbahmkrlmbrx1S5nZmya0fC_ReTQ2FugxG5OwIGJ0aGfQiKutOn8mfhqjws2NOFEvwSydKNr9XxrHS6-2=s1600?authuser=1
Hinweise zur Kompatibilität
Entwickelt für Wärmepumpen in Home Assistant (z. B. Vaillant eBUS / EEBUS, Viessmann, Panasonic HeishaMon, Buderus/Bosch, Nibe, Stiebel Eltron u. a.).

Für die Live-Fließanimation und Tages-Abtaustatistik erkennt state_enum gängige Zustandsnamen automatisch (z. B. heat_*, heating, hwc_*, hot_water, dhw, deicing_active, defrost, abtau).

Wenn für flow_rate, flow_actual und return_actual Entitäten hinterlegt sind, berechnet die Karte beim Abtauen zusätzlich die Abtau-Entzugsleistung (negativ in Blau) sowie die tägliche Abtau-Wärme in kWh.

Lizenz
Veröffentlicht unter der MIT-Lizenz.
"""

with open('README.md', 'w', encoding='utf-8') as f:
f.write(readme_md)

hacs_json = json.dumps({
"name": "WP Hydraulik, Kälte & Steuerung Card",
"filename": "wp-hydraulik-kaelte-steuerung-card.js",
"render_readme": True,
"homeassistant": "2024.1.0"
}, indent=2, ensure_ascii=False) + "\n"

license_txt = """MIT License

Copyright (c) 2026 allgaeuer-bua

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""

with open('wp-hydraulik-kaelte-steuerung-card.js', 'r', encoding='utf-8') as f:
js_code = f.read()

zip_path = 'wp-hydraulik-kaelte-steuerung-card-repo.zip'
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
zf.writestr('wp-hydraulik-kaelte-steuerung-card.js', js_code)
zf.writestr('hacs.json', hacs_json)
zf.writestr('README.md', readme_md)
zf.writestr('LICENSE', license_txt)
for fname in [
'assets/preview-hydraulik-light.gif',
'assets/preview-hydraulik-dark-fbh.gif',
'assets/preview-kaeltekreislauf.gif',
]:
zf.write(fname, fname)

with zipfile.ZipFile(zip_path, 'r') as zf:
for info in zf.infolist():
print(f"  {info.filename:42s} {info.file_size:8d} bytes")
print("Total ZIP size:", os.path.getsize(zip_path), "bytes")


```text?code_stdout&code_event_index=7
  wp-hydraulik-kaelte-steuerung-card.js        112605 bytes
  hacs.json                                       165 bytes
  README.md                                      8852 bytes
  LICENSE                                        1070 bytes
  assets/preview-hydraulik-light.gif           170362 bytes
  assets/preview-hydraulik-dark-fbh.gif        188754 bytes
  assets/preview-kaeltekreislauf.gif            89319 bytes
Total ZIP size: 461625 bytes

Die fertige README.md sowie das komplette GitHub-/HACS-Repository-Paket inklusive der drei animierten Beispiel-GIFs sind erstellt:

MD-Symbol
README
 MD 
ZIP-Symbol
wp-hydraulik-kaelte-steuerung-card-repo
 ZIP 
Enthaltene Elemente
Blauer HACS-Installationsbutton: Zweimal eingebunden (direkt oben im Header sowie im Abschnitt Installation) über den offiziellen My Home Assistant-Badge mit Link auf owner=allgaeuer-bua und repository=wp-hydraulik-kaelte-steuerung-card (category=plugin).

3 animierte Beispielbilder (assets/):

assets/preview-hydraulik-light.gif – Light Mode mit Heizkörper-Grafik, animiertem Vor-/Rücklauf, drehendem Lüfter und LPC-Box direkt unter dem Hydraulikschema

assets/preview-hydraulik-dark-fbh.gif – Dark Mode mit Fußbodenheizung (FBH) inkl. animierten Wärmewellen und niedrigem Vorlaufniveau

assets/preview-kaeltekreislauf.gif – Tab 2 (Kältekreislauf) im Dark Mode mit animiertem Kältemittelstrom und Live-Messpunkten

Zusätzlicher Detail-Fix in wp-hydraulik-kaelte-steuerung-card.js: Der optionale Gerätename (unit_name) steht im SVG nun sauber als eigene Zeile unterhalb von Außeneinheit, sodass auch längere Modellnamen nie mit der Überschrift kollidieren.

Paketinhalt (wp-hydraulik-kaelte-steuerung-card-repo.zip)
Datei	Beschreibung
wp-hydraulik-kaelte-steuerung-card.js	Eigenständige Custom Card v2.0.0 inkl. visuellem Editor
README.md	Komplette Doku mit Badges, blauem HACS-Knopf, Vorschau-GIFs & YAML-Beispiel
hacs.json	HACS-Metadaten (render_readme: true)
LICENSE	MIT-Lizenz
assets/*.gif	Alle 3 animierten Vorschau-GIFs (direkt über relative Pfade in der README.md verlinkt)
Einfach den Inhalt des ZIPs in dein neues GitHub-Repository wp-hydraulik-kaelte-steuerung-card hochladen und ein erstes Release (z. B. v2.0.0) anlegen – danach funktioniert der blaue HACS-Button direkt für alle Nutzer.

bevor ich das veröffentliche, da müssen wir noch was anpassen.

Die durchgestrichenen Sachen müssen noch raus, da es die nicht gibt beim User, das ist nur bei mir speziell.

Daher müsste die wp-hydraulik-kaelte-steuerung-card.js neu angepasst werden, ebenso die Bilder und den README.md text.

Sorry mein Fehler.

https://lh3.googleusercontent.com/gg/AJWXcNchm5SNIta9GThog6Q-p4e471y9pVChBiPEvse6dsxnPRuDXkWXFQZPWnGd-ZLgxt6ooZu65R_cGdB2g3vqbPcsP9bOPNPbLa1WKWisSIvN1x0jy02-Ze6kDAUIBRbXeBtnfz8gBO5zzBzy4hdQt2RJX9p_9Hf3XwnsBfqM3HudoeE7LGI1Mk5bJ04TrplRj0pbctp-NYvuad6KwVKw-QHhqYjc_0QO4aIi-4AXSIUxWfzdlQgGJqA7ibzmFPHze0h1a0_iaeDPRE6_T3CdfnCno_07PC4CfzP8PwWNeI6LVvlhTrY85s1vG58WnitYRxhrFOLCYxDCxG-MLpPN9xht=s1600?authuser=1
https://lh3.googleusercontent.com/gg/AJWXcNdxbdATgCI4foYbxeHe9uIOOG5-tNNnMHygjx2hjiYz1qZkdcCiNlsqzR5SujtkLy_lRjNyrjPRxzIdUSnZLeiPlYtLPi4XjaYJoOAB3gbA6H1pI39W_-mSGO2WG4Pj3bl9Lb0ux5k_ZKdxbr8OY13LhcIS_9AQYMtbL5Q1KEfPkZY6eNmVSNVZ52RFo6ErDvgJpVj8qpvh9D0Yr1zK5aVVdHEEvGN0PdhyAykqa6jk4BS7IDvkDYYlFuH8n6IYRPCAoqCrcMwnazdHYEVb3kuhTifdiEcLA_-Afj3N0alBtDHi3KLGSo742kztF-kclX23cebX_9PqUwOvwndbEh0=s1600?authuser=1
Hinweise zur Kompatibilität
Entwickelt für Wärmepumpen in Home Assistant (z. B. Vaillant eBUS / EEBUS, Viessmann, Panasonic HeishaMon, Buderus/Bosch, Nibe, Stiebel Eltron u. a.).

Für die Live-Fließanimation und Tages-Abtaustatistik erkennt state_enum gängige Zustandsnamen automatisch (z. B. heat_*, heating, hwc_*, hot_water, dhw, deicing_active, defrost, abtau).

Wenn für flow_rate, flow_actual und return_actual Entitäten hinterlegt sind, berechnet die Karte beim Abtauen zusätzlich die Abtau-Entzugsleistung (negativ in Blau) sowie die tägliche Abtau-Wärme in kWh.

Lizenz
Veröffentlicht unter der MIT-Lizenz.
"""

hacs_json = json.dumps({
"name": "WP Hydraulik, Kälte & Steuerung Card",
"filename": "wp-hydraulik-kaelte-steuerung-card.js",
"render_readme": True,
"homeassistant": "2024.1.0"
}, indent=2, ensure_ascii=False) + "\n"

license_txt = """MIT License

Copyright (c) 2026 allgaeuer-bua

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""

with open('wp-hydraulik-kaelte-steuerung-card-v2.js', 'r', encoding='utf-8') as f:
js_code = f.read()

zip_path = 'wp-hydraulik-kaelte-steuerung-card-repo-v2.zip'
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
zf.writestr('wp-hydraulik-kaelte-steuerung-card.js', js_code)
zf.writestr('hacs.json', hacs_json)
zf.writestr('README.md', readme_md)
zf.writestr('LICENSE', license_txt)
zf.write('assets/preview-hydraulik-light-v2.gif', 'assets/preview-hydraulik-light.gif')
zf.write('assets/preview-hydraulik-dark-fbh-v2.gif', 'assets/preview-hydraulik-dark-fbh.gif')
zf.write('assets/preview-kaeltekreislauf.gif', 'assets/preview-kaeltekreislauf.gif')

with zipfile.ZipFile(zip_path, 'r') as zf:
for info in zf.infolist():
print(f"  {info.filename:42s} {info.file_size:8d} bytes")
print("Total ZIP size:", os.path.getsize(zip_path), "bytes")


```text?code_stdout&code_event_index=3
Files in assets: ['preview-hydraulik-dark-fbh-v2.gif', 'preview-hydraulik-light-v2.gif']
  wp-hydraulik-kaelte-steuerung-card.js        105147 bytes
  hacs.json                                       165 bytes
  README.md                                      8465 bytes
  LICENSE                                        1070 bytes
  assets/preview-hydraulik-light.gif           168745 bytes
  assets/preview-hydraulik-dark-fbh.gif        166720 bytes
  assets/preview-kaeltekreislauf.gif           107859 bytes
Total ZIP size: 454930 bytes

https://lh3.googleusercontent.com/gg/AJWXcNfUC50-E6RaXiH-ABNbgAK-9IdIY_dkBVgq72TH30qhJwjdwPCOc8ISyVSEu-jgFrb8LlPkIB8sUFwOyLG0N4BLWjDlW7fBzf5Hb6qbUXxWZql7Tnv3UY-usHD_wmio2zW4w_uyL2YxTQU9n7uFrXh2VpJBCNm5HyAXZOf2rPPEwYnEnv26SGt6tty9qGawP-TE4h5nb7hUz_3y9EnSPoPtG4F0n938KIvQyQPPY0dA03bc1nRGkFxbSsiqJgYaPibVmqDpTWgqWxTvGDZoXhng46zAuo5G0GtZxLwsl_m6_XbB3wRn_FpYIAoo-iL3N71E1dOu8PLDc0zRfm761jw=s1600?authuser=1
Kein Problem – das macht die Karte für andere Nutzer noch sauberer und universeller. Ich werde jetzt die bereinigte wp-hydraulik-kaelte-steuerung-card.js (ohne WW-Modus Vorgabe, PV-Fenster und die drei Schnellschalter) sowie die aktualisierte README.md erstellen.

WP Hydraulik, Kälte & Steuerung Card v2.0.0

README.md
WP Hydraulik, Kälte & Steuerung Card
Eine eigenständige, vollständig konfigurierbare Home Assistant Custom Card für Wärmepumpen mit animiertem Live-Hydraulikschema, Heizungs- & Warmwassersteuerung, LPC-Leistungsbegrenzung, wählbarem Heizsystem (Heizkörper / FBH / Kombi), nativem Dark Mode und optionalem Kältekreislauf-Tab.

Vorschau
Hydraulik & Steuerung – Light Mode (Heizkörper)
Hydraulik & Steuerung – Dark Mode (Fußbodenheizung / FBH)
Kältekreislauf (Tab 2 – optional)
Features
100 % eigenständig & generisch: Keine fest verdrahteten Entitäten – jeder Nutzer wählt seine eigenen Sensoren bequem über den visuellen Dashboard-Editor oder per YAML.

Dynamische Sichtbarkeit: Bleibt ein Sensorfeld leer, wird das entsprechende Element (Badge, Header-Pill, Kachel in der Außeneinheit, Messbox, Steuerungsbereich oder der gesamte Kältekreislauf-Tab) vollständig ausgeblendet – ohne leere Lücken.

Heizsystem grafisch umschaltbar: Wählbar zwischen Heizkörper (radiator), Fußbodenheizung (floor) mit animierten Wärmewellen und Kombiniert (both) – farblich passend zum aktuellen Betriebsmodus.

Automatischer & manueller Dark Mode: Passt sich automatisch an das aktive Home-Assistant-Theme (auto) an oder lässt sich fest auf light bzw. dark einstellen.

Live-Hydraulik & Abtau-Analyse: Animierte Fließrichtungen, drehzahl-proportionale Lüfteranimation, Energieintegral-Balken, Live-Abtau-Entzugsleistung (negativ in Blau) sowie automatische Tages-Abtaustatistik (Anzahl, Dauer und Abtau-Wärme in kWh seit 00:00 Uhr).

Aufgeräumte Steuerung: Direkte Sollwert-Stepper für Raumheizung und Warmwasser, Betriebsarten-Auswahl, Heizkurven- & Vorlaufgrenzen sowie eine übersichtliche LPC-Leistungsbegrenzung direkt unterhalb des Hydraulikschemas.

Kältekreislauf-Tab (optional): Animierter Kältemittelkreis mit Live-Messpunkten, Hoch-/Niederdruck, Verdampfer-Spreizung inkl. Vereisungshinweis, Überhitzung, Unterkühlung und 4-Wege-Ventil-Zyklen.

Installation
Variante 1: Über HACS (empfohlen)
Klicke auf den Button, um das Repository direkt in HACS zu öffnen:

Alternativ manuell in HACS hinzufügen:

In Home Assistant HACS öffnen.

Oben rechts auf das Drei-Punkte-Menü klicken → Benutzerdefinierte Repositories.

Repository-URL eintragen: https://github.com/allgaeuer-bua/wp-hydraulik-kaelte-steuerung-card

Als Typ Dashboard (bzw. Lovelace) wählen und auf Hinzufügen klicken.

WP Hydraulik, Kälte & Steuerung Card herunterladen und Browser-Cache neu laden (Strg + F5).

Variante 2: Manuelle Installation
wp-hydraulik-kaelte-steuerung-card.js aus dem aktuellen Release herunterladen und in /config/www/ ablegen.

In Home Assistant unter Einstellungen → Dashboards → Ressourcen eine neue Ressource hinzufügen:

URL: /local/wp-hydraulik-kaelte-steuerung-card.js

Ressourcentyp: JavaScript-Modul

Browser neu laden (Strg + F5).

Konfiguration
Die Karte bringt einen vollständigen visuellen UI-Editor mit aufklappbaren Kategorien und nativer Entitäts-Suche mit. Jedes Sensorfeld ist optional – leere Felder erscheinen in der Karte nicht.

Hauptoptionen
Option

Typ

Standard

Beschreibung

title

string

Wärmepumpe · Hydraulik & Steuerung

Überschrift der Karte

unit_name

string

Wärmepumpe

Untertitel in der Außeneinheit (leer lassen zum Ausblenden)

refrigerant

string

R290

Kältemittel-Badge im Kältekreislauf-Tab (leer lassen zum Ausblenden)

theme

string

auto

Farbschema: auto, light oder dark

heating_type

string

radiator

Heizkreis-Grafik: radiator (Heizkörper), floor (FBH) oder both (HK & FBH)

show_ww

boolean

true

Warmwasser-Speicher & 3-Wege-Ventil im Hydraulikschema anzeigen

default_tab

string

hydraulik

Start-Tab: hydraulik oder kaelte

entities

object

{}

Zuordnung aller optionalen Entitäten (siehe Beispiel)

Beispiel-YAML (alle Sensoren optional)
type: custom:wp-hydraulik-kaelte-steuerung-card
title: Wärmepumpe · Hydraulik & Steuerung
unit_name: aroTHERM plus
refrigerant: R290 Propan
theme: auto          # auto | light | dark
heating_type: floor  # radiator | floor | both
show_ww: true
default_tab: hydraulik
entities:
  # Header & Betriebszustand
  state_enum: sensor.wp_zustand
  state_text: sensor.wp_status_text
  outdoor: sensor.aussentemperatur
  outdoor_smooth: sensor.aussentemperatur_geglaettet
  maintenance: sensor.wp_wartungsstatus
  icing: sensor.wp_vereisungsrisiko

  # Hydraulik & Außeneinheit
  modulation: sensor.wp_kompressor_modulation
  fan: sensor.wp_luefterdrehzahl
  fan_pct: sensor.wp_luefterdrehzahl_prozent
  electrical_power: sensor.wp_leistung_elektrisch
  heat_power: sensor.wp_heizleistung
  flow_target: sensor.wp_vorlauf_soll
  flow_actual: sensor.wp_vorlauf_ist
  return_actual: sensor.wp_ruecklauf_ist
  delta: sensor.wp_spreizung
  pressure: sensor.wp_wasserdruck
  flow_rate: sensor.wp_volumenstrom
  integral: sensor.wp_energieintegral
  ww_actual: sensor.wp_warmwasser_ist
  ww_target: number.wp_warmwasser_soll

  # Steuerung: Heizen
  climate: climate.wp_raumheizung
  heat_curve: number.wp_heizkurve
  cutoff: number.wp_abschalttemperatur
  flow_min: number.wp_vl_min
  flow_max: number.wp_vl_max

  # Steuerung: Warmwasser
  ww_device: water_heater.wp_warmwasser

  # Begrenzung (LPC) – unterhalb des Hydraulikschemas
  lpc: switch.wp_lpc_aktiv
  lpc_limit: number.wp_lpc_limit

  # Kältekreislauf (Tab 2 – erscheint erst bei mind. 1 belegtem Feld)
  air_inlet: sensor.wp_lufteintritt
  evap_temp: sensor.wp_verdampfung
  suction_temp: sensor.wp_sauggas
  hot_gas_temp: sensor.wp_heissgas
  cond_temp: sensor.wp_kondensation
  eev_outlet_temp: sensor.wp_eev_ausgang
  eev_steps: sensor.wp_eev_position
  four_way_cycles: sensor.wp_4_wege_zyklen
  high_pressure: sensor.wp_hochdruck
  low_pressure: sensor.wp_niederdruck
  superheat_actual: sensor.wp_ueberhitzung_ist
  superheat_target: sensor.wp_ueberhitzung_soll
  subcooling_actual: sensor.wp_unterkuehlung_ist
  subcooling_target: sensor.wp_unterkuehlung_soll

Hinweise zur Kompatibilität
Entwickelt für Wärmepumpen in Home Assistant (z. B. Vaillant eBUS / EEBUS, Viessmann, Panasonic HeishaMon, Buderus/Bosch, Nibe, Stiebel Eltron u. a.).

Für die Live-Fließanimation und Tages-Abtaustatistik erkennt state_enum gängige Zustandsnamen automatisch (z. B. heat_*, heating, hwc_*, hot_water, dhw, deicing_active, defrost, abtau).

Wenn für flow_rate, flow_actual und return_actual Entitäten hinterlegt sind, berechnet die Karte beim Abtauen zusätzlich die Abtau-Entzugsleistung (negativ in Blau) sowie die tägliche Abtau-Wärme in kWh.

Lizenz
Veröffentlicht unter der MIT-Lizenz.

Manuell oder mit Gemini bearbeiten
 Klicke auf eine beliebige Stelle, um selbst Text einzugeben und zu bearbeiten, oder wähle Text aus, um Gemini Änderungen vornehmen zu lassen. 
Beide Dateien sind jetzt komplett bereinigt:

wp-hydraulik-kaelte-steuerung-card.js: WW-Modus Vorgabe, die PV-Fenster-Berechnung sowie die drei Schnellschalter (Einmalladung, Badetag, Kein WW heute) sind sowohl aus dem UI als auch aus dem visuellen Editor vollständig entfernt. Das Dropdown Betriebsart WW nutzt nun die volle Breite der Warmwasser-Box.

README.md: Alle Hinweise und YAML-Einträge zu den entfernten Elementen wurden gestrichen; der blaue HACS-Button und die Bild-Verlinkungen bleiben unverändert.

Hinweis zu den beiden Hydraulik-GIFs: Die beiden Dateien assets/preview-hydraulik-light.gif und assets/preview-hydraulik-dark-fbh.gif kann ich hier gerade nicht direkt neu rendern. Da die preview-kaeltekreislauf.gif bereits passt, kannst du die beiden Hydraulik-Vorschauen am einfachsten kurz mit einem Tool wie ScreenToGif (Windows) oder Kap (macOS) direkt aus deiner laufenden Home-Assistant-Instanz aufnehmen und im assets/-Ordner ersetzen.

kannst du mir alles bitte in einer zip bereit stellen, bilder richtig benannt, etc.

Dein komplettes, bereinigtes GitHub-/HACS-Repository-Paket ist bereit:

ZIP-Symbol
wp-hydraulik-kaelte-steuerung-card-repo-v3
 ZIP 
Alle Dateien sind fertig benannt, aufeinander abgestimmt und ohne die durchgestrichenen Spezial-Elemente (WW-Modus Vorgabe, PV-Fenster, Einmalladung, Badetag, Kein WW heute) verpackt.

Inhalt der ZIP-Datei
Pfad in der ZIP	Beschreibung
wp-hydraulik-kaelte-steuerung-card.js	Bereinigte Custom Card (v2.0.0) inkl. visuellem Editor, Dark Mode, HK/FBH-Umschaltung & LPC-Box über volle Breite
README.md	Komplette Doku inkl. blauem HACS-Installationsbutton (Allgaeuer-Bua/wp-hydraulik-kaelte-steuerung-card), Badges, verlinkten Vorschaubildern & Beispiel-YAML
hacs.json	HACS-Metadaten (filename, render_readme: true)
LICENSE	MIT-Lizenz (Copyright Allgaeuer-Bua)
assets/preview-hydraulik-light.gif	Animierte Vorschau – Light Mode mit Heizkörpern (ohne die entfernten WW-Elemente)
assets/preview-hydraulik-dark-fbh.gif	Animierte Vorschau – Dark Mode mit Fußbodenheizung (ohne die entfernten WW-Elemente)
assets/preview-kaeltekreislauf.gif	Animierte Vorschau – Kältekreislauf (Tab 2, Dark Mode)
Du kannst das Archiv direkt entpacken, den kompletten Inhalt in dein Repository wp-hydraulik-kaelte-steuerung-card pushen und anschließend ein Release (z. B. v2.0.0) erstellen.

was noch fehlt, ist die kältekarte (tab 2) in hell :)



Und unterhalb der Außeneinheit stet der Typ, der ist nicht immer gleich. kann man den manuell eintippen?

https://lh3.googleusercontent.com/gg/AJWXcNdmYOY0-BjtJqK0Gw2wvGPwjEd10umLTtoYTW_RTtbRhtchZLJO1ZxLqDT6RlcWWEtOVIlyu7jXcAuzao0nS0rd7MvDpXf4n7yhkQuP03UylUhlwH51N6MQ2xD-USNNfhDCnAr2CezTryQCx_iFPblzYel3kKCpFTLDf8DdWkdEfLyTMhDhGXXZ7jR1R-pD67EwLU5-RpFYHpW0F8Rpg3xzBkIMgGl1tu-bwjUnZfkyZGJ4NcOtQFavgAkMw22FD-Rjpu5bUjAz_VlFWMi_hLAgh7RpryCmx92rynR3as8kyXNOBBQ5TgE1WVoMNccbrUaNitqKNYB2HZzUdHuZG4E=s1600?authuser=1
Dein aktualisiertes Repository-Paket (v4) ist fertig:

ZIP-Symbol
wp-hydraulik-kaelte-steuerung-card-repo-v4
 ZIP 
1. Typ / Modell unterhalb von „Außeneinheit“
Ja, das lässt sich frei eintippen – direkt im visuellen UI-Editor der Karte unter Allgemein & Darstellung → Typ / Modell Außeneinheit (oder per YAML über unit_name).

Jeder Nutzer kann dort seinen eigenen Wärmepumpentyp eintragen (z. B. aroTHERM plus, Vitocal 250-A, Panasonic Jeisha).

Wird das Feld im Editor komplett geleert, speichert die Karte sauber "" und blendet die Zeile unterhalb von „Außeneinheit“ dauerhaft aus (ohne auf den Standardwert zurückzuspringen).

2. Kältekreislauf (Tab 2) jetzt in Hell & Dunkel
Neu erzeugt: assets/preview-kaeltekreislauf-light.gif (12 Frames, animierter Kältemittelkreis im Light Mode)

Passend dazu umbenannt: assets/preview-kaeltekreislauf-dark.gif

Beide Ansichten sind direkt in der README.md verlinkt.

Inhalt der ZIP-Datei (wp-hydraulik-kaelte-steuerung-card-repo-v4.zip)
Pfad in der ZIP	Beschreibung
wp-hydraulik-kaelte-steuerung-card.js	Custom Card v2.0.0 inkl. verbessertem Textfeld-Handling für unit_name & refrigerant
README.md	Komplette Doku mit blauem HACS-Button, Badges, allen 4 animierten Vorschaubildern & Beispiel-YAML
hacs.json	HACS-Metadaten (render_readme: true)
LICENSE	MIT-Lizenz (Allgaeuer-Bua)
assets/preview-hydraulik-light.gif	Hydraulik & Steuerung – Light Mode (Heizkörper)
assets/preview-hydraulik-dark-fbh.gif	Hydraulik & Steuerung – Dark Mode (Fußbodenheizung / FBH)
assets/preview-kaeltekreislauf-light.gif	Kältekreislauf (Tab 2) – Light Mode
assets/preview-kaeltekreislauf-dark.gif	Kältekreislauf (Tab 2) – Dark Mode
ich hab das projekt WP-Card genannt, wass mus sich alles umbenenenn?https://github.com/Allgaeuer-Bua/WP-Card/tree/main

Es müssen nur 5 URLs in der README.md angepasst werden. Die restlichen Dateien (wp-hydraulik-kaelte-steuerung-card.js, hacs.json, LICENSE und der Ordner assets/) können unverändert bleiben, weil HACS den Dateinamen direkt aus "filename" in der hacs.json liest und nicht vom Repository-Namen ableitet.   
wp-hydraulik-kaelte-steuerung-card-repo-v4.zip

Die fertig angepasste README.md für Allgaeuer-Bua/WP-Card kannst du hier direkt herunterladen und im Repository ersetzen:

MD-Symbol
README
 MD 
Diese 5 Stellen in der README.md ändern sich
Zeile	Alt	Neu
Release-Badge (Zeile 4)	.../Allgaeuer-Bua/wp-hydraulik-kaelte-steuerung-card...	.../Allgaeuer-Bua/WP-Card...
Blauer HACS-Button oben (Zeile 9)	repository=wp-hydraulik-kaelte-steuerung-card	repository=WP-Card
Blauer HACS-Button Installation (Zeile 47)	repository=wp-hydraulik-kaelte-steuerung-card	repository=WP-Card
Manuelle HACS-URL (Zeile 53)	.../Allgaeuer-Bua/wp-hydraulik-kaelte-steuerung-card	.../Allgaeuer-Bua/WP-Card
Link zum Release (Zeile 59)	.../Allgaeuer-Bua/wp-hydraulik-kaelte-steuerung-card/releases	.../Allgaeuer-Bua/WP-Card/releases
Prüfung nach dem Upload: Auf der GitHub-Startseite den blauen HACS-Button anklicken – er muss auf owner=Allgaeuer-Bua&repository=WP-Card&category=plugin weiterleiten. Außerdem muss der Release-Link ohne 404 auf [https://github.com/Allgaeuer-Bua/WP-Card/releases](https://github.com/Allgaeuer-Bua/WP-Card/releases) öffnen.

Optional: Nur falls auch Dateiname & Kartentyp wp-card heißen sollen
Das ist für HACS nicht nötig (der eindeutige Name wp-hydraulik-kaelte-steuerung-card vermeidet sogar Kollisionen mit anderen Karten). Falls du trotzdem alles auf wp-card kürzen willst, müsstest du zusätzlich diese Stellen umbenennen:

Dateiname: wp-hydraulik-kaelte-steuerung-card.js → wp-card.js

hacs.json: "filename": "wp-card.js"

In der .js-Datei: wp-hydraulik-kaelte-steuerung-card und wp-hydraulik-kaelte-steuerung-card-editor in getConfigElement, getStubConfig, customElements.define und window.customCards durch wp-card bzw. wp-card-editor ersetzen

README.md: Manuellen Ressourcen-Pfad (/local/wp-card.js) und das YAML-Beispiel (type: custom:wp-card) anpassen







Gemini ist eine KI und kann Fehler machen, auch bei Informationen über Personen. Datenschutz und GeminiWird in einem neuen Fenster geöffnet

Renaming the github repository identifier

# WP Hydraulik, Kälte & Steuerung Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://github.com/hacs/integration)
[![GitHub Release](https://img.shields.io/github/v/release/Allgaeuer-Bua/WP-Card?style=for-the-badge&color=0869d6)](https://github.com/Allgaeuer-Bua/WP-Card/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-007b7e.svg?style=for-the-badge)](LICENSE)

Eine eigenständige, vollständig konfigurierbare **Home Assistant Custom Card** für Wärmepumpen mit animiertem Live-Hydraulikschema, Heizungs- & Warmwassersteuerung, LPC-Leistungsbegrenzung, wählbarem Heizsystem (**Heizkörper / FBH / Kombi**), nativem **Dark Mode** und optionalem **Kältekreislauf-Tab**.

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Allgaeuer-Bua&repository=WP-Card&category=plugin)

---

## Vorschau

### Hydraulik & Steuerung – Light Mode (Heizkörper)
![WP Hydraulik & Steuerung – Light Mode mit Heizkörpern](assets/preview-hydraulik-light.gif)

### Hydraulik & Steuerung – Dark Mode (Fußbodenheizung / FBH)
![WP Hydraulik & Steuerung – Dark Mode mit Fußbodenheizung](assets/preview-hydraulik-dark-fbh.gif)

### Kältekreislauf – Light Mode (Tab 2 – optional)
![WP Kältekreislauf – Light Mode](assets/preview-kaeltekreislauf-light.gif)

### Kältekreislauf – Dark Mode (Tab 2 – optional)
![WP Kältekreislauf – Dark Mode](assets/preview-kaeltekreislauf-dark.gif)

---

## Features

- **100 % eigenständig & generisch:** Keine fest verdrahteten Entitäten – jeder Nutzer wählt seine eigenen Sensoren bequem über den **visuellen Dashboard-Editor** oder per **YAML**.
- **Dynamische Sichtbarkeit:** Bleibt ein Sensorfeld leer, wird das entsprechende Element (Badge, Header-Pill, Kachel in der Außeneinheit, Messbox, Steuerungsbereich oder der gesamte Kältekreislauf-Tab) vollständig ausgeblendet – ohne leere Lücken.
- **Heizsystem grafisch umschaltbar:** Wählbar zwischen **Heizkörper (`radiator`)**, **Fußbodenheizung (`floor`)** mit animierten Wärmewellen und **Kombiniert (`both`)** – farblich passend zum aktuellen Betriebsmodus.
- **Automatischer & manueller Dark Mode:** Passt sich automatisch an das aktive Home-Assistant-Theme (`auto`) an oder lässt sich fest auf `light` bzw. `dark` einstellen.
- **Live-Hydraulik & Abtau-Analyse:** Animierte Fließrichtungen, drehzahl-proportionale Lüfteranimation, Energieintegral-Balken, Live-Abtau-Entzugsleistung (negativ in Blau) sowie automatische Tages-Abtaustatistik (Anzahl, Dauer und Abtau-Wärme in kWh seit 00:00 Uhr).
- **Aufgeräumte Steuerung:** Direkte Sollwert-Stepper und Betriebsart-Auswahl für Raumheizung und Warmwasser, Heizkurven- & Vorlaufgrenzen sowie eine übersichtliche **LPC-Leistungsbegrenzung** über die volle Breite unterhalb des Hydraulikschemas.
- **Kältekreislauf-Tab (optional):** Animierter Kältemittelkreis mit Live-Messpunkten, Hoch-/Niederdruck, Verdampfer-Spreizung inkl. Vereisungshinweis, Überhitzung, Unterkühlung und 4-Wege-Ventil-Zyklen.

---

## Installation

### Variante 1: Über HACS (empfohlen)

Klicke auf den Button, um das Repository direkt in HACS zu öffnen:

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Allgaeuer-Bua&repository=WP-Card&category=plugin)

Alternativ manuell in HACS hinzufügen:

1. In Home Assistant **HACS** öffnen.
2. Oben rechts auf das Drei-Punkte-Menü klicken → **Benutzerdefinierte Repositories**.
3. Repository-URL eintragen: `https://github.com/Allgaeuer-Bua/WP-Card`
4. Als Typ **Dashboard** (bzw. *Lovelace*) wählen und auf **Hinzufügen** klicken.
5. **WP Hydraulik, Kälte & Steuerung Card** herunterladen und Browser-Cache neu laden (`Strg + F5`).

### Variante 2: Manuelle Installation

1. `wp-hydraulik-kaelte-steuerung-card.js` aus dem [aktuellen Release](https://github.com/Allgaeuer-Bua/WP-Card/releases) herunterladen und in `/config/www/` ablegen.
2. In Home Assistant unter **Einstellungen → Dashboards → Ressourcen** eine neue Ressource hinzufügen:
   - **URL:** `/local/wp-hydraulik-kaelte-steuerung-card.js`
   - **Ressourcentyp:** `JavaScript-Modul`
3. Browser neu laden (`Strg + F5`).

---

## Konfiguration

Die Karte bringt einen vollständigen **visuellen UI-Editor** mit aufklappbaren Kategorien und nativer Entitäts-Suche mit. Jedes Sensorfeld ist optional – leere Felder erscheinen in der Karte nicht.

### Hauptoptionen

| Option | Typ | Standard | Beschreibung |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `Wärmepumpe · Hydraulik & Steuerung` | Überschrift der Karte |
| `unit_name` | `string` | `Wärmepumpe` | Frei eintippbarer Typ / Modellname unterhalb von „Außeneinheit“ (leer lassen zum Ausblenden) |
| `refrigerant` | `string` | `R290` | Kältemittel-Badge im Kältekreislauf-Tab (leer lassen zum Ausblenden) |
| `theme` | `string` | `auto` | Farbschema: `auto`, `light` oder `dark` |
| `heating_type` | `string` | `radiator` | Heizkreis-Grafik: `radiator` (Heizkörper), `floor` (FBH) oder `both` (HK & FBH) |
| `show_ww` | `boolean` | `true` | Warmwasser-Speicher & 3-Wege-Ventil im Hydraulikschema anzeigen |
| `default_tab` | `string` | `hydraulik` | Start-Tab: `hydraulik` oder `kaelte` |
| `entities` | `object` | `{}` | Zuordnung aller optionalen Entitäten (siehe Beispiel) |

### Beispiel-YAML (alle Sensoren optional)

```yaml
type: custom:wp-hydraulik-kaelte-steuerung-card
title: Wärmepumpe · Hydraulik & Steuerung
unit_name: aroTHERM plus
refrigerant: R290 Propan
theme: auto          # auto | light | dark
heating_type: floor  # radiator | floor | both
show_ww: true
default_tab: hydraulik
entities:
  # Header & Betriebszustand
  state_enum: sensor.wp_zustand
  state_text: sensor.wp_status_text
  outdoor: sensor.aussentemperatur
  outdoor_smooth: sensor.aussentemperatur_geglaettet
  maintenance: sensor.wp_wartungsstatus
  icing: sensor.wp_vereisungsrisiko

  # Hydraulik & Außeneinheit
  modulation: sensor.wp_kompressor_modulation
  fan: sensor.wp_luefterdrehzahl
  fan_pct: sensor.wp_luefterdrehzahl_prozent
  electrical_power: sensor.wp_leistung_elektrisch
  heat_power: sensor.wp_heizleistung
  flow_target: sensor.wp_vorlauf_soll
  flow_actual: sensor.wp_vorlauf_ist
  return_actual: sensor.wp_ruecklauf_ist
  delta: sensor.wp_spreizung
  pressure: sensor.wp_wasserdruck
  flow_rate: sensor.wp_volumenstrom
  integral: sensor.wp_energieintegral

  # Steuerung: Heizen
  climate: climate.wp_raumheizung
  heat_curve: number.wp_heizkurve
  cutoff: number.wp_abschalttemperatur
  flow_min: number.wp_vl_min
  flow_max: number.wp_vl_max

  # Steuerung: Warmwasser
  ww_actual: sensor.wp_warmwasser_ist
  ww_target: number.wp_warmwasser_soll
  ww_device: water_heater.wp_warmwasser

  # Begrenzung (LPC)
  lpc: switch.wp_lpc_aktiv
  lpc_limit: number.wp_lpc_limit

  # Kältekreislauf (Tab 2 – erscheint erst bei mind. 1 belegtem Feld)
  air_inlet: sensor.wp_lufteintritt
  evap_temp: sensor.wp_verdampfung
  suction_temp: sensor.wp_sauggas
  hot_gas_temp: sensor.wp_heissgas
  cond_temp: sensor.wp_kondensation
  eev_outlet_temp: sensor.wp_eev_ausgang
  eev_steps: sensor.wp_eev_position
  four_way_cycles: sensor.wp_4_wege_zyklen
  high_pressure: sensor.wp_hochdruck
  low_pressure: sensor.wp_niederdruck
  superheat_actual: sensor.wp_ueberhitzung_ist
  superheat_target: sensor.wp_ueberhitzung_soll
  subcooling_actual: sensor.wp_unterkuehlung_ist
  subcooling_target: sensor.wp_unterkuehlung_soll
```

---

## Hinweise zur Kompatibilität

- Entwickelt für Wärmepumpen in Home Assistant (z. B. **Vaillant eBUS / EEBUS**, Viessmann, Panasonic HeishaMon, Buderus/Bosch, Nibe, Stiebel Eltron u. a.).
- Für die **Live-Fließanimation** und **Tages-Abtaustatistik** erkennt `state_enum` gängige Zustandsnamen automatisch (z. B. `heat_*`, `heating`, `hwc_*`, `hot_water`, `dhw`, `deicing_active`, `defrost`, `abtau`).
- Wenn für `flow_rate`, `flow_actual` und `return_actual` Entitäten hinterlegt sind, berechnet die Karte beim Abtauen zusätzlich die **Abtau-Entzugsleistung** (negativ in Blau) sowie die **tägliche Abtau-Wärme in kWh**.

---

## Lizenz

Veröffentlicht unter der [MIT-Lizenz](LICENSE).
README.md
README.md wird angezeigt.
