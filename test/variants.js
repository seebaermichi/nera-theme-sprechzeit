// The fixture variants the global setup builds once per run, and the values
// the tests read back from them.
import path from 'node:path'
import { writeFiles } from '@nera-static/test-utils'

export const ROOT = path.resolve(import.meta.dirname, '..')

export const OVERRIDE = { token: 'color.accent', value: '#006400' }

// A site token the theme does not define, with a value that would close the rule.
export const INJECTED = { token: 'color.injected', value: 'red}body{display:none' }

export const VARIANTS = {
    // The fixture as committed.
    default: null,
    // Tokens: a changed accent and a site token with `}`.
    overrides: (site) => writeFiles(site, {
        'config/theme.yaml': [
            'tokens:',
            '    color:',
            `        accent: '${OVERRIDE.value}'`,
            `        injected: '${INJECTED.value}'`,
            '',
        ].join('\n'),
    }),
}
