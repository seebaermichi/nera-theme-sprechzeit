// §S7 "Contrast": the ten default pairs of §S20 for Sprechzeit, computed from
// config/theme.yaml, each reach 4.5:1 (WCAG 2.2 relative luminance) and
// match the ratios recorded there. The last two pairs are the inverted ones
// (the skip link prints bg on text). theme.css colours text only with the
// tokens, so the pairs on the page are these pairs.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrast, loadYaml } from '@nera-static/test-utils'

const ROOT = path.resolve(import.meta.dirname, '..')
// The defaults are written in the short form where one exists (`#fff`, as
// nera-stan's css/color-hex-length asks of theme.css, which repeats them);
// the contrast helper reads `#rrggbb` only.
const long = (hex) => hex.replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i, '#$1$1$2$2$3$3')
const color = Object.fromEntries(Object.entries(loadYaml(path.join(ROOT, 'config', 'theme.yaml')).tokens.color)
    .map(([name, value]) => [name, long(value)]))

// §S20, "Contrast of the defaults", the sprechzeit line, as `fg/bg: ratio`.
const RECORDED = {
    'text/bg': 13.87,
    'text/surface': 11.95,
    'muted/bg': 5.87,
    'muted/surface': 5.05,
    'accent/bg': 7.30,
    'accent/surface': 6.29,
    'accent_text/accent': 7.63,
    'focus/bg': 6.59,
    'bg/text': 13.87,
    'surface/text': 11.95,
}

describe('Contrast', () => {
    for (const [pair, recorded] of Object.entries(RECORDED)) {
        const [fg, bg] = pair.split('/')

        it(`${fg} on ${bg} reaches 4.5:1 and the ratio recorded in §S20`, () => {
            const ratio = contrast(color[fg], color[bg])
            expect(ratio).toBeGreaterThanOrEqual(4.5)
            // §S20 records two decimals.
            expect(Math.abs(ratio - recorded)).toBeLessThan(0.01)
        })
    }
})

describe('Colours in theme.css', () => {
    const css = fs.readFileSync(path.join(ROOT, 'assets', 'css', 'theme.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

    it('sets every text colour from a --sprechzeit-* alias or inherits it', () => {
        const values = [...css.matchAll(/(?:^|[\s;{])color:\s*([^;]+);/g)].map((m) => m[1])
        expect(values.length).toBeGreaterThan(15)
        for (const value of values) expect(value).toMatch(/^(var\(--sprechzeit-[a-z-]+\)|inherit)$/)
    })

    it('fades no text with opacity, which would leave the computed pairs', () => {
        expect(css).not.toMatch(/(^|[\s;{])opacity\s*:/)
    })
})
