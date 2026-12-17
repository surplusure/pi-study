import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Pi 学习笔记',
  description: '从源码一步一步复刻 Pi 终端 AI 编程 Agent',
  lang: 'zh-CN',
  lastUpdated: true,
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '入门', link: '/getting-started/run-from-source' }
    ],
    sidebar: [
      {
        text: '入门',
        items: [
          { text: '1. 从源码跑起原始仓库', link: '/getting-started/run-from-source' }
        ]
      }
    ],
    outline: { level: [2, 3] },
    search: { provider: 'local' }
  }
})
