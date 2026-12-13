import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Rakkii Cars Guide',
  base: '/rakkii-cars-guide/',
  description: 'Short video walkthroughs and quick-reference guides for Rakkii Cars Ops.',
  lang: 'en-PH',
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    nav: [
      { text: 'Overview', link: '/guides/overview' },
      { text: 'Daily Essentials', link: '/guides/daily-essentials' },
      {
        text: 'By Role',
        items: [
          { text: 'Sales Advisor', link: '/guides/sales' },
          { text: 'Purchaser', link: '/guides/purchaser' },
          { text: 'Workshop (Gatekeeper / Tech / JC)', link: '/guides/workshop' },
          { text: 'Owner / GM', link: '/guides/owner-gm' },
        ],
      },
    ],
    search: { provider: 'local' },
    outline: { level: [2, 3], label: 'On this page' },
    sidebar: [
      {
        text: 'Start Here',
        items: [
          { text: '1. How a Car Moves', link: '/guides/overview' },
          { text: '2. Sign In, Dashboard & Clock In', link: '/guides/daily-essentials' },
        ],
      },
      {
        text: 'Role Guides',
        items: [
          { text: '3. Sales Advisor', link: '/guides/sales' },
          { text: '4. Purchaser / Partsman', link: '/guides/purchaser' },
          { text: '5. Workshop Team', link: '/guides/workshop' },
          { text: '6. Owner & General Manager', link: '/guides/owner-gm' },
        ],
      },
    ],
    docFooter: { prev: 'Previous guide', next: 'Next guide' },
    footer: {
      message: 'Short video-first guides for Rakkii Cars Ops.',
      copyright: 'RAKKII CARS OPC',
    },
  },
})
