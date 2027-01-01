![MYHS Navigation Bar](images/banner.png)

# MYHS Navigation Bar

Schwebende Navigationsleiste und feste Kopfleiste für Home Assistant. Damit fühlt sich dein Dashboard am Handy wie eine richtige App an.

- **Bleibt stehen:** eine Leiste für das ganze Dashboard, ohne Flackern beim Seitenwechsel
- **Ziehen statt nur tippen:** Die Kapsel folgt dem Finger und rastet auf dem nächsten Icon ein
- **Gedrückt halten** startet eine eigene Aktion, z. B. alle Lichter aus
- **Kopfleiste** mit Menü- oder Zurück-Button, Titel und Pille für Werte und Meldungen
- **Pop-ups:** Bei offenen Pop-ups (`#…`) blendet sich die Navigationsleiste aus

![Vorschau hell und dunkel](images/vorschau.png)

| Karte | Typ |
|---|---|
| MYHS Navigation | `custom:myhs-navigation-bar` |
| MYHS Kopfleiste | `custom:myhs-header-card` |


### Gemeinsame Akzentfarbe (Header und Navbar)

Für alle Header und Navigationsleisten im aktiven Theme eine einzige Variable setzen (Standard bleibt im neuen Design Grün):

```yaml
myhs-navigation-accent: "#03A9F4"  # Home Assistant Blau
# Alternativ: "var(--primary-color)"
```

Optional `myhs-header-accent` oder `myhs-navbar-accent` als separaten Theme-Wert setzen. Pro Karte kann man im visuellen Editor unter „Akzentfarbe“ einen Hexwert (z. B. `#03A9F4`), `primary` oder eine CSS-Variable einstellen. YAML-Beispiel:

```yaml
type: custom:myhs-header-card
title: Favoriten
accent_color: "#03A9F4"
```

Das gleiche Feld `accent_color` ist in `custom:myhs-navigation-bar` verfügbar. Leer = Theme folgen. Die Symbolfarbe auf einem Hex-/RGB-Akzent wird zwischen Schwarz und Weiß anhand des Kontrasts gewählt; mit `accent_icon_color` oder der Theme-Variable `myhs-navigation-accent-foreground` ist sie optional explizit einstellbar. Der Akzent ändert nur den Navigations-/Suchbutton, nicht die Gerätefarben.


## Installation

