import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import YouTubeGuide from './components/YouTubeGuide.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('YouTubeGuide', YouTubeGuide)
  },
} satisfies Theme
