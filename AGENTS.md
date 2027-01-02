# AGENTS.md

Instructions for AI coding agents (and humans) working in this repo.

## What this is

Personal portfolio site (mauldev13.github.io). Static HTML, CSS and JavaScript, no build step, with HTMX loading pages and fragments into the shell. It is deployed to GitHub Pages from `main`.

## Layout

```
index.html                  shell: head scripts, #content, navbar mount, footer
components/navbar.html      navbar, loaded by HTMX
pages/*.html                top-level pages, loaded into #content
pages/contents/**           fragments loaded into accordions (projects, experiences, character-build, cv)
css/style.css               imports the site-only styles below, loaded AFTER the kit
css/components/             palette.css, project.css, navbar-mobile.css
css/pages/                  cv.css, cv-ats.css, cv-hub.css, skill-tree.css
js/core/                    config, router, loading, error, navigation, palette, print
js/features/                home, table, skill-tree, skill-tree-controller
vendor/shared-ui/           vendored copy of shared-ui. Never edit.
```

There is no test suite or linter. It is a static site: serve it over http (`file://` breaks the HTMX fetches) and check pages by eye in light and dark mode.

## UI: shared-ui

This site uses shared-ui (vendored in `vendor/shared-ui/`, source: github.com/MaulDev13/shared-ui). Update it with `npx github:MaulDev13/shared-ui#main` (it also refreshes the managed block at the end of this file).

- Never edit `vendor/shared-ui/`.
- Palette is set on `<html data-palette="...">` (none = teal, `"ocean"`, `"rose"`). Keep the default teal so this site matches sibling sites.
- Colors, spacing, radius, fonts and shadows come only from shared-ui tokens (`var(--primary)`, `var(--surface)`, `var(--space-md)`, ...). No hex/rgb/hsl colors and no redefined tokens in site CSS. Text on the accent color uses `var(--on-primary)`. Text on a gray `--text-meta` badge uses `var(--text-invert)`.
- Use shared-ui classes (`.button`, `.card`, `.tag`, `.table`, `.accordion`, `.modal`, `.tabs`, `.toast`, ...) before writing CSS.
- Site-only CSS goes in `css/components/` or `css/pages/` and is imported by `css/style.css`, which loads after the kit.
- Need a new component or palette? Add it to shared-ui, then re-run the `npx` update above. Do not fork it in this site.
- Class reference and examples: github.com/MaulDev13/shared-ui (`README.md` and `index.html`).

### Known exceptions to "no color literals"

- `css/components/palette.css`: the palette dropdown dots pin each palette's own colors, because tokens only hold the active palette.
- `css/pages/cv.css` and `css/pages/cv-ats.css`: print rules use plain black and white.

## Site conventions

- **Theme:** `<html data-theme-key="theme">` makes shared-ui save light/dark under `theme`. The inline script in `index.html`'s `<head>` applies the saved theme and palette before first paint. Keep it before the stylesheets.
- **Palette picker:** the navbar has a Palette dropdown (this was requested; shared-ui otherwise sets the palette once). `js/core/palette.js` saves the choice under `palette` and refreshes the active item after the navbar loads.
- **Navbar:** items that are not pages (`#theme-toggle`, `.nav-dropdown-toggle`, `[data-palette-set]`) must be excluded in `js/core/navigation.js`, or they take the active-page highlight.
- **Accordions** (Projects, Experience, Character Build): the panel contains an `.accordion__body`, and the trigger's `hx-target` is that body (`#<panel-id>-body`), not the panel. Swapping into the panel would remove the body wrapper and the open/close animation. The panel id must match the trigger's `aria-controls`.
- **Table:** sorting comes from shared-ui (`th.sortable`). `js/features/table.js` keeps only the category filter and keyboard navigation.
- **CV pages:** `pages/cv.html` is the hub. The ten role pages are in `pages/contents/cv/`, each as a styled and an ATS version. Styled pages use `cv-content`; its only rule is the justified-paragraph print style in `cv.css`. Non-CV pages use plain `page-stack`.
- **Print:** CV print rules live in `css/pages/cv.css` and `css/pages/cv-ats.css`. `js/core/print.js` clears the document title while printing so the browser header stays empty.
- **Content is English only.**

## Do not

- Edit anything in `vendor/shared-ui/`.
- Add a framework, a bundler, or npm dependencies.
- Commit or push unless asked.

<!-- shared-ui:start -->
## UI: shared-ui

This site uses shared-ui, copied into `vendor/shared-ui/` (source: github.com/MaulDev13/shared-ui).

- **Palette:** teal (no `data-palette` attribute). Set it only on the `<html>` tag and keep it the same as the sibling sites.
- **Never edit `vendor/shared-ui/`.** To update, run `npx github:MaulDev13/shared-ui#main` in this project. It overwrites that folder and this block.
- **Use shared-ui classes first** (`.button`, `.card`, `.tag`, `.table`, `.modal`, `.tabs`, `.field`, `.check`, `.toggle`, ...). Examples: README.md and index.html in the shared-ui repo.
- **Colors, spacing, radius, fonts and shadows come only from tokens:** `var(--primary)`, `var(--surface)`, `var(--text-body)`, `var(--border)`, `var(--space-md)`, `var(--radius-md)`. Text on the accent color uses `var(--on-primary)`.
- **No hex, `rgb()` or `hsl()` colors and no redefined tokens** in site CSS. Dark mode then works with no extra CSS.
- **Site-only CSS** goes in its own file, loaded after the kit.
- **Missing a component or palette?** Add it to shared-ui, then update here. Do not fork it into this site.
<!-- shared-ui:end -->
