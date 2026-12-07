// §S7 "Distinct" (§S20): Sprechzeit's body font family is its own, not that
// of its two siblings and not Plain's (theme-business 3.0.0, theme-blog).
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadYaml } from '@nera-static/test-utils'

const ROOT = path.resolve(import.meta.dirname, '..')

// The other themes' default `tokens.font.body`: Werkbank and the two Plain
// themes as shipped, Tresen as §S20 specifies it.
const OTHER_BODIES = {
    'theme-business 3.0.0 (Plain)': "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif",
    'theme-blog (Plain)': "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    'theme-werkbank': "'Archivo Variable', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
    'theme-tresen': "'Karla Variable', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
}

// The first family of a font stack, without quotes.
const family = (stack) => stack.split(',')[0].trim().replace(/^['"]|['"]$/g, '')

describe('Distinct', () => {
    const { font } = loadYaml(path.join(ROOT, 'config', 'theme.yaml')).tokens

    it('names Figtree first for text and ends in sans-serif', () => {
        expect(family(font.body)).toBe('Figtree Variable')
        expect(font.body).toMatch(/,\s*sans-serif$/)
    })

    it('names Newsreader first for headings and ends in serif', () => {
        expect(family(font.heading)).toBe('Newsreader Variable')
        expect(font.heading).toMatch(/,\s*serif$/)
    })

    for (const [theme, other] of Object.entries(OTHER_BODIES)) {
        it(`has another body family than ${theme}`, () => {
            expect(family(font.body)).not.toBe(family(other))
        })
    }
})
