# Changelog

All notable changes to `@nera-static/theme-sprechzeit` are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and the theme follows [semantic versioning](https://semver.org/) over its contract (see the README).

## [1.2.0] - 2027-01-01

### Changed

-   The peer range of the optional `@nera-static/plugin-images` is `^1.1.1` (was `^1.0.2`), the first version without `cheerio`, whose current release depends on a vulnerable `domutils`. It requires Node.js 22.12 or later, like the theme. No change to views, styles, classes or `config/theme.yaml`.

## [1.1.0] - 2026-12-27

### Changed

-   The peer range of the optional `@nera-static/plugin-contact-form` is `^2.1.0` (was `^2.0.0`), so the theme is tested with the version whose `subject_field` lets a form field supply the email's subject. No change to views, styles, classes or tokens. `npm update` moves the theme and the plugin together; to use `subject_field`, publish the form's template again with `npx nera-contact-form --force`.

## [1.0.2] - 2026-12-08

### Changed

-   README: a live-demo badge under the title and a "Live demo" line before the documentation link, both pointing to [nera.js.org/themes/business/sprechzeit/](https://nera.js.org/themes/business/sprechzeit/): the demo nera.js.org builds from `@nera-static/starter-business` with `--variant sprechzeit`. No change to views, styles or tokens.

## [1.0.1] - 2026-12-07

### Changed

-   README: names `@nera-static/theme-werkbank` and `@nera-static/theme-tresen` next to `@nera-static/theme-business`, the four business themes a site switches between by changing `theme:` alone.

## [1.0.0] - 2026-12-07

### Added

-   The "Sprechzeit" business theme for practices and consultancies, a quiet waiting room: a near-white page, a sage-grey surface for bands, a petrol accent, 1.25rem corners and pill buttons; a light serif headline beside a tall picture, facts and the visit block in rounded bands, cards as an index, child pages as portraits three across, the footer on the surface. `views/`, `assets/css/theme.css`, `config/theme.yaml` and two self-hosted webfonts, presentation only — no JavaScript, no third-party request.
-   The whole contract of `@nera-static/theme-business` 3.0.0, its views file for file, so a site switches between the two by changing `theme:` alone: the page types `pages/home.pug`, `default.pug`, `contact.pug`, `list.pug` and `gallery.pug`; the shell `layouts/layout.pug` with the blocks `head`, `header`, `main`, `footer` and `scripts`; the partials `head.pug`, `tokens.pug`, `helpers.pug`, `header.pug`, `lang-switch.pug`, `footer.pug`, `scripts.pug`, `page-header.pug`, `cards.pug`, `address.pug`, `opening-hours.pug` and `facts.pug`; the seams `head-extra.pug`, `nav-main.pug`, `footer-extra.pug`, `scripts-extra.pug`, `hero-media.pug`, `card-media.pug`, `contact-form.pug` and `stack-group.pug`; `facts` frontmatter, the visit block on the home page, `app.business` and styles for `@nera-static/plugin-one-page` sections.
-   Tokens: the sixteen of the Nera themes, with Sprechzeit's defaults; keys `label`, `tokens`, `extra_css`, `footer_links`, `footer.show_hours`.
-   `t()` keys: `Skip to content`, `Main navigation`, `Language`, `Legal`, `Opening hours`, `Closed`, `Contact details`, `Phone`, `Email`.
-   Fonts: Newsreader (variable in weight and optical size, upright and italic, Latin) from `@fontsource-variable/newsreader` 5.3.0 for headings, and Figtree (variable in weight, Latin) from `@fontsource-variable/figtree` 5.3.0 for text, both under the SIL Open Font License 1.1, in `assets/fonts/sprechzeit/` with their licence texts.
-   Optional peers, styled when present: `@nera-static/plugin-contact-form` `^2.0.0`, `plugin-images` `^1.0.2`, `plugin-navigation` `^3.1.0`, `plugin-social-media-links` `^3.0.0`.
