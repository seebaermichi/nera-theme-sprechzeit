// The fixture variants the global setup builds once per run, and the values
// the tests read back from them.
import fs from 'node:fs'
import path from 'node:path'
import { listFiles, loadYaml, writeFiles } from '@nera-static/test-utils'
import { appendYaml } from '@nera-static/test-utils/theme'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const SITE = path.join(ROOT, 'test', 'site')

export const OVERRIDE = { token: 'color.accent', value: '#006400' }

// A site token the theme does not define, with a value that would close the rule.
export const INJECTED = { token: 'color.injected', value: 'red}body{display:none' }

// What the fixture's footer-extra override prints.
export const MARKER = '<!-- fixture: footer-extra override-->'

export const BASE_PATH = '/sub'

// `extra_css` of the overrides variant: one same-origin entry, which the
// variant provides, then every form that points at another host or is not
// root-absolute.
export const EXTRA_CSS = [
    '/css/site.css',
    'https://example.org/x.css',
    '//example.org/y.css',
    '/\\example.org/z.css',
    '/\t/example.org/t.css',
    '/\r/example.org/r.css',
    '/\n/example.org/n.css',
    'css/relative.css',
]

// The address fields of `business` in config/app.yaml (§S3.1).
const ADDRESS_FIELDS = ['street', 'postal_code', 'city', 'country', 'phone', 'email']

// config/app.yaml without the `business` keys named, written back as JSON
// (which is YAML).
const withoutBusiness = (site, keys) => {
    const file = path.join(site, 'config', 'app.yaml')
    const app = loadYaml(file)
    for (const key of keys) delete app.business[key]
    fs.writeFileSync(file, `${JSON.stringify(app, null, 4)}\n`)
}

// Rewrite one file of the mirror through `change(text)`.
const editFile = (file, change) => fs.writeFileSync(file, change(fs.readFileSync(file, 'utf-8')))

// text.replace that throws when `pattern` matches nothing, so a variant
// cannot silently build the fixture unchanged after the fixture moved on.
const replaceOnce = (text, pattern, replacement) => {
    if (!pattern.test(text)) {
        throw new Error(`variants.js: ${pattern} matches nothing; the fixture changed under the variant.`)
    }
    return text.replace(pattern, replacement)
}

// A `facts:` list in frontmatter lines.
const factsLines = (pairs) => ['facts:', ...pairs.flatMap(({ label, value }) => [`    - label: ${label}`, `      value: '${value}'`])]

// Frontmatter lines added after the `slug:` line of an English page.
const afterSlug = (site, page, lines) =>
    editFile(path.join(site, 'pages', page), (text) => replaceOnce(text, /^(slug: .*\n)/m, `$1${lines.join('\n')}\n`))

// What the `facts` variant writes (§S19.2): an entry without a value before
// the home page's four pairs and a fifth complete pair after them; pairs on
// a default and on the gallery page, which the fixture leaves without; a
// list of incomplete entries and an empty list.
export const FACTS = {
    incomplete: 'Founded',
    fifth: { label: 'Parking', value: 'In the courtyard' },
    default: [{ label: 'Therapists', value: '3' }, { label: 'Rooms', value: '4' }],
    gallery: [{ label: 'Floor', value: 'Second' }, { label: 'Lift', value: 'From the courtyard' }, { label: 'Rooms', value: '4' }],
}

export const VARIANTS = {
    // The fixture as committed.
    default: null,
    // Tokens: a changed accent and a site token with `}`; same origin only:
    // `extra_css` entries pointing at other hosts. The fixture's own
    // footer_links stay. JSON is YAML, and it writes the tab, CR and LF of
    // EXTRA_CSS as escapes.
    overrides: (site) => writeFiles(site, {
        'config/theme.yaml': `${JSON.stringify({
            tokens: { color: { accent: OVERRIDE.value, injected: INJECTED.value } },
            extra_css: EXTRA_CSS,
            footer_links: loadYaml(path.join(SITE, 'config', 'theme.yaml')).footer_links,
        }, null, 4)}\n`,
        'theme/assets/css/site.css': '.site-main { outline: 0; }\n',
    }),
    // Without plugins: no plugin dependency, no vendor copies, no seam
    // overrides (every seam at the theme's default), and no .neraignore
    // (without plugin-images the originals are what the pages show).
    noplugins: (site) => {
        const pkgFile = path.join(site, 'package.json')
        const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf-8'))
        delete pkg.dependencies
        writeFiles(site, {
            'package.json': `${JSON.stringify(pkg, null, 4)}\n`,
            '.neraignore': null,
            'theme/views/vendor': null,
            'theme/views/partials': null,
        })
    },
    // No address and no contact details in `business`: the English home
    // page's div.visit holds the opening hours only. The German home page
    // loses `show_hours` and with it div.visit.
    noaddress: (site) => {
        withoutBusiness(site, ADDRESS_FIELDS)
        editFile(path.join(site, 'pages', 'de', 'index.md'), (text) => replaceOnce(text, /^show_hours: true\n/m, ''))
    },
    // No opening hours in `business`: div.visit holds the address only.
    nohours: (site) => withoutBusiness(site, ['hours', 'hours_note']),
    // facts edge cases (§S19.2), see FACTS: home keeps its four pairs,
    // first-visit.html and practice.html (gallery) show theirs, imprint.html
    // (only incomplete entries) and privacy.html (an empty list) render no dl.
    facts: (site) => {
        editFile(path.join(site, 'pages', 'index.md'), (text) => replaceOnce(
            replaceOnce(text, /^facts:\n/m, `facts:\n    - label: ${FACTS.incomplete}\n`),
            /^(\s+value: Step-free\n)/m,
            `$1    - label: ${FACTS.fifth.label}\n      value: '${FACTS.fifth.value}'\n`,
        ))
        afterSlug(site, 'first-visit.md', factsLines(FACTS.default))
        afterSlug(site, 'practice.md', factsLines(FACTS.gallery))
        afterSlug(site, 'imprint.md', ['facts:', '    - label: Since', "    - value: '2014'"])
        afterSlug(site, 'privacy.md', ['facts: []'])
    },
    // The two stacks of each language with their stack_order swapped, so
    // the order on the page follows stack_order, not the file names.
    reordered: (site) => {
        for (const dir of ['stacks', path.join('de', 'stacks')]) {
            for (const [file, order] of [['p1.md', 2], ['p2.md', 1]]) {
                editFile(path.join(site, 'pages', dir, file), (text) => replaceOnce(text, /^stack_order: \d+$/m, `stack_order: ${order}`))
            }
        }
    },
    // Subdirectory deploy.
    sub: (site) => appendYaml(site, 'app.yaml', `base_path: ${BASE_PATH}`),
    // No `lang` in config/app.yaml and none in the English pages: their
    // <html lang> falls back to `en`.
    lang: (site) => {
        editFile(path.join(site, 'config', 'app.yaml'), (text) => replaceOnce(text, /^lang: .*\n/m, ''))
        for (const file of listFiles(path.join(site, 'pages'), ['.md'])) {
            editFile(path.join(site, 'pages', file), (text) => text.replace(/^lang: en\n/m, ''))
        }
    },
}
