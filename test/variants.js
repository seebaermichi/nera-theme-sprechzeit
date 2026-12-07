// The fixture variants the global setup builds once per run, and the values
// the tests read back from them.
import fs from 'node:fs'
import path from 'node:path'
import { loadYaml, writeFiles } from '@nera-static/test-utils'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const SITE = path.join(ROOT, 'test', 'site')

export const OVERRIDE = { token: 'color.accent', value: '#006400' }

// A site token the theme does not define, with a value that would close the rule.
export const INJECTED = { token: 'color.injected', value: 'red}body{display:none' }

export const VARIANTS = {
    // The fixture as committed.
    default: null,
    // Tokens: a changed accent and a site token with `}`. The fixture's own
    // footer_links stay. JSON is YAML.
    overrides: (site) => writeFiles(site, {
        'config/theme.yaml': `${JSON.stringify({
            tokens: { color: { accent: OVERRIDE.value, injected: INJECTED.value } },
            footer_links: loadYaml(path.join(SITE, 'config', 'theme.yaml')).footer_links,
        }, null, 4)}\n`,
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
}
