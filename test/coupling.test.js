// "No unlisted plugin coupling" from the shared suite: every class selector
// in theme.css is a public class or a listed plugin class, plugin-navigation
// is styled only under .site-header__nav, social-media-links only under
// .site-footer, and the contact form's hidden parts are left alone. With it
// what the theme demands of its stylesheet: motion and focus, its own
// custom properties, the Sprechzeit headings (§S19.7) and look (§S20).
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { couplingSuite } from '@nera-static/test-utils/theme'
import { PLUGIN_CLASSES, PUBLIC_CLASSES, UNSTYLED_PLUGIN_CLASSES } from './contract.js'
import { ROOT } from './variants.js'

couplingSuite({
    root: ROOT,
    classes: PUBLIC_CLASSES,
    plugins: PLUGIN_CLASSES,
    minClasses: 60,
    scopes: { 'nav': '.site-header__nav', 'social-media-links': '.site-footer' },
    unstyled: UNSTYLED_PLUGIN_CLASSES,
})

const css = fs.readFileSync(path.join(ROOT, 'assets', 'css', 'theme.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

// The declarations of the rule in `source` whose prelude is exactly
// `selector`: it starts the source or follows a `{` or `}`, so the last
// selector of a comma-separated prelude is not taken for a rule of its own.
const ruleOf = (selector, source = css) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/,\s*/g, ',\\s*')
    return new RegExp(`(^|[{}])\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(source)?.[2] ?? ''
}

// The index of the `}` that closes the block whose `{` is at `open`.
const closingBrace = (source, open) => {
    let depth = 0
    let end = open
    for (; end < source.length; end++) {
        if (source[end] === '{') depth++
        else if (source[end] === '}' && --depth === 0) break
    }
    return end
}

// The body of the first `@media <query>` block, its rules unindented.
const mediaBody = (query) => {
    const head = `@media ${query} {`
    const start = css.indexOf(head)
    if (start === -1) return ''
    const open = start + head.length - 1
    return css.slice(open + 1, closingBrace(css, open)).replace(/\n {4}/g, '\n')
}

// `css` without the body of every `@media (prefers-reduced-motion: no-preference)`.
const outsideNoPreference = () => {
    let out = css
    for (;;) {
        const start = out.search(/@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)\s*\{/)
        if (start === -1) return out
        out = out.slice(0, start) + out.slice(closingBrace(out, out.indexOf('{', start)) + 1)
    }
}

describe('Motion', () => {
    it('has no animation and no smooth scrolling', () => {
        expect(css).not.toMatch(/(^|[\s;{])animation(-name)?\s*:/m)
        expect(css).not.toMatch(/scroll-behavior\s*:\s*smooth/)
    })

    it('has transitions only inside @media (prefers-reduced-motion: no-preference)', () => {
        expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/)
        expect(css).toMatch(/transition\s*:/)
        expect(outsideNoPreference()).not.toMatch(/transition(-[\w-]+)?\s*:/)
    })
})

describe('Focus', () => {
    it('gives :focus-visible a 3px outline in the focus token', () => {
        expect(ruleOf(':focus-visible')).toMatch(/outline:\s*3px solid var\(--sprechzeit-focus\);/)
        expect(css).toMatch(/--sprechzeit-focus:\s*var\(--theme-color-focus, #9a3d12\);/)
    })

    it('shows the skip link when it has focus', () => {
        expect(ruleOf('.skip-link')).toMatch(/left:\s*-999rem;/)
        expect(ruleOf('.skip-link:focus')).toMatch(/left:\s*0;/)
    })
})

describe('Custom properties', () => {
    it('declares only --sprechzeit-* properties (the --theme-* tokens come from the page)', () => {
        const declared = [...css.matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:/g)].map((m) => m[1])
        expect(declared.length).toBeGreaterThan(15)
        for (const name of declared) expect(name).toMatch(/^--sprechzeit-[a-z]+(-[a-z]+)*$/)
    })

    it('reads every --sprechzeit-* property it uses from a declaration', () => {
        const declared = new Set([...css.matchAll(/(?:^|[\s;{])(--sprechzeit-[\w-]+)\s*:/g)].map((m) => m[1]))
        for (const [, name] of css.matchAll(/var\((--sprechzeit-[\w-]+)\)/g)) {
            expect(declared.has(name), name).toBe(true)
        }
    })
})

describe('The Sprechzeit look (§S19.7, §S20)', () => {
    it('sets headings in Newsreader at weight 400, hero and page titles lighter at 350', () => {
        const headings = ruleOf('h1, h2, h3')
        expect(headings).toMatch(/font-family:\s*var\(--sprechzeit-font-heading\);/)
        expect(headings).toMatch(/font-weight:\s*400;/)
        expect(ruleOf('.hero__title')).toMatch(/font-weight:\s*350;/)
        expect(ruleOf('.page__title')).toMatch(/font-weight:\s*350;/)
        expect(ruleOf('body')).toMatch(/font-family:\s*var\(--sprechzeit-font-body\);/)
    })

    it('rounds bands and pictures with the radius token, buttons as pills', () => {
        expect(css).toMatch(/--sprechzeit-radius:\s*var\(--theme-size-radius, 1\.25rem\);/)
        expect(ruleOf('.button, .contact-form__submit')).toMatch(/border-radius:\s*999px;/)
        for (const selector of ['.facts', '.site-main > .visit', '.contact__aside', '.hero__image', '.cards--list .card__image']) {
            expect(ruleOf(selector), selector).toMatch(/border-radius:\s*var\(--sprechzeit-radius\);/)
        }
        // the only other corners: the fields and the rings of a numbered list
        const radii = [...css.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1])
        expect(new Set(radii)).toEqual(new Set(['var(--sprechzeit-radius)', '999px', '0.6rem', '50%']))
    })

    it('lays facts, the visit band and the contact aside on the surface', () => {
        for (const selector of ['.facts', '.site-main > .visit', '.contact__aside', '.site-footer']) {
            expect(ruleOf(selector), selector).toMatch(/background:\s*var\(--sprechzeit-surface\);/)
        }
    })

    it('gives the hero a picture column only while the seam holds a picture, the surface block offset behind it', () => {
        expect(ruleOf('.hero__inner')).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\);/)
        expect(ruleOf('.hero__inner:has(> .hero__media:not(:empty))', mediaBody('(min-width: 48em)')))
            .toMatch(/grid-template-columns:\s*minmax\(0, 1\.2fr\) minmax\(0, 0\.8fr\);/)
        expect(ruleOf('.hero__inner', mediaBody('(max-width: 47.99em)'))).toMatch(/grid-template-columns:\s*1fr;/)
        // headline, lead and buttons in column one, the picture across their rows
        expect(ruleOf('.hero__inner > :not(.hero__media)')).toMatch(/grid-column:\s*1;/)
        const media = ruleOf('.hero__media')
        expect(media).toMatch(/grid-column:\s*2;/)
        expect(media).toMatch(/grid-row:\s*1 \/ span 3;/)
        expect(ruleOf('.hero__image')).toMatch(/box-shadow:\s*1\.25rem 1\.25rem 0 var\(--sprechzeit-surface\);/)
    })

    it('sets cards as an index between hairlines, child-page cards as three portraits across', () => {
        const card = ruleOf('.cards:not(.cards--list) .card')
        expect(card).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1\.6fr\);/)
        expect(card).toMatch(/border-top:\s*var\(--sprechzeit-hairline\);/)
        expect(css).toMatch(/--sprechzeit-hairline:\s*1px solid var\(--sprechzeit-border\);/)
        expect(ruleOf('.cards--list')).toMatch(/grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\);/)
        expect(ruleOf('.cards--list .card__image')).toMatch(/aspect-ratio:\s*4 \/ 5;/)
    })

    it('puts the stack group under a thin accent rule', () => {
        expect(css).toMatch(/--sprechzeit-accent-rule:\s*1\.5px solid var\(--sprechzeit-accent\);/)
        expect(ruleOf('.stack-group__item')).toMatch(/border-top:\s*var\(--sprechzeit-accent-rule\);/)
    })

    it('sets a one-page section off with a hairline, its first and last child flush', () => {
        const section = ruleOf('.page__body > section')
        expect(section).toMatch(/border-top:\s*var\(--sprechzeit-hairline\);/)
        expect(section).toMatch(/margin-top:\s*calc\(var\(--sprechzeit-space\) \* 3\);/)
        expect(section).toMatch(/padding-top:\s*calc\(var\(--sprechzeit-space\) \* 1\.5\);/)
        expect(ruleOf('.page__body > section > :first-child, .page__body > section > a:empty:first-child + *')).toMatch(/margin-top:\s*0;/)
        expect(ruleOf('.page__body > section > :last-child')).toMatch(/margin-bottom:\s*0;/)
        const phone = ruleOf('.page__body > section', mediaBody('(max-width: 47.99em)'))
        expect(phone).toMatch(/margin-top:\s*calc\(var\(--sprechzeit-space\) \* 2\);/)
        expect(phone).toMatch(/padding-top:\s*var\(--sprechzeit-space\);/)
    })

    it('hides every unfilled seam wrapper', () => {
        expect(ruleOf('.hero__media:empty, .card__media:empty, .contact__form:empty, .site-footer__col:empty')).toMatch(/display:\s*none;/)
    })
})
