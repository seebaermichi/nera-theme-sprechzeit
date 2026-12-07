// The page-level behaviour of §S3.1 and §S2.7/§S2.8 on the built fixture:
// the shell on every page; a header without a phone link (§S19.6 is
// Werkbank's alone); hero, cards, address, opening hours, the team list, the
// practice gallery, footer and language switch as the spec renders them; and
// every theme string translated on German pages (§S6, item 7).
import path from 'node:path'
import { describe, expect, inject, it } from 'vitest'
import { attr, countTags, elementByClass, loadYaml, page, pages, stripTags, tags } from '@nera-static/test-utils'
import { T_KEYS } from './contract.js'
import { SITE } from './variants.js'

const builds = inject('builds')
const pub = builds.default.public
const app = loadYaml(path.join(SITE, 'config', 'app.yaml'))
const theme = loadYaml(path.join(SITE, 'config', 'theme.yaml'))

const mainOf = (file) => elementByClass(page(pub, file), 'main', 'site-main')
const hrefsOf = (html, className) =>
    tags(html, 'a').filter((a) => new RegExp(`\\b${className}\\b`).test(attr(a, 'class') || '')).map((a) => attr(a, 'href'))
// The rows of the first opening-hours list, each as plain text.
const hoursRows = (html) => /<dl class="opening-hours">([\s\S]*?)<\/dl>/.exec(html)[1].split('<div class="opening-hours__row">').slice(1).map(stripTags)

describe('Every built page', () => {
    it('has one <h1>, one main#main, the skip link first and no target="_blank"', () => {
        for (const { file, html } of pages(pub)) {
            expect(countTags(html, 'h1'), file).toBe(1)
            expect(countTags(html, 'main'), file).toBe(1)
            expect(html, file).toMatch(/<main class="site-main" id="main">/)
            expect(html, file).toMatch(/<body><a class="skip-link" href="#main">/)
            expect(html, file).not.toMatch(/target="_blank"/)
        }
    })

    // lang: no `lang` in config/app.yaml nor in the English pages, so their
    // <html lang> is the fallback `en`
    for (const name of ['default', 'lang']) {
        it(`${name}: carries the page language in <html lang>`, () => {
            for (const { file, html } of pages(builds[name].public)) {
                expect(html, file).toMatch(file.startsWith(`de${path.sep}`) ? /<html lang="de">/ : /<html lang="en">/)
            }
        })
    }

    it('has scripts only from plugin-contact-form, inside div.contact__form of the contact pages', () => {
        for (const { file, html } of pages(pub)) {
            const isContact = ['contact.html', path.join('de', 'kontakt.html')].includes(file)
            expect(countTags(html, 'script'), file).toBe(isContact ? 2 : 0)
            if (!isContact) continue
            const form = elementByClass(html, 'div', 'contact__form')
            expect(tags(form, 'script'), file).toEqual([' type="application/json" data-contact-config', ' src="/_nera/contact-form.js"'])
        }
    })

    it('labels every <nav>', () => {
        for (const { file, html } of pages(pub)) {
            for (const attrs of tags(html, 'nav')) expect(attr(attrs, 'aria-label'), file).toBeTruthy()
        }
    })
})

describe('Header without a phone link (§S19.6 is Werkbank only)', () => {
    it('ends with the main navigation and the language switch on every page, though app.business.phone is set', () => {
        expect(app.business.phone).toBeTruthy()
        for (const { file, html } of pages(pub)) {
            const header = elementByClass(html, 'header', 'site-header')
            expect(header, file).toMatch(/<\/nav>\s*<nav class="lang-switch"[^>]*>[\s\S]*<\/nav>\s*<\/div>\s*$/)
            expect(header, file).not.toContain('tel:')
            expect(html, file).not.toContain('site-header__phone')
        }
    })
})

