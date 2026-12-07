import { contractSuite } from '@nera-static/test-utils/theme'
import { CONTRACT } from './contract.js'
import { ROOT } from './variants.js'

contractSuite({ root: ROOT, ...CONTRACT })
