# Änderungen – MYHS Navigation Bar

## 1.66.2

- Navigation: Der separate Zurück-Button kehrt über einen bekannten internen Verlauf zur vorherigen Ansicht einschließlich geöffnetem Pop-up zurück. Auch aufeinanderfolgende Rücksprünge und verifizierte andere Lovelace-Dashboards werden unterstützt.
- Bei Direktaufrufen oder unbekanntem Verlauf bleibt das konfigurierte `back_path` als sicheres Rückfallziel erhalten. Vorhandenes Design, Tab-Auswahl und Animationen bleiben unverändert.
- Ergänzt: Regressionstests für Popup-Rücksprünge, mehrstufige Navigation, Direktaufrufe und ältere WebViews.

## 1.66.1

- Hotfix: stabile Header- und Navbar-SVG-Darstellung von 1.65.0 wiederhergestellt. Keine asynchronen Icon-Elementwechsel; Suchsymbol, Tab-Leiste, Positionierung und vorhandene Konfigurationen bleiben stabil. Vereinfachte Editoren bleiben erhalten.

## 1.66.0

- Vereinfachte visuelle Editoren ohne separate Kartendesign-Auswahl; bestehende YAML-Überschreibungen bleiben erhalten.
- Registrierte lokale Icons als Standard, individuelle Icons bleiben erhalten. Wo kein passendes lokales Symbol verfügbar ist, bleibt der bisherige Fallback.

## 1.65.0

- Header: Glocke vollständig entfernen, auch in alten eigenen Item-Listen. Veraltete Glocken-Einstellungen aus dem visuellen Editor entfernen; Suche und andere Inhalte erhalten.

## 1.64.0

- Gerätelokale Akzentfarben für Navbar und Suchbutton aus der MYHS-Darstellungskarte mit Kontrastfarbe und sofortigem Refresh; optionaler Akzentflächen-Header auf Hauptansichten. Bestehende Karten ohne lokale Darstellungswahl verhalten sich unverändert.

## 1.63.0

- Visuelle Editoren: Design und Zurück-Button mit Automatik-Auswahl, nicht verwendete Kopfleistenfelder ausblenden, Titel-Entität und Assist-Pipeline ergänzen, Popup-Layout und CSS direkt bearbeiten. Bestehende versteckte Einstellungen bleiben erhalten.

## 1.62.0

- Korrigierter Zurück-Button: gleiche Höhe und Fläche wie Navbar, kein grauer Kartenrand, zentrierter Chevron, bestehende Ein-/Ausfahranimation bleibt erhalten.
- Optionale separate Navbar-Farbvariablen statt der bisherigen Systemkarten-Farben.

## 1.61.0

- Separater Zurück-Button mit weicher Ein- und Ausfahranimation (240 ms), stabiler Tab-Kapsel bei Größenänderungen, einheitlichem MYHS-Pfeil und Unterstützung reduzierter Bewegung.
- Kein Zurücksetzen des Buttons bei Wechseln zwischen Unteransichten; unsichtbarer Button nicht fokussierbar.

## 1.60.0
- Fix: explizites `show_back: true` funktioniert auch bei einer als Tab konfigurierten Unterseite.
- Neues optionales `back_path`; sichere Navigation zu übergeordneten Dashboard-Ansichten ohne externe Browser-History.
- Separate responsive Schaltfläche mit Theme-Farben und Fokusrahmen.

## 1.59.0

- Header: Ereignis-Glocke über `show_events: false` ausblendbar; visueller Editor unterstützt den Schalter.

## 1.58.0

- Central popup layout detection (explicit popup_layout: central or hash ending in zentral); full-width wrappers, spacing shared with the existing detail theme; media player scroll behavior retained.

## 1.57.0

- Shared 44px control size across pop-ups; separate dashboard and popup heading tokens; improved heading contrast; audio scrolling and configurable navigation accent unchanged.

## 1.56.0

- Gemeinsame frei wählbare Akzentfarbe für Header-Suche und aktiven Navbar-Tab, per Theme oder pro Karte im visuellen Editor.
- Kontrastfarbe für Hex-/RGB-Akzente, Live-Theme-Wechsel und korrekter Farbwechsel zwischen Ansichten; alter grüner Standard bleibt erhalten.

## 1.55.0

- Audio-Popups reservieren die verfügbare Bildschirmhöhe für Kopfzeile und Player. Der äußere Popup-Container scrollt nicht; nur die mittlere Medienliste im Audioplayer scrollt.
- Die übrigen Popups behalten ihre normale Scrollfunktion.

