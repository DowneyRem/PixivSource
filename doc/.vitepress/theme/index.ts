// .vitepress/theme/index.ts
import DefaultTheme from 'vitepress/theme'
import { useData } from 'vitepress'
import 'vitepress-markdown-timeline/dist/theme/index.css'
import { defineAsyncComponent, h, watch } from 'vue'
import BackToTop from './components/BackToTop.vue'
import CustomFooter from './components/CustomFooter.vue'
import DownToDiscuss from './components/DownToDiscuss.vue'
import FriendLinkFooter from './components/FriendLinkFooter.vue'
import NotFound from './components/NotFound.vue'
import PwaUpdatePrompt from './components/PwaUpdatePrompt.vue'
import UpdateTime from './components/UpdateTime.vue'
import './style/index.css'

// 写在 Markdown 里的组件。外壳（页脚、返回顶部、更新时间）仍同步，因为每页都挂。
const markdownComponent = (loader: () => Promise<{ default: object }>) =>
    defineAsyncComponent(loader)

const DownloadCard = markdownComponent(() => import('./components/DownloadCard.vue'))
const DownloadList = markdownComponent(() => import('./components/DownloadList.vue'))
const DragonChat = markdownComponent(() => import('./components/DragonChat.vue'))
const FriendLink = markdownComponent(() => import('./components/FriendLink.vue'))
const FriendLinkFooterHome = markdownComponent(() => import('./components/FriendLinkFooterHome.vue'))
const HomeUnderline = markdownComponent(() => import('./components/HomeUnderline.vue'))
const ImportAction = markdownComponent(() => import('./components/ImportAction.vue'))
const ImportRedirect = markdownComponent(() => import('./components/ImportRedirect.vue'))
const Sponsor = markdownComponent(() => import('./components/Sponsor.vue'))
const SummaryIndex = markdownComponent(() => import('./components/SummaryIndex.vue'))
const SummaryYear = markdownComponent(() => import('./components/SummaryYear.vue'))
const TeamGroups = markdownComponent(() => import('./components/TeamGroups.vue'))
const GiscusComments = markdownComponent(() => import('./components/GiscusComments.vue'))

const shouldMountGiscus = (frontmatter: { layout?: string; comment?: unknown }) => {
    if (frontmatter.layout === 'home') return false
    if (frontmatter.comment === false) return false
    return true
}

// ─────────────────────────────────────────────
// 彩虹背景动画（仅客户端）
// ─────────────────────────────────────────────
let homePageStyle: HTMLStyleElement | undefined

const isHomePage = (relativePath?: string) =>
    /^(?:index\.md|(?:en|zh-TW)\/index\.md)$/.test(relativePath || '')

function updateHomePageStyle(isHome: boolean) {
    if (typeof window === 'undefined') return

    if (isHome) {
        if (homePageStyle) return
        homePageStyle = document.createElement('style')
        homePageStyle.dataset.homeRainbow = 'true'
        homePageStyle.textContent = `
            :root {
                animation: rainbow 12s linear infinite;
            }
        `
        document.head.appendChild(homePageStyle)
    } else {
        if (!homePageStyle) return
        homePageStyle.remove()
        homePageStyle = undefined
    }
}

export default {
    extends: DefaultTheme,

    Layout() {
        const { frontmatter } = useData()
        return h(DefaultTheme.Layout, null, {
            'not-found': () => h(NotFound),
            'doc-before': () => h(UpdateTime),

            'layout-bottom': () => {
                // 页脚组件始终渲染，404 页面可通过 CSS 或组件内部自行控制显示
                return h('div', null, [
                    h(FriendLinkFooter),
                    h(CustomFooter),
                    h(PwaUpdatePrompt),
                ])
            },

            'doc-footer-before': () =>
                h('div', null, [h(BackToTop), h(DownToDiscuss)]),

            // 首页和 comment: false 不创建 Giscus，避免去拉评论 chunk
            'doc-after': () =>
                shouldMountGiscus(frontmatter.value) ? h(GiscusComments) : null,
        })
    },

    enhanceApp({ app, router }) {
        app.component('DownloadCard', DownloadCard)
        app.component('DownloadList', DownloadList)
        app.component('DragonChat', DragonChat)
        app.component('FriendLink', FriendLink)
        app.component('FriendLinkFooterHome', FriendLinkFooterHome)
        app.component('HomeUnderline', HomeUnderline)
        app.component('ImportAction', ImportAction)
        app.component('ImportRedirect', ImportRedirect)
        app.component('TeamGroups', TeamGroups)
        app.component('Sponsor', Sponsor)
        app.component('SummaryIndex', SummaryIndex)
        app.component('SummaryYear', SummaryYear)

        // 仅在客户端监听路由，控制彩虹背景
        if (typeof window !== 'undefined') {
            // 初始执行一次
            updateHomePageStyle(isHomePage(router.route.data?.relativePath))

            // 路由变化时更新
            watch(
                () => router.route.data?.relativePath,
                (path) => updateHomePageStyle(isHomePage(path)),
                { immediate: false }
            )
        }
    },
}