describe('Page types (§S3.1)', () => {
    it('home: the hero holds the <h1>, the text, both buttons and the image from the hero-media seam', () => {
        const hero = elementByClass(page(pub, 'index.html'), 'section', 'hero')
        expect(hero).toMatch(new RegExp(
            /^\s*<div class="hero__inner">\s*/.source +
            /<h1 class="hero__title">Unhurried appointments\. Clear plans\.<\/h1>\s*/.source +
            /<p class="hero__text">Physiotherapy and osteopathy/.source,
        ))
        expect(hero).toContain('<p class="hero__actions"><a class="button" href="/contact.html">Ask for an appointment</a><a class="button button--secondary" href="/first-visit.html">Your first visit</a></p>')
        const media = elementByClass(hero, 'div', 'hero__media')
        expect(media).toMatch(/<picture>/)
        expect(media).toMatch(new RegExp(
            /<img class="hero__image" [^>]*alt="Two leather chairs by an open window in a quiet room"/.source +
            /[^>]*loading="eager" fetchpriority="high">/.source,
        ))
        const de = elementByClass(page(pub, 'de/index.html'), 'section', 'hero')
        expect(de).toContain('<h1 class="hero__title">Termine ohne Eile. Klare Pläne.</h1>')
        expect(de).toContain('<a class="button button--secondary" href="/de/erster-termin.html">Ihr erster Termin</a>')
    })

    it('home: hero, facts, body, the cards under cards_title with h3 titles, the stack group, then div.visit', () => {
        const main = mainOf('index.html')
        const order = ['<section class="hero">', '<dl class="facts">', '<div class="page__body">', '<h2 class="cards__title">What we treat</h2>', '<ul class="cards">', '<div class="stack-group">', '<div class="visit">']
        const at = order.map((marker) => main.indexOf(marker))
        expect(at.every((i) => i >= 0), JSON.stringify(at)).toBe(true)
        expect([...at].sort((a, b) => a - b)).toEqual(at)
        const cards = elementByClass(main, 'ul', 'cards')
        expect(countTags(cards, 'li')).toBe(4)
        expect(countTags(cards, 'h2')).toBe(0)
        // the cards have no href: plain titles, no empty link
        expect(cards).toContain('<h3 class="card__title">Back and neck</h3>')
        expect(cards).not.toContain('<a')
        expect(mainOf('de/index.html')).toContain('<h2 class="cards__title">Was wir behandeln</h2>')
    })

    it('default: header with h1 and lead, then the body with its figure; no cards and no hours', () => {
        const main = mainOf('first-visit.html')
        expect(main).toMatch(new RegExp(
            /^\s*<header class="page__header">\s*<h1 class="page__title">Your first visit<\/h1>\s*/.source +
            /<p class="page__lead">Plan an hour\. Most of it is talking and looking, not treatment\.<\/p>\s*/.source +
            /<\/header>\s*<div class="page__body">\s*<figure class="nera-image">/.source,
        ))
        expect(main).toContain('<figcaption class="nera-image__caption">The waiting room gets the afternoon sun.</figcaption>')
        expect(main).not.toMatch(/class="cards|opening-hours|class="visit|class="facts/)
        // no lead: only header and body
        expect(mainOf('imprint.html')).toMatch(/^\s*<header class="page__header">\s*<h1 class="page__title">Imprint<\/h1>\s*<\/header>\s*<div class="page__body">/)
    })

    it('default, a team member: header, facts, body; the portrait shows on the list, not on the page', () => {
        const main = mainOf('team/mara.html')
        expect(main).toMatch(new RegExp(
            /^\s*<header class="page__header">\s*<h1 class="page__title">Mara Lindqvist<\/h1>\s*/.source +
            /<p class="page__lead">[^<]+<\/p>\s*<\/header>\s*<dl class="facts">[\s\S]*<\/dl>\s*/.source +
            /<div class="page__body">\s*<h2>Training<\/h2>/.source,
        ))
        expect(main).not.toMatch(/<img|class="cards/)
    })

    it('contact: header, body, then the form next to the aside with address and opening hours', () => {
        const contact = elementByClass(page(pub, 'contact.html'), 'div', 'contact')
        expect(contact).toMatch(/^\s*<div class="contact__form">\s*<form class="contact-form"/)
        const aside = elementByClass(contact, 'aside', 'contact__aside')
        expect(aside).toMatch(/^\s*<h2>Contact details<\/h2>\s*<address class="address">/)
        expect(aside).toMatch(/<\/address>\s*<h2>Opening hours<\/h2>\s*<dl class="opening-hours">/)
        expect(hoursRows(aside)).toEqual(['Mon–Thu 08:00 – 19:00', 'Fri 08:00 – 15:00', 'Sat–Sun Closed'])
        expect(aside).toContain('<dd class="opening-hours__time"><time datetime="08:00">08:00</time> – <time datetime="19:00">19:00</time></dd>')
        expect(aside).toContain('<p class="opening-hours__note">Appointments only.</p>')

        const de = elementByClass(page(pub, 'de/kontakt.html'), 'aside', 'contact__aside')
        expect(de).toMatch(/^\s*<h2>Kontakt<\/h2>[\s\S]*<h2>Sprechzeiten<\/h2>/)
        expect(hoursRows(de)).toEqual(['Mo–Do 08:00 – 19:00', 'Fr 08:00 – 15:00', 'Sa–So Geschlossen'])
        expect(de).toContain('<p class="opening-hours__note">Nur nach Terminvereinbarung.</p>')
    })

    it('address: one line per set field, phone as a tel: link without spaces, no email when none is set', () => {
        const address = /<address class="address">([\s\S]*?)<\/address>/.exec(page(pub, 'contact.html'))[1]
        expect(address).toBe(
            '<span class="address__line">Bahrenfelder Straße 94</span><span class="address__line">22765 Hamburg</span><span class="address__line">Germany</span>' +
            '<span class="address__line">Phone: <a class="address__link" href="tel:+49401234567">+49 40 1234567</a></span>',
        )
        expect(page(pub, 'de/kontakt.html')).toContain('<span class="address__line">Telefon: <a class="address__link" href="tel:+49401234567">')
        expect(page(pub, 'contact.html')).not.toContain('mailto:')
    })

    // The team pages sort by `order` (Mara 1, Jonas 2, Elif 3), which is not
    // the order of their file names (elif, jonas, mara) nor of their titles.
    for (const [lang, file, portrait, expected] of [
        ['en', 'team/index.html', 'Portrait of', [
            ['/team/mara.html', 'Mara Lindqvist'],
            ['/team/jonas.html', 'Jonas Brandt'],
            ['/team/elif.html', 'Elif Aydın'],
        ]],
        ['de', 'de/team/index.html', 'Porträt', [
            ['/de/team/mara.html', 'Mara Lindqvist'],
            ['/de/team/jonas.html', 'Jonas Brandt'],
            ['/de/team/elif.html', 'Elif Aydın'],
        ]],
    ]) {
        it(`list (${lang}): one card per team member of its folder and language, by order`, () => {
            const list = elementByClass(page(pub, file), 'ul', 'cards cards--list')
            expect(countTags(list, 'li')).toBe(3)
            const card = /<h2 class="card__title"><a class="card__link" href="([^"]+)">([^<]+)<\/a><\/h2>/g
            expect([...list.matchAll(card)].map((m) => [m[1], m[2]])).toEqual(expected)
            // every card has the media seam, filled with the portrait
            expect(list.match(/<div class="card__media">\s*<picture>/g)).toHaveLength(3)
            expect(list.match(new RegExp(`<img class="card__image" [^>]*alt="${portrait} [^"]+"[^>]*loading="lazy"`, 'g'))).toHaveLength(3)
        })
    }

    it('list: the card text is the team member\'s description', () => {
        const list = elementByClass(page(pub, 'team/index.html'), 'ul', 'cards cards--list')
        expect(list).toMatch(new RegExp(
            /<h2 class="card__title">/.source +
            /<a class="card__link" href="\/team\/jonas\.html">Jonas Brandt<\/a><\/h2>\s*/.source +
            /<p class="card__text">Sports physiotherapy · knees, shoulders, return to training<\/p>/.source,
        ))
    })

    it('gallery: every captioned image is a figure.nera-image directly in div.page__body.gallery', () => {
        for (const [file, captions] of [
            ['practice.html', ['Where the first conversation happens', 'Reception', 'The waiting room']],
            ['de/praxis.html', ['Hier findet das erste Gespräch statt', 'Empfang', 'Das Wartezimmer']],
        ]) {
            const main = mainOf(file)
            expect(main, file).toMatch(/<\/header>\s*<div class="page__body gallery">\s*<figure class="nera-image">/)
            const body = elementByClass(main, 'div', 'page__body gallery')
            expect(countTags(body, 'figure'), file).toBe(3)
            expect(countTags(body, 'img'), file).toBe(3)
            // figures are siblings, none nested in a <p>
            expect(body, file).not.toMatch(/<p>\s*<(figure|picture|img)/)
            const CAPTION = /<figcaption class="nera-image__caption">([^<]*)<\/figcaption>/g
            expect([...body.matchAll(CAPTION)].map((m) => m[1]), file).toEqual(captions)
        }
    })
})