## 1.54.0

- Gemeinsame Popup-Abstände, 54 px Toolbar, 63 px Standardzeilen sowie 72 px zweizeilige Detailzeilen.
- Passende Maße für Raum-/Gewerke- und zentrale Ansichten; abgestimmt auf MYHS Entity Card 1.100.0 und Control Card 1.9.0.

## 1.53.0

- Referenz-Pop-ups zeigen immer den Zurück-Pfeil, auch in der ersten Ebene. Bisherige Aktionen und verschachtelte Navigation bleiben erhalten.
- Detailgrößen nach den Licht-/Klima-Referenzen: 48 px runde Kopfaktionen, 55 px Bedienleisten, 64 px Listenzeilen, 13 px Abschnittsüberschriften, gemeinsame Abstands-, Schalter- und Auswahlflächenvariablen.
- Helle und dunkle Detailpalette in allen vier Themes. Rückkehr zum bisherigen Stil über `reference_style: false`.

## 1.52.0

- Gemeinsame Detailflächen für sämtliche MYHS-Pop-ups im Light-, System-, Dark- und Wallpaper-Referenzdesign, einschließlich Untermenüs.
- 16 px Standard-Seitenabstand, 12 px Rasterabstand, 14 px Kartenradius und einheitliche Typografie. Pop-up-Karten erben die flache Detailpalette.
- Integration der MYHS Control Card 1.7.0; vorhandene Entity Cards, Kategorien, Routen, Aktionen und individuelle Kartenkonfigurationen bleiben erhalten.
- Theme-Wechsel werden übernommen; die früheren Themes und der bestehende Pop-up-Mechanismus bleiben kompatibel.

## 1.51.0

- Referenz-Kopfleiste: keine automatische Außentemperatur mehr; Titel in Semibold mit festen 28 px / 36 px Zeilenhöhe, keine automatische Schriftverkleinerung bei langen Titeln.
- Referenz-Navigationsleiste: kompakte schwarze Tab-Bar mit 66 px Höhe, grauen Icons und hellgrüner Auswahl; beim Haus-Tab einfaches Haus-Symbol.
- Unterseiten: separater runder Zurück-Button, letzte bekannte übergeordnete Tab-Auswahl bleibt sichtbar. Optional mit `show_back: false` deaktivierbar.
- Die vier Referenz-Themes aktivieren die neue Tab-Bar automatisch. Konfigurierte Routen, Halteaktionen und alte Themes bleiben erhalten.

## 1.50.0

- Kopfleiste: Automatisches Referenzdesign für die MYHS Light-, System-, Dark- und Wallpaper-Themes (`myhs-loxone-reference: "1"`).
- Linksbündiger Seitentitel, Semibold-Typografie, schlanke Menü-Icons, grüne Suche und passende helle/dunkle Textfarben.
- Temperatur und eigene Werte bleiben unter dem Titel zugänglich; vorhandene Aktionen, Pop-up-Navigation und explizite Logos bleiben erhalten.
- Optionaler Schalter `reference_style` für einzelne Kopfleisten; alle bisherigen Themes bleiben unverändert.

## 1.48.0

- Pop-up: Jedes MYHS Pop-up muss nur noch einmal angelegt sein. `navigation_path: "#name"` öffnet es aus jeder Ansicht und aus jedem anderen Dashboard, die Seite dahinter bleibt stehen. Liegt in der eigenen Ansicht eines mit derselben Adresse, hat dieses Vorrang
- Pop-up: Untermenüs. Ein Pop-up kann in den `cards` eines anderen liegen, z. B. Senderliste und Programm im Fernseher. Beim Bearbeiten klappt es dort eine Ebene tiefer auf
- Kopfleiste: Aus einem anderen Pop-up geöffnet zeigt der Knopf oben links einen Pfeil zurück statt des Kreuzes
- Kopfleiste: Führt der Titel zu der Ansicht, die schon offen ist, passiert beim Tippen nichts mehr (bisher schloss sich das Pop-up)

## 1.47.0

- Kopfleiste: Schein um das Logo im Theme einstellbar, z. B. `myhs-header-logo-glow: "drop-shadow(0 0 5px rgba(255, 255, 255, 0.4))"` (vorgegeben ohne)

## 1.46.0

- Kopfleiste: Das vorgegebene Logo der Hauptansichten ist jetzt der Schriftzug MYHS ohne Haus, größer lesbar und in der Textfarbe des Themes. Breite im Theme: `myhs-header-logo-width` (vorgegeben 76)

