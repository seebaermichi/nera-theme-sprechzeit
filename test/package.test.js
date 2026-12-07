// §S7 "Package": the tarball and the package.json fields of §S2.1 / §S19.1.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { contrast, loadYaml, parseYaml, tempDir } from '@nera-static/test-utils'
import { BUSINESS_SEAMS, PUBLIC_CLASSES, SEAMS, T_KEYS } from './contract.js'

const ROOT = path.resolve(import.meta.dirname, '..')
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

// §S19.1: the four optional peers of theme-business 3.0.0, at its floors.
const PEERS = {
    '@nera-static/plugin-contact-form': '^2.0.0',
    '@nera-static/plugin-images': '^1.0.2',
    '@nera-static/plugin-navigation': '^3.1.0',
    '@nera-static/plugin-social-media-links': '^3.0.0',
}

// Plugins only the fixture uses (§S19.1): no peers, since the theme styles
// none of their classes.
const FIXTURE_PLUGINS = {
    '@nera-static/plugin-one-page': '^3.1.0',
    '@nera-static/plugin-stacks': '^2.5.0',
}

describe('Package', () => {
    it('npm pack lists only package.json, README.md, LICENSE, CHANGELOG.md and files under views/, assets/, config/', () => {
        // npm ≤ 11 prints an array of reports, npm 12 an object keyed by
        // package name (the publish workflow installs npm@latest).
        const reports = JSON.parse(
            execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
                cwd: ROOT,
                encoding: 'utf-8',
                stdio: ['ignore', 'pipe', 'ignore'],
            }),
        )
        const [report] = Array.isArray(reports) ? reports : Object.values(reports)
        const files = report.files.map((file) => file.path).sort()

        expect(files).toContain('package.json')
        expect(files).toContain('README.md')
        expect(files).toContain('LICENSE')
        expect(files).toContain('config/theme.yaml')
        for (const file of files) {
            expect(file).toMatch(/^(package\.json|README\.md|LICENSE|CHANGELOG\.md|(views|assets|config)\/.+)$/)
            expect(file.startsWith('views/vendor/')).toBe(false)
            expect(file.endsWith('.js')).toBe(false)
        }
    })

    it('has the fields of §S2.1 with the exact values', () => {
        expect(pkg.name).toBe('@nera-static/theme-sprechzeit')
        // The version is the newest CHANGELOG entry, so a release that forgets
        // one of the two fails here.
        const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf-8')
        expect(pkg.version).toBe(changelog.match(/^## \[(\d+\.\d+\.\d+)\]/m)[1])
        expect(pkg.type).toBe('module')
        expect(pkg.license).toBe('MIT')
        expect(pkg.description).toBe('A quiet, light business theme for Nera, for practices and consultancies.')
        expect(pkg.keywords).toEqual(['nera', 'nera-theme', 'static-site-generator'])
        expect(pkg.files).toEqual(['views', 'assets', 'config', 'CHANGELOG.md'])
        expect(pkg.exports).toEqual({ './package.json': './package.json' })
        expect(pkg.engines).toEqual({ node: '>=22.12.0' })
        expect(pkg.nera).toEqual({ generator: '>=4.15.0' })
        expect(pkg.publishConfig).toEqual({ access: 'public' })
        expect(pkg.repository).toEqual({
            type: 'git',
            url: 'git+https://github.com/seebaermichi/nera-theme-sprechzeit.git',
        })
        expect(pkg.bugs.url).toBe('https://github.com/seebaermichi/nera-theme-sprechzeit/issues')
        expect(pkg.homepage).toBe('https://github.com/seebaermichi/nera-theme-sprechzeit#readme')
        expect(pkg.dependencies).toBeUndefined()
        expect(pkg.bin).toBeUndefined()
        expect(pkg.main).toBeUndefined()
    })

    it('declares the four plugins of §S19.1 as optional peers, and no peer for the fixture plugins', () => {
        expect(pkg.peerDependencies).toEqual(PEERS)
        expect(Object.keys(pkg.peerDependenciesMeta).sort()).toEqual(Object.keys(PEERS).sort())
        for (const meta of Object.values(pkg.peerDependenciesMeta)) {
            expect(meta).toEqual({ optional: true })
        }
    })

    it('installs the peers and the fixture plugins as devDependencies, next to the CLI', () => {
        for (const [name, range] of Object.entries({ ...PEERS, ...FIXTURE_PLUGINS })) {
            expect(pkg.devDependencies[name], name).toBe(range)
        }
        expect(pkg.devDependencies['@nera-static/nera']).toBe('^1.32.0')
    })

    it('is in the form npm pkg fix writes', () => {
        const before = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8')
        const tmp = tempDir('theme-sprechzeit-pkg-fix-')
        fs.writeFileSync(path.join(tmp, 'package.json'), before)
        execFileSync('npm', ['pkg', 'fix'], { cwd: tmp, stdio: 'ignore' })
        const after = fs.readFileSync(path.join(tmp, 'package.json'), 'utf-8')
        expect(JSON.parse(after)).toEqual(JSON.parse(before))
    })
})

