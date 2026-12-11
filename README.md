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
- Für die **Live-Fließanimation** und **Tages-Abtaustatistik** erkennt `state_enum` gängige Zustandsnamen automatisch (z. B. `heat_*`, `heating`, `hwc_*`, `hot_water`, `dhw`, `deicing_active`, `defrost`, `abtau`, `enteis`).
- **Abtauzeit & Abtau-Wärme:** Die tägliche Abtau-Anzahl und -Dauer werden direkt aus dem Verlauf von `state_enum` berechnet. Für die **Abtau-Wärme (kWh)** sowie den **Live-Abtau-Entzug** benötigt die Karte `flow_rate` (`l/h`, `l/min` oder `m³/h`), `flow_actual` und `return_actual` (während `RL > VL`) – oder alternativ einen `heat_power`-Sensor, der beim Abtauen negative Werte liefert. Alle verwendeten Entitäten müssen im Home-Assistant-**Recorder** aufgezeichnet werden.
- **Steuerung & Nur-Lesen-Sensoren:** Felder wie Heizkurve, Abschalttemperatur, VL min/max, Raum SOLL, WW SOLL, Betriebsart WW oder LPC akzeptieren neben schreibbaren Entitäten (`climate`, `number`, `select`, `switch`) auch reine **`sensor`- / `binary_sensor`-Entitäten** (z. B. read-only eBUSd/MQTT) und stellen diese automatisch im Nur-Lesen-Modus dar.

---

## Lizenz

Veröffentlicht unter der [MIT-Lizenz](LICENSE).