## 1.45.0

- Kopfleiste: `logo` nimmt auch ein eigenes Bild, z. B. `logo: /local/logo.png`. Größte Breite und Höhe im Theme: `myhs-header-logo-width` (vorgegeben 76) und `myhs-header-logo-size` (vorgegeben 38)

## 1.44.0

- Kopfleiste: Hauptansichten zeigen das MYHS-Logo statt des Home-Assistant-Logos, in der Textfarbe des Themes (`myhs-header-logo-color`, `myhs-header-logo-size`, vorgegeben 38)

## 1.43.0

- Kopfleiste: Hauptansichten (mit Menü-Button) zeigen in der Mitte das Home-Assistant-Logo statt des Namens. `logo: false` zeigt wieder den Namen. Im Theme einstellbar: `myhs-header-logo-color` (vorgegeben das Blau des Themes) und `myhs-header-logo-size` (vorgegeben 36)

## 1.42.0

- Kopfleiste: Sie überlappt die oberen Kacheln nicht mehr, z. B. auf dem iPhone 17. Die Karte misst den Platz nach und rückt die Seite nur dann nach unten, wenn er nicht reicht. Abstand zwischen Leiste und Kacheln im Theme: `myhs-header-space` (vorgegeben 8px)

## 1.41.0

- Kopfleiste: Verlauf im Titel der Hauptansichten wieder im Blau des Themes (`custom_blue`)

## 1.40.0

- Kopfleiste: Der Verlauf im Titel der Hauptansichten läuft im Blau des Home-Assistant-Logos aus (`#18bcf2`)

## 1.39.0

- Kopfleiste: Der Verlauf im Titel der Hauptansichten läuft jetzt in Blau aus statt in Grün

## 1.38.0

- Kopfleiste: Titel der Hauptansichten wieder in normaler Schreibweise statt in Großbuchstaben, größer, mit Verlauf und etwas mehr Buchstabenabstand. Großbuchstaben gibt es weiter mit `myhs-header-text-transform: uppercase` im Theme

## 1.37.0

- Kopfleiste: Der Titel der Hauptansichten läuft von der Textfarbe in Grün aus. Farbe im Theme wählbar mit `myhs-header-gradient-color`, mit `var(--primary-text-color)` ist der Verlauf aus

## 1.36.0

- Kopfleiste: Titel der Hauptansichten wieder in der Schrift des Themes (Averta), in Großbuchstaben und mit deutlich mehr Buchstabenabstand. Die zusätzliche Schrift ist entfernt, `myhs-header-font-family` entfällt

## 1.35.0

- Kopfleiste: In den Hauptansichten (mit Menü-Button) steht der Titel jetzt als Schriftzug in Großbuchstaben, in einer schmalen, technischen Schrift. Die Schrift (Rajdhani, SIL Open Font License) ist in der Karte enthalten. Unterseiten und Pop-ups bleiben wie bisher
- Im Theme einstellbar: `myhs-header-font-family`, `myhs-header-text-transform` (`none` = normale Schreibweise), `myhs-header-font-size`, `myhs-header-letter-spacing`

## 1.34.0

- Kopfleiste: Der Titel sieht in den Hauptansichten (mit Menü-Button) jetzt bewusst anders aus: größer und mit mehr Buchstabenabstand. Auf Unterseiten mit Zurück-Button und in Pop-ups ist er kleiner und enger
- Im Theme einstellbar, nur für die Hauptansichten: `myhs-header-font-size` (vorgegeben 29) und `myhs-header-letter-spacing` (vorgegeben 0.02em)

## 1.33.0

- Kopfleiste: wieder die Glocke für Ereignisse statt der Zeitung (diese gibt es weiter mit `icon: news`)
- Kopfleiste: Solange die Entität an ist, wird nur das Icon rot, der Button bleibt wie er ist. Andere Farbe mit `events_color`
- Kopfleiste: mehr Abstand zwischen den Buchstaben im Titel, auch in den Pop-ups. Im Theme einstellbar mit `myhs-header-letter-spacing`

## 1.32.0

- MYHS Pop-up: Beim Zurückwischen vom Bildschirmrand schließt das Pop-up jetzt auch dann ohne zweites Ausblenden, wenn iOS die Geste nicht meldet oder Home Assistant schneller reagiert. Über × und die Zurück-Schaltfläche wird weiter weich überblendet

## 1.31.0