[![In HACS öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=myhs-de&repository=myhs-navigation-bar&category=plugin)

Oder von Hand:

1. In HACS oben rechts ⋮ → **Benutzerdefinierte Repositories** öffnen.
2. `https://github.com/myhs-de/myhs-navigation-bar` eintragen, Typ **Dashboard**.
3. **MYHS Navigation Bar** herunterladen und Home Assistant neu laden.

Danach „Karte hinzufügen“ öffnen und nach **MYHS** suchen.

## Navigationsleiste

Die Karte in jede Ansicht einfügen, in der die Leiste erscheinen soll:

```yaml
type: custom:myhs-navigation-bar
```

Mehr ist nicht nötig. Die vier Icons sind vorgegeben und zeigen auf das Dashboard, in dem die Karte liegt:

| Icon | Ansicht (Pfad) |
|---|---|
| `local:star` | `favoriten`, sonst die Startseite des Dashboards |
| `local:house-add` | `zentral` |
| `local:rooms` | `gebaude`, `gebaeude`, `raeume`, `raume` oder `räume` |
| `local:categories` | `gewerke` oder `kategorien` |

Passt kein Pfad, zählt der Titel der Ansicht. Für andere Icons oder Ziele eine eigene Liste angeben, sie ersetzt die Vorgabe komplett:

```yaml
type: custom:myhs-navigation-bar
routes:
  - icon: local:star
    url: /dashboard-mobil/favoriten
  - icon: local:house-add
    url: /dashboard-mobil/zentral
```

Ausgewählt zeigen die vier Icons ihre gefüllte Version (`local:star-filled`, `local:house-add-filled`, `local:rooms-filled`, `local:categories-filled`). Alle acht sind in der Karte enthalten, es müssen keine Dateien kopiert werden.

Fehlt bei einem Eintrag das `icon`, gilt das vorgegebene an dieser Stelle (1. Stern, 2. Haus, 3. Räume, 4. Gewerke).

| Option | Bedeutung | Standard |
|---|---|---|
| `routes` | eigene Liste der Icons mit `icon` und `url` | vier Icons, siehe oben |
| `routes[].hold_action` | Aktion beim Gedrückthalten (0,5 s), z. B. Pop-up öffnen oder Szene starten | – |
| `routes[].icon_selected` | anderes Icon, wenn ausgewählt | – |
| `routes[].name` | Name für die Vorlesefunktion | – |
| `margin` | Abstand links und rechts in px | `16` im Referenzdesign, sonst `24` |
| `bottom` | Abstand unten in px | mindestens `32` im Referenzdesign (Safe Area), sonst `19.2` |
| `reference_style` | Referenzdesign pro Navigationsleiste aktivieren/deaktivieren | folgt Theme |
| `show_back` | leer: automatisch auf Unterseiten im Referenzdesign; `true`: immer; `false`: nie | automatisch |
| `back_path` | Rückfallziel des separaten Zurück-Buttons bei unbekanntem Verlauf (Pfad im selben Dashboard) | übergeordneter Tab |
| `haptic` | Vibration in der App | `true` |

**Zurück-Navigation:** Ab 1.66.2 führt der separate Zurück-Button bei bekanntem internem Verlauf zur vorherigen Ansicht einschließlich Popup-Hash zurück. Bei einem Direktaufruf oder nicht sicher zuordenbarem Verlauf dient `back_path` weiterhin als Rückfallziel. Keine YAML-Änderung nötig.

### Aktion beim Gedrückthalten

```yaml
type: custom:myhs-navigation-bar
routes:
  - icon: local:house-add
    url: /dashboard-mobil/zentral
    hold_action:
      action: navigate
      navigation_path: /dashboard-mobil/zentral#lichtzentral
  - icon: local:categories
    url: /dashboard-mobil/gewerke
    hold_action:
      action: perform-action
      perform_action: light.turn_off
      target:
        entity_id: all
```

Möglich sind alle Aktionen aus Home Assistant: `navigate`, `perform-action`, `more-info`, `assist`, `url`, `fire-dom-event`.

Alle anderen Icons nimmt die Karte aus Home Assistant (`mdi:`, `local:` usw.). Soll ein anderes als die vier vorgegebenen Icons ausgewählt gefüllt sein, die gefüllte Variante über `icon_selected` angeben.

## Kopfleiste

Feste Kopfleiste, in derselben Datei enthalten: links Menü und Temperatur, Titel in der Mitte, rechts runde Buttons.

```yaml
type: custom:myhs-header-card
title: Favoriten
```

Menü-Button, Außentemperatur (klassisches Design) und Suche sind vorgegeben, samt Icons. Die Temperatur kommt von `sensor.aussentemperatur_zentral` (anders über `temperature`) und führt zu `#wetter`; die Suche öffnet Assist.

Für Unterseiten mit Zurück-Button:

```yaml
type: custom:myhs-header-card
title: Beleuchtung
button: back
```

In einem Bubble-Pop-up als erste Karte, mit Schließen-Button und drei Punkten:

```yaml
type: custom:myhs-header-card
title: Licht Bad
button: close
items:
  - icon: more
    tap_action:
      action: url
      url_path: hue://
```

| Option | Bedeutung | Standard |
|---|---|---|
| `title` | Titel | – |
| `title_action` | Aktion beim Tippen auf den Titel | – |
| `full_height` | Pop-up am Handy bis an den oberen Bildschirmrand, `false` = Abstand aus der Bubble Card | `true` |
| `tint` | Farbschein oben im Pop-up: `yellow`, `amber`, `orange`, `red`, `pink`, `purple`, `blue`, `cyan`, `green`, `light_green` oder `none` | am Titel erkannt |
| `title_align` | Titel `left` oder `center` | `left` im Referenzdesign, sonst `center` |
| `entity` | Ohne `title`: der Name dieser Entität steht als Titel | – |
| `button` | `menu`, `back`, `close` (Pop-up), `action` (eigene Aktion) oder `none` | `menu` |
| `button_icon` | Anderes Icon des Buttons | vorgegeben |
| `button_action` / `button_hold_action` | Aktion beim Tippen (nur bei `action`) / Gedrückthalten | – |
| `temperature` | Andere Entität für die Außentemperatur | `sensor.aussentemperatur_zentral` |
| `pipeline_id` | Assist-Pipeline der Suche | bevorzugte |
| `items` | Eigene Inhalte: mit `icon` runder Button rechts, ohne `icon` Wert links | Temperatur, Suche (bei `button: menu`) |
| `items[].entity`, `icon`, `tap_action`, `hold_action`, `name` | wie in Home Assistant üblich | – |
| `items[].color` | Farbe des Icons, solange die Entität an ist | Theme-Hervorhebung |
| `items[].highlight` | `true` = Icon immer gefärbt, `false` = nie | – |
| `items[].active_color` | Farbe, wenn die Entität an ist, z. B. `var(--custom_red)` | – |
| `items[].decimals` | Nachkommastellen bei Temperaturen | `0` |
| `logo` | MYHS-Logo statt des Titels, auch ein eigenes Bild wie `/local/logo.png` oder Symbol wie `mdi:home` möglich | `false` im Referenzdesign; sonst `true` bei `button: menu` |
| `reference_style` | Referenzdesign pro Karte erzwingen (`true`) oder abschalten (`false`) | folgt Theme |
| `top` | Abstand der Buttons oben in px | wie iOS |
| `margin` | Abstand links und rechts in px | `14` |
| `haptic` | Vibration in der App | `true` |

### MYHS Referenzdesign (Light, System, Dark, Wallpaper)

Ab Version **1.51.0** übernehmen Kopfleiste und Navigationsleiste automatisch das Referenzdesign der MYHS-Entity-Card, wenn das gewählte Theme `myhs-loxone-reference: "1"` setzt. Es ist kein neuer Kartentyp und keine Änderung bestehender Dashboard-Karten nötig.

- Titel links neben Menü-/Zurück-/Schließen-Button, einfarbig und semibold bei 28 px Schriftgröße / 36 px Zeilenhöhe. Lange Namen werden mit Auslassungspunkten gekürzt, nicht verkleinert. Standardmäßig der konfigurierte Seitentitel statt des MYHS-Logos.
- Such-/Assist-Button in Hellgrün mit schwarzem Symbol; andere Symbole und Titel passen sich der Textfarbe des Themes an.
- Keine automatische Außentemperatur in der Referenz-Kopfleiste; explizit konfigurierte Werte unter dem Titel, weitere Buttons, Aktionen und explizite Logos bleiben erhalten.
- Tab-Bar: schwarze Kapsel (bei vier Tabs ca. 280 × 66 px), graue inaktive Icons, grüne Auswahl mit schwarzem Symbol; auf Unterseiten separater Zurück-Button und letzte bekannte übergeordnete Auswahl. Wischen, Tippen, Gedrückthalten und benutzerdefinierte Ziele bleiben erhalten.
- Der Hintergrund entspricht weiterhin dem Hintergrund der Ansicht; auch Pop-up-Kopfleisten werden angepasst.

Bestehende Themes ohne die Referenzvariable behalten ihren bisherigen Look (einschließlich der automatischen Außentemperatur). Mit `reference_style: true` bzw. `false` lässt sich das Design pro Kopf-/Navigationsleiste unabhängig vom Theme aktivieren bzw. deaktivieren. Bei Bedarf kann über `show_back: false` der zusätzliche Zurück-Button der Tab-Bar deaktiviert werden. `title_align: center` und explizite `logo`-Angaben werden weiterhin unterstützt.

Die optionale lokale Referenzschrift (dieselben WOFF-Dateien wie bei MYHS Entity Card) wird verwendet, falls vorhanden; andernfalls greift die Theme-/Systemschrift. Es werden keine Schriften oder Wallpaper mitgeliefert.

### MYHS Pop-ups im Referenzdesign (ab 1.53.0)

Die vorhandenen MYHS-Pop-ups übernehmen in den vier Referenz-Themes eine gemeinsame Detailfläche: 16 px seitlicher Standardabstand, 8 px Zeilen- und 12 px Spaltenabstand, flache Listen mit 14 px Eckenradius und passende Schriftgewichte. In allen Referenz-Pop-ups erscheint links ein Zurück-Pfeil statt eines X; rechts sind die runden Aktionsfelder 48 px groß. Abschnittsüberschriften nutzen 13 px Semibold in gedämpfter Textfarbe; die Bedienleisten 55 px Höhe. Auch verschachtelte Pop-ups folgen dem aktiven hellen oder dunklen Modus. Im Wallpaper-Modus bleibt das Bild auf dem Dashboard; Detailfenster nutzen die lesbare Detailfläche des Themes. Die vorhandene Kategoriefärbung, Kartenpositionen, Aktionen und explizite Gestaltung bleiben erhalten.

Das Design wird durch `myhs-loxone-reference: "1"` aktiviert. Pro Pop-up kann es bei Bedarf mit `reference_style: false` deaktiviert werden. Für einheitliche Auswahlkacheln und Gerätesteuerungen werden MYHS Control Card ab 1.8.0 und MYHS Entity Card ab 1.99.0 empfohlen. Manuell gestaltete Fremdkarten behalten ihr eigenes Layout.

| Theme-Variable | Standard im Referenzdesign |
|---|---|
| `myhs-header-accent` | `#8DFF70` |
| `myhs-header-reference-title-size` | `28` (px, ohne viewportabhängige Skalierung) |
| `myhs-navbar-accent` | `#8DFF70` |
| `myhs-header-reference-button` | `transparent` |

## Weitere MYHS-Karten

- [MYHS Entity Card](https://github.com/myhs-de/myhs-entity-card): Kacheln für einzelne Geräte
- [MYHS Control Card](https://github.com/myhs-de/myhs-control-card): große Auswahlkacheln für Szenen, Modi und Räume

Ältere Bezeichnungen wie `custom:kachel-navbar` funktionieren weiter. Alle Änderungen stehen im [Änderungsprotokoll](CHANGELOG.md).

## MYHS Pop-up

Pop-up ohne Bubble Card. Es liegt wie bisher in der Ansicht und öffnet sich über seine Adresse, zum Beispiel mit `navigation_path: "#licht"`.

```yaml
type: custom:myhs-popup-card
hash: "#licht"
cards:
  - type: custom:myhs-header-card
    title: Licht
    button: close
```

| Option | Bedeutung | Vorgabe |
|---|---|---|
| `hash` | Adresse des Pop-ups | nötig |
| `cards` | Karten im Pop-up, Breite über `grid_options` | – |
| `effect` | `fade` = einblenden, `page` = wie eine Unterseite, `none` = ohne | `fade` |
| `styles` | eigenes CSS, z. B. aus einem Bubble-Pop-up (ohne `${…}`-Vorlagen) | – |

### Einmal anlegen, überall öffnen

Ein Pop-up muss nur in einer Ansicht liegen. `navigation_path: "#licht"` öffnet es aus jeder anderen Ansicht, die Seite dahinter bleibt stehen. Gesucht wird zuerst in der eigenen Ansicht, dann im ganzen Dashboard, dann in den anderen Dashboards.

### Untermenüs

Ein Pop-up in den `cards` eines anderen ist ein Untermenü. Es erscheint nicht als Karte, sondern öffnet sich über seine Adresse. Der Pfeil oben links führt zurück.

```yaml
type: custom:myhs-popup-card
hash: "#fernseher"
cards:
  - type: custom:myhs-header-card
    title: Fernseher
    button: close
  - type: button
    name: Senderliste
    tap_action:
      action: navigate
      navigation_path: "#sender"
  - type: custom:myhs-popup-card
    hash: "#sender"
    cards:
      - type: custom:myhs-header-card
        title: Senderliste
        button: close
```

Vorhandene Bubble-Pop-ups: nur `type: custom:bubble-card` in `type: custom:myhs-popup-card` ändern, übrige Bubble-Optionen werden ignoriert.


### 1.54.0

- Gemeinsame Popup-Abstände, 54 px Toolbar, 63 px Standardzeilen sowie 72 px zweizeilige Detailzeilen.
- Passende Maße für Raum-/Gewerke- und zentrale Ansichten; abgestimmt auf MYHS Entity Card 1.100.0 und Control Card 1.9.0.


### 1.55.0

- Audio-Popups reservieren die verfügbare Bildschirmhöhe für Kopfzeile und Player. Der äußere Popup-Container scrollt nicht; nur die mittlere Medienliste im Audioplayer scrollt.
- Die übrigen Popups behalten ihre normale Scrollfunktion.

### 1.57.0

Shared 44px control size across pop-ups; separate dashboard and popup heading tokens; improved heading contrast; audio scrolling and configurable navigation accent unchanged.

### 1.58.0

Central popup layout detection (explicit popup_layout: central or hash ending in zentral); full-width wrappers, spacing shared with the existing detail theme; media player scroll behavior retained.

### 1.60.0
- Separater Zurück-Button mit expliziter Anzeige und sicherem Rücksprungziel innerhalb des Dashboards.
- Übergeordneter Tab auch bei direktem Öffnen einer Unterseite aktiv; responsive Anordnung und Theme-Farben für den Zurück-Button.

### 1.65.0 – Header ohne Glocke

Die Ereignis-Glocke ist vollständig entfernt. Alte Optionen `show_events`, `events_entity`, `events_color` werden nicht mehr verwendet; alte Glocken-Icons in `items` werden ignoriert. Suche, eigene andere Inhalte und der restliche Header bleiben erhalten.

### 1.61.0 – Animierter Zurück-Button

Der separate Zurück-Button bleibt im gemeinsamen Navbar-Layout und wird auf Unteransichten mit einer weichen 240-ms-Animation ein- bzw. ausgefahren. Die Tab-Auswahl bleibt auch während der Breitenänderung korrekt positioniert. Der neutrale runde MYHS-Button verwendet einen mittig ausgerichteten Pfeil und die bisherigen Theme-Farben. Bei aktivierter Einstellung für reduzierte Bewegung wird die Animation abgeschaltet. `show_back` und `back_path` bleiben kompatibel.

### 1.62.0 – Einheitlicher Zurück-Button

Die Größe und Fläche des runden Zurück-Buttons folgen standardmäßig der Navbar, ohne den früheren Systemkarten-Rand. Die Animation aus 1.61 bleibt aktiv. `--myhs-navbar-surface` passt die gemeinsame Grundfarbe optional an; `--myhs-navbar-back-surface` und `--myhs-navbar-back-ink` sind optionale separate Farbwerte. Die alten Back-Systemkarten-Variablen wirken nicht mehr auf die Navbar.


### Gerätelokale MYHS-Darstellung (ab 1.64.0)

Zusammen mit `custom:myhs-appearance-card` aus MYHS Entity Card 1.138.0 übernimmt die Navigation die eigene, aus dem Wallpaper ermittelte oder Theme-Akzentfarbe der jeweiligen WebView. Die gerätelokale Auswahl hat Vorrang vor optionalen kartenweisen Akzentfarben; die Icon-Farbe wird kontrastabhängig bestimmt. Ein Wechsel wird sofort auch bei bereits sichtbarer Kopfleiste/Navbar übernommen. Der Hauptheader kann neutral oder als Akzentfläche erscheinen (bei Wallpaper neutral). Ohne aktivierte Darstellungskarte gelten die bisherigen Einstellungen unverändert.

### Standard-Icons und Kartendesign

Der visuelle Editor benötigt keine separate Kartendesign-Auswahl. Bestehende explizite YAML-Optionen (z. B. `reference_style`) bleiben erhalten. Registrierte `local:`-Icons werden als Standard bevorzugt; individuell eingestellte Icons werden nicht überschrieben. Ohne passende lokale Zuordnung bleibt der bestehende Fallback erhalten.
