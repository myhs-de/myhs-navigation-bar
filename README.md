# Kachel-Navbar

Schwebende Navigationsleiste für Home Assistant, zum Tippen und Ziehen.

- Eine Leiste für das ganze Dashboard: bleibt beim Seitenwechsel stehen und blendet nicht mit über
- Kapsel lässt sich mit dem Finger verschieben und rastet auf dem nächsten Icon ein
- Ausgewähltes Icon wird gefüllt
- Blendet sich bei offenen Pop-ups (`#…`) aus
- Bleibt auch im hellen Modus dunkel

## Installation über HACS

1. HACS öffnen, oben rechts ⋮ → **Benutzerdefinierte Repositories**.
2. Adresse dieses Repositorys eintragen, Typ **Dashboard**, hinzufügen.
3. **Kachel-Navbar** suchen und herunterladen, danach die Seite neu laden.

## Verwendung

Die Karte in jede Ansicht einfügen, in der die Leiste erscheinen soll:

```yaml
type: custom:kachel-navbar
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
type: custom:kachel-navbar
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