- MYHS Pop-up: kein Aufblitzen mehr beim Zurückgehen. Beim Wischen vom Rand übernimmt iOS den Übergang allein
- Die Seite ist schon während des Ausblendens wieder bedienbar

## 1.30.0

- MYHS Pop-up: kräftigeres, längeres Überblenden. Der Hintergrund deckt die Seite zügig ab, der Inhalt kommt weich nach
- Kein Zittern mehr unter dem Pop-up: Die Navigationsleiste bleibt beim Öffnen und Schließen ruhig stehen und wird mit überblendet

## 1.29.0

- MYHS Pop-up: reines, weiches Überblenden. Das ganze Pop-up wird erst fertig aufgebaut und dann in einem Zug über die Seite geblendet, nichts rutscht mehr nach oben

## 1.28.0

- MYHS Pop-up im Bearbeiten-Modus: eine kompakte Zeile je Pop-up. Antippen klappt den Inhalt wie einen Abschnitt auf, mit Bearbeiten, Ziehen, Löschen und „Karte hinzufügen“. Es ist immer nur eines offen. Das Pop-up selbst bearbeitest du über ⋮
- MYHS Pop-up: deutlich sichtbares, weiches Einblenden. Der Hintergrund erscheint sofort, der Inhalt gleitet hinein, sobald er fertig aufgebaut ist. Auch das Schließen blendet weich aus
- Läuft auch, wenn am iPhone „Bewegung reduzieren“ an ist, dann ohne Verschieben

## 1.27.0

- MYHS Pop-up: Einblenden ist jetzt der Standard-Effekt. Der Navigationseffekt geht weiter mit `effect: page`

## 1.26.0

- Neue Karte MYHS Pop-up (`custom:myhs-popup-card`): eigenes Pop-up ohne Bubble Card. Öffnet sich über `#name` wie eine Unterseite, wird erst beim Öffnen aufgebaut und versteht vorhandene Bubble-Pop-ups (nur `type` ändern)
- Pop-ups reichen am Handy bis an den oberen Bildschirmrand, der Hintergrund läuft also auch hinter Uhr und Dynamic Island. Kopf und Kacheln bleiben an ihrer Stelle. Abschalten mit `full_height: false`

## 1.25.0

- Pop-ups: farbiger Schein oben, der nach unten ausläuft, passend zur Kategorie (Licht gelb, Heizung orange, Klima blau …). Die Farbe wird am Titel erkannt, mit `tint: purple` fest wählbar, mit `tint: none` aus
- Stärke im Theme einstellbar: `myhs-tint` (1 = vorgegeben, 0 = aus, 1.5 = kräftiger)

## 1.24.0

- Kopfleiste: Titel wieder in Bold, auf den Seiten und in den Pop-ups. Im Theme einstellbar mit `myhs-header-font-weight` (500 = dünner)

## 1.23.0

- Kopfleiste: Titel in Semibold statt Bold, in Pop-ups 24 statt 23 groß. Wem das zu dünn ist: `myhs-font-weight-strong: "700"` im Theme macht sie wieder fett

## 1.22.0

- Kopfleiste auch für Bubble-Pop-ups: mit `button: close` runder Schließen-Button links, Name in der Mitte, rechts z. B. `icon: more` (drei Punkte). Sitzt auf derselben Höhe wie die Kopfleiste der Seite und hält den Platz darunter selbst frei
- Kopfleiste: `title_action` für einen Tipp auf den Titel, lange Titel werden etwas kleiner statt abgeschnitten

## 1.21.0

- Kopfleiste: Die Zeitung ist nur noch gefüllt, solange ihre Entität an ist (`events_entity`, vorgegeben `binary_sensor.fenster_zentral`), sonst grau wie die Suche
- Kopfleiste: Farbe der Zeitung wählbar (`events_color`), bei eigenen `items` mit `color`

## 1.20.0

- Kopfleiste: Zeitung für Ereignisse, auch wenn unter `items` noch `local:bell` eingetragen ist. Die Glocke gibt es mit `icon: bell`

## 1.19.0

- Kopfleiste: neu gezeichnete Glocke für Ereignisse, immer im grünen Button, auch wenn sie unter `items` eingetragen ist (`highlight: false` schaltet das Grün ab)
- Kopfleiste: Icongrößen genau abgestimmt

## 1.18.1

- Erneut veröffentlicht, damit die Zeitung in der Kopfleiste überall ankommt

## 1.18.0

- Kopfleiste: Zeitung für Ereignisse, neu gezeichnet. Uhr und Glocke gibt es weiter mit `icon: history` und `icon: bell`