describe('README and CHANGELOG', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8')
    const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf-8')
    const defaults = loadYaml(path.join(ROOT, 'config', 'theme.yaml'))
    const section = (heading) => readme.split(/^## /m).find((part) => part.startsWith(`${heading}\n`))

    it('shows config/theme.yaml exactly, so the documented defaults are the shipped ones', () => {
        const block = section('Configuration: `config/theme.yaml`').match(/```yaml\n(label:[\s\S]*?)```/)[1]
        expect(parseYaml(block)).toEqual(defaults)
    })

    it('records the contrast of every default pair as the tokens compute it', () => {
        // Short hex (`#fff`) expanded, as contrast() reads `#rrggbb` only.
        const long = (hex) => hex.replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i, '#$1$1$2$2$3$3')
        const color = defaults.tokens.color
        const line = section('Accessibility and privacy').split('\n').find((text) => text.includes('at least 4.5:1'))
        const pairs = [
            ['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['accent', 'bg'],
            ['accent', 'surface'], ['accent_text', 'accent'], ['focus', 'bg'], ['bg', 'text'],
        ]
        for (const [fg, bg] of pairs) {
            expect(line, `${fg} on ${bg}`).toContain(contrast(long(color[fg]), long(color[bg])).toFixed(2))
        }
        // The contact fields' border, `muted` on the fields' #fff (contrast.test.js reads both from theme.css).
        expect(line, 'muted field border on #fff').toContain(`${contrast(long(color.muted), '#ffffff').toFixed(2)}:1 on their white background`)
    })

    it('names every seam, t() key and public class of the contract, and no phone link', () => {
        for (const seam of [...SEAMS, ...BUSINESS_SEAMS]) expect(readme, seam).toContain(`\`${seam}\``)
        for (const key of T_KEYS) expect(section('Translations'), key).toContain(`\`${key}\``)
        for (const name of PUBLIC_CLASSES) expect(readme, name).toContain(`\`${name}\``)
        expect(readme).not.toContain('site-header__phone')
    })

    it('says the team portraits are samples to replace and keeps the photographs out of MIT', () => {
        expect(section('What your site must do')).toContain('**The three team portraits are samples to replace.**')
        expect(section('License')).toContain('Unsplash License')
    })

    it('links nothing that 404s on npm or GitHub: no ROADMAP, no plans/, every relative link a file in the repo', () => {
        expect(readme).not.toMatch(/ROADMAP|plans\//)
        // Links outside code: the examples in fences and backticks are not links.
        const prose = readme.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '')
        const relative = [...prose.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)]
            .map((m) => m[1])
            .filter((href) => !/^[a-z]+:/i.test(href))
        expect(relative).toContain('CHANGELOG.md')
        for (const href of relative) expect(fs.existsSync(path.join(ROOT, href)), href).toBe(true)
    })

    it('has a dated 1.0.0 entry in Keep a Changelog form that names every t() key', () => {
        expect(changelog).toMatch(/^## \[1\.0\.0\] - \d{4}-\d{2}-\d{2}$/m)
        const entry = changelog.split(/^## /m).find((part) => part.startsWith('[1.0.0]'))
        for (const bullet of entry.split('\n').filter((text) => /^\s*[-*] /.test(text))) expect(bullet).toMatch(/^- {3}\S/)
        for (const key of T_KEYS) expect(entry, key).toContain(`\`${key}\``)
    })
})
