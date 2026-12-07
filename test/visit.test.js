// div.visit at the bottom of the home page (§S19.4): with `show_hours`, one
// div.visit__col each for the address and the opening hours under their h2,
// a column only with its data, nothing without either; and the empty
// stack-group seam after the cards (§S19.3).
import path from 'node:path'
import { describe, expect, inject, it } from 'vitest'
import { countTags, elementByClass, page, pages, stripTags } from '@nera-static/test-utils'

const builds = inject('builds')

const mainOf = (build, file) => elementByClass(page(build.public, file), 'main', 'site-main')
const visitOf = (build, file) => elementByClass(mainOf(build, file), 'div', 'visit')
// The h2 texts of a fragment, in order.
const headings = (html) => [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => stripTags(m[1]))
// The h2 texts of main after the page body (whose Markdown has its own).
const headingsAfterBody = (build, file) => {
    const main = mainOf(build, file)
    const body = elementByClass(main, 'div', 'page__body')
    return headings(main.slice(main.indexOf(body) + body.length))
}

const ADDRESS_COL = /<div class="visit__col">\s*<h2>(Contact details|Kontakt)<\/h2>\s*<address class="address">/
const HOURS_COL = /<div class="visit__col">\s*<h2>(Opening hours|Sprechzeiten)<\/h2>\s*<dl class="opening-hours">/
// The address column first, closed, then the hours column.
const BOTH_COLS = new RegExp(`^\\s*${ADDRESS_COL.source}[\\s\\S]*</address>\\s*</div>\\s*${HOURS_COL.source}`)

describe('div.visit (§S19.4)', () => {
    it('home with show_hours: the address column, then the hours column, after the cards and the stack group, last in main', () => {
        for (const [file, contact, hours] of [['index.html', 'Contact details', 'Opening hours'], ['de/index.html', 'Kontakt', 'Sprechzeiten']]) {
            const main = mainOf(builds.default, file)
            const visit = visitOf(builds.default, file)
            expect(visit, file).toMatch(BOTH_COLS)
            expect(headings(visit), file).toEqual([contact, hours])
            expect(main, file).toMatch(/<\/ul>\s*<div class="stack-group">/)
            expect(main, file).toMatch(/<\/article>\s*<\/div>\s*<div class="visit">[\s\S]*<\/div>\s*$/)
        }
    })

    it('home: headings run h1 → cards h2 → visit h2s', () => {
        const main = mainOf(builds.default, 'index.html')
        expect(countTags(main, 'h1')).toBe(1)
        expect(main.indexOf('<h1')).toBeLessThan(main.indexOf('<h2'))
        expect(headingsAfterBody(builds.default, 'index.html')).toEqual(['What we treat', 'Contact details', 'Opening hours'])
    })

    it('without an address: only the hours column, no Contact details heading', () => {
        const visit = visitOf(builds.noaddress, 'index.html')
        expect(visit).toMatch(new RegExp(`^\\s*${HOURS_COL.source}`))
        expect(visit).not.toMatch(/address|Contact details/)
        expect(headingsAfterBody(builds.noaddress, 'index.html')).toEqual(['What we treat', 'Opening hours'])
    })

    it('home without show_hours: no div.visit and no heading after the cards', () => {
        expect(mainOf(builds.noaddress, 'de/index.html')).not.toContain('class="visit')
        expect(headingsAfterBody(builds.noaddress, 'de/index.html')).toEqual(['Was wir behandeln'])
    })

    it('without opening hours: only the address column, no Opening hours heading', () => {
        const visit = visitOf(builds.nohours, 'index.html')
        expect(visit).toMatch(new RegExp(`^\\s*${ADDRESS_COL.source}[\\s\\S]*</address>\\s*</div>\\s*$`))
        expect(visit).not.toMatch(/opening-hours|Opening hours/)
        expect(headingsAfterBody(builds.nohours, 'index.html')).toEqual(['What we treat', 'Contact details'])
    })

    it('only on home pages with show_hours: no other page has div.visit, the contact aside keeps its own hours', () => {
        const others = pages(builds.default.public).filter(({ file }) => !['index.html', path.join('de', 'index.html')].includes(file))
        expect(others).toHaveLength(18)
        for (const { file, html } of others) expect(elementByClass(html, 'main', 'site-main'), file).not.toContain('class="visit')
        expect(elementByClass(mainOf(builds.default, 'contact.html'), 'aside', 'contact__aside')).toMatch(/<h2>Opening hours<\/h2>\s*<dl class="opening-hours">/)
    })
})

describe('stack-group seam (§S19.3)', () => {
    // The fixture fills the seam (plugins-home.test.js); noplugins drops the
    // fill and keeps the theme's own, empty seam.
    it('renders nothing in the theme: home goes from the cards straight to div.visit', () => {
        for (const file of ['index.html', 'de/index.html']) {
            const main = mainOf(builds.noplugins, file)
            expect(main, file).not.toContain('stack-group')
            expect(main, file).toMatch(/<\/ul>\s*<div class="visit">/)
        }
    })
})
