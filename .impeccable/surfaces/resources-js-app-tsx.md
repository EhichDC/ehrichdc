---
version: 1
slug: "resources-js-app-tsx"
primary_target: "resources/js/app.tsx"
related_targets: []
---

# Surface: CRM-App (/app/*) und Login

Modus: Operate. Arbeitsoberfläche für Labor-Mitarbeiter am Telefon. Kernscreen: Kontaktliste mit Kontakt-Detail.
Gewählte Skizze: .impeccable/mocks/decision/model-pick.html (Zahnfarbring).

## Direction contract

THESIS: Der Weg einer Patientenanfrage ist eine geordnete Farbskala wie der Zahnfarbring, den jedes Labor kennt: Neu, Kontaktaufnahme, Labor-Termin vereinbart, In Betreuung, Auftrag erhalten (Phase 1 bis 5). „Kein Interesse“ (Phase 6) liegt abgesetzt neben dem Ring. Abgelehnt wird der Branchenstandard: eine graue Tabelle mit bunten Status-Pillen.

OWN-WORLD: Kühles Off-White und weiße Flächen (Tokens von rainerehrich.de). Petrol (#317c92, dunkel #115667) als Halter: eine schmale Icon-Leiste und die letzte Stufe der Skala. Die Stufen 1 bis 4 bilden eine kühle Petrol-Skala, die in der Helligkeit von #eef5f7 bis #5f9fb3 abgestuft ist, nur auf Reitern und Chips. Reiterform: oben 14px (Marken-Radius), unten 6px; der aktive Reiter hebt sich 5px an und bekommt einen Petrol-Ring. Ocker #d6812e markiert Fälligkeit, Grün nur als Status in Badges, nie als Button. Eine Schrift: Inter. Titel in 650 mit -0.02em Zeichenabstand, Ziffern tabellarisch; Lora nur auf der Website. Violettes EDC-Logo unverändert. Modern und präzise, im Stil von Linear oder Attio: feine Ränder, ruhige Flächen, keine Serifen. Soft-UI im shadcn-Stil: Seitengrund mit Verlauf (#f6f8fa → #dcecf2), zwei weichen Petrol-Lichtflecken und feinem 32px-Petrol-Raster; Karten und schwebende Ebenen aus Glas (Verlauf 86% → 50% Weiß im 145°-Winkel, 20px Weichzeichner mit Sättigung, helle 1,5px-Kante, petrol-getönte Schatten); Bedienelemente als Milchglas (68% Weiß, Haarlinie, helle Oberkante); Primärbutton als Petrol-Verlauf (#3f93ab → #317c92) mit Glow und Glanzkante; Switch mit leuchtendem Knopf; Bedienelemente 36px, Radius 12px, Karten und Dialoge 24px. Komponenten sind shadcn/ui (Radix, cva-Varianten default/outline/ghost/destructive) und werden in Storybook gepflegt. (Überarbeitet 07.12.2026 auf Wunsch „moderner“ und „Komponenten altbacken“, Referenz: shadcn/ui Soft-UI, danach „noch bisl glassy“.)

STORY: Die Mitarbeiterin sieht auf einen Blick, wie viele Anfragen auf welcher Stufe stehen. Sie wählt eine Stufe, öffnet einen Kontakt, sieht Nummer, Historie und DSGVO-Frist, ruft an und schiebt den Kontakt eine Stufe weiter.

FIRST VIEWPORT: Links eine 72px-Icon-Leiste in Petrol mit dem Logo oben. In der Mitte der Titel „Kontakte“ in Inter 650, darunter der Ring: fünf Reiter mit Anzahl als Filter, der aktive hervorgehoben, „Kein Interesse“ abgesetzt. Darunter die Tabelle (Name mit Telefon, Ort, Anfrage, Stufe als Mini-Reiter, fällig) mit Suche und Filtern. Rechts ein 520px breiter Detailbereich: Name in Inter 650, Telefon groß, die fünf Stufen als Fortschritt, primär „Anrufen“, daneben Termin und Notiz, die letzte Notiz und die DSGVO-Box. Signature Move: die Reiter-Skala in drei Maßstäben (Filter, Zeilen-Chip, Fortschritt). Wechselt die Stufe, gleitet der Chip einen Reiter weiter.

FORM: Zahnfarbring, Platz 1 meiner Liste (IMPECCABLE’S PICK, vom Nutzer gewählt), Seed-Key 24cccdd7.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Offene Entscheidungen
- Dark Mode optional: Porzellanstufen brauchen eigene Dark-Werte.
- Weitere Screens (Labore, Zahnärzte, Einstellungen) erben das System. Die Skala gilt nur dort, wo es eine echte geordnete Phase gibt.
