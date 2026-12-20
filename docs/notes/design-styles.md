# Design styles (N174, N175)

The app has two complete looks. Each has a dark and a light mode. The user switches in the header menu: **Design style 1 (original)** or **Design style 2 (new)**. The choice is saved in the browser (`localStorage` key `nw-style`, value `1` or `2`, default `2`); dark or light is a separate choice (`nw-theme`).

## DESIGN STYLE 1 - original
- Pure black dark theme, stock Tailwind colours, bright white text.
- Light theme = the hand-written patch block (warm paper, olive green, maroon).
- Code: `utils/themeStyle1.js` (`STYLE_ONE_VARS`, `STYLE_ONE_LIGHT_CSS`). Active when `<html>` has the class `s1`.

## DESIGN STYLE 2 - new (default)
- One warm palette defined once in `utils/theme.js` (neutral scale, surfaces `panel`/`panel2`/`deep`, muted accent hues). Dark = olive-charcoal `#14120e`, warm cream text, softened accents. Light is the mirror: shade N in light = shade (1000 - N) in dark.
- All colour classes read CSS variables (`--c-<name>-<shade>`), so no per-class light patches. Solid colour buttons (`bg-<hue>-500/600` + `text-white`) use the deeper shade with light text. Teleprompter re-declares the dark variables.

## How it works
- `app/layout.js` builds the Tailwind config colours from `tailwindThemeColors()`, writes Style 2 variables on `:root` (dark) and `html.light`, then Style 1 variables on `html.s1`. A tiny script before paint adds the `light` and `s1` classes from `localStorage`.
- Colour change for Style 2: edit `utils/theme.js` only. Style 1 should stay as it is.
- Hex classes in the code (`bg-[#121215]` etc.) were replaced by `bg-panel`, `bg-panel2`, `bg-deep`; both styles define these.
