// .vitepress/theme/index.ts
import DefaultTheme from 'vitepress/theme'
import 'vitepress-markdown-timeline/dist/theme/index.css'
import { h, watch } from 'vue'
import BackToTop from './components/BackToTop.vue'
import CustomFooter from './components/CustomFooter.vue'
import DownloadCard from './components/DownloadCard.vue'
import DownloadList from './components/DownloadList.vue'
import DownToDiscuss from './components/DownToDiscuss.vue'
import DragonChat from './components/DragonChat.vue'
import FriendLink from './components/FriendLink.vue'
import FriendLinkFooter from './components/FriendLinkFooter.vue'
import FriendLinkFooterHome from './components/FriendLinkFooterHome.vue'
import GiscusComments from './components/GiscusComments.vue'
import HomeUnderline from './components/HomeUnderline.vue'
import ImportAction from './components/ImportAction.vue'
import ImportRedirect from './components/ImportRedirect.vue'
import NotFound from './components/NotFound.vue'
import PwaUpdatePrompt from './components/PwaUpdatePrompt.vue'
import Sponsor from './components/Sponsor.vue'
import TeamGroups from './components/TeamGroups.vue'
import UpdateTime from './components/UpdateTime.vue'
import SummaryIndex from './components/SummaryIndex.vue'
import SummaryYear from './components/SummaryYear.vue'
import './style/index.css'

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
        // 不再在这里调用 useRoute()，避免 SSR 边缘问题
        // 404 判断改为通过路由数据在客户端处理，或直接始终渲染 NotFound 插槽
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

            'doc-after': () => h(GiscusComments),
        })
    },

    enhanceApp({ app, router }) {
        // 注册全局组件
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

            // 可选：用 afterEach 更可靠（部分 VitePress 版本推荐）
            // router.afterEach((to) => {
            //     updateHomePageStyle(isHomePage(to.data?.relativePath))
            // })
        }
    },
}