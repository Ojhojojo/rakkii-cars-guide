import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import ClientWalkthrough from './components/ClientWalkthrough.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ClientWalkthrough', ClientWalkthrough)
  }
} satisfies Theme
