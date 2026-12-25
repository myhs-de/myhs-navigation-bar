# MYHS Navigation Bar

Schwebende Navigationsleiste für Home Assistant, zum Tippen und Ziehen.

- Eine Leiste für das ganze Dashboard: bleibt beim Seitenwechsel stehen und blendet nicht mit über
- Kapsel lässt sich mit dem Finger verschieben und rastet auf dem nächsten Icon ein
- Ausgewähltes Icon wird gefüllt
- Blendet sich bei offenen Pop-ups (`#…`) aus
- Bleibt auch im hellen Modus dunkel

## Installation über HACS

1. HACS öffnen, oben rechts ⋮ → **Benutzerdefinierte Repositories**.
2. Adresse dieses Repositorys eintragen, Typ **Dashboard**, hinzufügen.
3. **MYHS Navigation Bar** suchen und herunterladen, danach die Seite neu laden.

Im Editor heißen die Karten **MYHS Navigation** und **MYHS Kopfleiste**.

## Neu in 1.6.0

- Neue Bezeichnungen im YAML-Code, z. B. `custom:myhs-navigation-bar`. Die bisherigen (`custom:kachel-navbar`) funktionieren weiter

## Verwendung

Die Karte in jede Ansicht einfügen, in der die Leiste erscheinen soll:

```yaml
type: custom:myhs-navigation-bar
routes:
  - icon: local:star
    url: /dashboard-mobil/favoriten
  - icon: local:house-add
    url: /dashboard-mobil/zentral
  - icon: local:door-open
    url: /dashboard-mobil/gebaude
  - icon: local:octagon
    url: /dashboard-mobil/gewerke
```

| Option | Bedeutung | Standard |
|---|---|---|
| `routes` | Liste der Icons mit `icon` und `url` | – |
| `routes[].hold_action` | Aktion beim Gedrückthalten (0,5 s), z. B. Pop-up öffnen oder Szene starten | – |
| `routes[].icon_selected` | anderes Icon, wenn ausgewählt | – |
| `routes[].name` | Name für die Vorlesefunktion | – |
| `margin` | Abstand links und rechts in px | `24` |
| `bottom` | Abstand unten in px | `19.2` |
| `haptic` | Vibration in der App | `true` |

### Aktion beim Gedrückthalten

```yaml
type: custom:myhs-navigation-bar
routes:
  - icon: local:house-add
    url: /dashboard-mobil/zentral
    hold_action:
      action: navigate
      navigation_path: /dashboard-mobil/zentral#lichtzentral
  - icon: local:octagon
    url: /dashboard-mobil/gewerke
    hold_action:
      action: perform-action
      perform_action: light.turn_off
      target:
        entity_id: all
```

Möglich sind alle Aktionen aus Home Assistant: `navigate`, `perform-action`, `more-info`, `assist`, `url`, `fire-dom-event`.

`star`, `house-add`, `door-open` und `octagon` (mit oder ohne `local:`) sind fest eingebaut, als Linie und gefüllt. Bei allen anderen Icons lässt sich die gefüllte Variante über `icon_selected` angeben.

# Kopfleiste

Feste Kopfleiste, in derselben Datei enthalten: runder Button links, Titel, Pille rechts.

```yaml
type: custom:myhs-navigation-header
title: Favoriten
items:
  - entity: sensor.aussentemperatur_visuell
    tap_action:
      action: navigate
      navigation_path: '#wetter'
  - entity: binary_sensor.fenster_zentral
    icon: local:bell
    tap_action:
      action: navigate
      navigation_path: /dashboard-mobil/ereignisse
```

| Option | Bedeutung | Standard |
|---|---|---|
| `title` | Titel | – |
| `button` | `menu`, `back`, `action` (eigene Aktion) oder `none` | `menu` |
| `button_icon` | Icon des Buttons | je nach Art |
| `button_action` / `button_hold_action` | Aktion beim Tippen (nur bei `action`) / Gedrückthalten | – |
| `items` | Inhalte der Pille, ohne `icon` wird der Wert angezeigt | – |
| `items[].entity`, `icon`, `tap_action`, `hold_action`, `name` | wie in Home Assistant üblich | – |
| `items[].active_color` | Farbe, wenn die Entität an ist, z. B. `var(--custom_red)` | – |
| `items[].decimals` | Nachkommastellen bei Temperaturen | `0` |
| `top` | Abstand der Buttons oben in px | `56` |
| `margin` | Abstand links und rechts in px | `17` |
| `haptic` | Vibration in der App | `true` |