## 1.17.0

- Kopfleiste: Verlaufs-Symbol (Uhr mit Pfeil) für Ereignisse. Die Glocke gibt es weiter mit `icon: bell`

## 1.16.0

- Kopfleiste: Glocke für Ereignisse, neu gezeichnet im Linienstil der übrigen Icons. Das Zeitungs-Symbol gibt es weiter mit `icon: news`
- Kopfleiste: alle Icons größer

## 1.15.1

- Kopfleiste: Buttons sitzen etwas höher, Titel etwas größer

## 1.15.0

- Kopfleiste neu aufgebaut: links runder Menü-Button und Temperatur, Titel immer in der Mitte, rechts Ereignisse (grün) und Suche als einzelne runde Buttons. Größen passen sich dem Seitenzoom an
- Kopfleiste: `highlight: true` füllt einen eigenen Button grün

## 1.14.0

- Kopfleiste: Temperatur, Glocke und Suche sind vorgegeben, ebenso die Icons für Menü und Zurück. Es reicht der Titel, `items` und `button_icon` sind nur noch für Abweichungen nötig
- Kopfleiste: alle Icons gleich groß und gleich stark, Temperatur passend dazu kleiner, gleichmäßige Abstände in der Pille

## 1.13.1

- Pop-ups: Vibration kommt jetzt auch, wenn man genau auf das Symbol tippt (z. B. × oder …)

## 1.13.0

- Pop-ups: Die Buttons im Kopf (Mushroom-Chips, z. B. Schließen) vibrieren in der App jetzt auch

## 1.12.0

- Kopfleiste: Mit `button: back` steht der Titel in der Mitte, mit `title_align` frei wählbar (`left` oder `center`)
- Kopfleiste: Der Hintergrund folgt der Seite beim Scrollen jetzt immer, auch wenn eine Ansicht mit Überblendung (`transform`) angezeigt wird

## 1.11.0

- Navigationsleiste: die vier vorgegebenen Icons sind in der Karte enthalten, normal und gefüllt. Sie erscheinen sofort und fehlen nicht mehr, wenn die Dateien in `custom_icons` nicht vorhanden sind

## 1.10.0

- Navigationsleiste: die vier vorgegebenen Icons sind ausgewählt wieder gefüllt, ohne `icon_selected` anzugeben. Genutzt werden die hinterlegten Icons `star-filled`, `house-add-filled`, `rooms-filled` und `categories-filled`

## 1.9.0

- Navigationsleiste: Favoriten, Zentral, Räume und Gewerke sind vorgegeben, `type: custom:myhs-navigation-bar` reicht. Die Ziele gelten automatisch für das Dashboard, in dem die Karte liegt
- Bei eigenen `routes` kann `icon` entfallen, dann gilt das vorgegebene Icon an dieser Stelle
- Eigene `routes` gehen weiterhin vor, bestehende Karten ändern sich nicht

## 1.8.0

- Navigationsleiste: die fest eingebauten, eigenen Icons sind entfernt (`star`, `house-add`, `door-open`, `octagon`, `rooms`, `categories`). Die Karte nutzt jetzt immer die in Home Assistant hinterlegten Icons
- Ein gefülltes Icon bei Auswahl gibt es nur noch, wenn `icon_selected` angegeben ist

## 1.7.0

- Navigationsleiste: `rooms` und `categories` sind jetzt fest eingebaut, als Linie und gefüllt, in Größe und Linienstärke passend zu `star` und `house-add`
- `icon_selected` ist für diese beiden Icons nicht mehr nötig

## 1.6.4

- Kopfleiste und Navigationsleiste übernehmen den tatsächlich sichtbaren Hintergrund der Ansicht, unabhängig vom Theme: Farbe, Verlauf, Bild, Deckkraft, Hell/Dunkel und eigene Hintergründe einzelner Ansichten
- Kopfleiste: kein Auslauf mehr nach unten, er schimmerte auf die Kacheln darunter

## 1.6.3

- Kopfleiste: gleicher Hintergrund wie die Seite (auch bei Farbverläufen im Theme), mit weichem Übergang nach unten
- Navigationsleiste: der Auslauf am unteren Rand nutzt ebenfalls den Hintergrund der Seite

## 1.6.2

- Neue Beschreibung mit Bildern, Logo und Symbol

## 1.6.1

- Neue Bezeichnungen im YAML-Code, z. B. `custom:myhs-navigation-bar`. Die bisherigen (`custom:kachel-navbar`) funktionieren weiter