describe('Footer and language switch', () => {
    it('footer: practice name and address, the opening hours, the footer-extra seam, legal links, copyright', () => {
        const footer = elementByClass(page(pub, 'first-visit.html'), 'footer', 'site-footer')
        const cols = footer.split('<div class="site-footer__col">').slice(1)
        expect(cols.length).toBe(3)
        expect(cols[0]).toMatch(
            /^\s*<h2 class="site-footer__heading">Linden Practice<\/h2>\s*<address class="address">/,
        )
        expect(cols[1]).toMatch(/^\s*<h2 class="site-footer__heading">Opening hours<\/h2>\s*<dl class="opening-hours">/)
        expect(cols[2]).toMatch(/<nav class="social-media-links" aria-label="Social media">/)
        expect(footer).toContain('<nav class="site-footer__legal" aria-label="Legal"><a href="/imprint.html">Imprint</a><a href="/privacy.html">Privacy</a></nav>')
        expect(footer).toContain(`<p class="site-footer__copy">© ${new Date().getFullYear()} Linden Practice</p>`)
        expect(elementByClass(page(pub, 'de/praxis.html'), 'footer', 'site-footer')).toContain('<h2 class="site-footer__heading">Sprechzeiten</h2>')
    })

    it('footer: the legal links of footer_links per language, on every page', () => {
        for (const { file, html } of pages(pub)) {
            const legal = elementByClass(html, 'nav', 'site-footer__legal')
            expect(tags(legal, 'a').map((a) => attr(a, 'href')), file).toEqual(
                file.startsWith(`de${path.sep}`) ? ['/de/impressum.html', '/de/datenschutz.html'] : ['/imprint.html', '/privacy.html'],
            )
        }
        expect(page(pub, 'de/index.html')).toContain('<a href="/de/impressum.html">Impressum</a><a href="/de/datenschutz.html">Datenschutz</a>')
    })

    it('switches to the page with the same slug, with hreflang and a matching lang', () => {
        for (const [file, target, current, other] of [
            ['team/mara.html', '/de/team/mara.html', 'en', 'de'],
            ['de/erster-termin.html', '/first-visit.html', 'de', 'en'],
            ['de/kontakt.html', '/contact.html', 'de', 'en'],
        ]) {
            const html = page(pub, file)
            const links = tags(html, 'a').filter((a) => /lang-switch__link/.test(a))
            expect(links.length, file).toBe(1)
            expect(attr(links[0], 'href'), file).toBe(target)
            expect(attr(links[0], 'hreflang'), file).toBe(other)
            expect(attr(links[0], 'lang'), file).toBe(other)
            expect(html, file).toMatch(new RegExp(`<span class="lang-switch__link" aria-current="true" lang="${current}">${current === 'en' ? 'English' : 'Deutsch'}</span>`))
        }
    })

    it('the brand links the home of the page\'s language; the menu is the language\'s own', () => {
        const de = page(pub, 'de/team/jonas.html')
        expect(hrefsOf(de, 'site-header__brand')).toEqual(['/de/index.html'])
        expect(hrefsOf(de, 'nav__link')).toEqual(['/de/index.html', '/de/erster-termin.html', '/de/team/index.html', '/de/praxis.html', '/de/kontakt.html'])
        expect(hrefsOf(page(pub, 'practice.html'), 'site-header__brand')).toEqual(['/index.html'])
        expect(page(pub, 'practice.html')).toContain('<a class="nav__link nav__link--active" href="/practice.html">Practice</a>')
    })
})

