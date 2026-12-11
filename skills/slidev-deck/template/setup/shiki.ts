// The code theme. Slidev's default puts comments and several kinds of token
// below 4.5:1 against a light slide, which the measurement reports; the
// high-contrast GitHub themes keep every token above it.
import { defineShikiSetup } from '@slidev/types'

export default defineShikiSetup(() => ({
  themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
}))