describe('Translations (§S6, item 7)', () => {
    it('translates every theme key, the footer_links labels and the opening-hours days and note in German', () => {
        const de = app.translations.de
        const keys = [
            ...T_KEYS,
            ...theme.footer_links.map((link) => link.label),
            ...app.business.hours.map((row) => row.days),
            app.business.hours_note,
        ]
        for (const key of keys) expect(de[key], key).toBeTruthy()
        for (const lang of Object.keys(app.translations)) {
            expect(app.translations[lang].language_name, lang).toBeTruthy()
        }
    })

    it('renders no theme key untranslated on a German page', () => {
        const german = pages(pub).filter(({ file }) => file.startsWith(`de${path.sep}`))
        expect(german).toHaveLength(10)
        for (const { file, html } of german) {
            const shell = [
                stripTags(/<a class="skip-link"[^>]*>[^<]*<\/a>/.exec(html)[0]),
                ...tags(html, 'nav').map((a) => attr(a, 'aria-label')),
                stripTags(elementByClass(html, 'nav', 'site-footer__legal')),
                stripTags(elementByClass(html, 'footer', 'site-footer')),
            ].join(' ')
            for (const key of ['Skip to content', 'Main navigation', 'Language', 'Legal', 'Opening hours', 'Closed', 'Phone', 'Imprint', 'Privacy', 'Mon–Thu', 'Appointments only.']) {
                expect(shell, `${file}: ${key}`).not.toContain(key)
            }
        }
    })
})
