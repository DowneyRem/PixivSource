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
import './style/index.css'

// 彩虹背景动画样式
let homePageStyle: HTMLStyleElement | undefined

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

        // 彩虹背景动画样式
        const isHomePage = (path: string) =>
            /^(?:index\.md|(?:en|zh-TW)\/index\.md)$/.test(path)
        if (typeof window !== 'undefined') {
            watch(
                () => router.route.data.relativePath,
                (path) => updateHomePageStyle(isHomePage(path)),
                { immediate: true }
            )
        }
    }
}

// 彩虹背景动画样式
function updateHomePageStyle(value: boolean) {
    if (value) {
        if (homePageStyle) return

        homePageStyle = document.createElement('style')
        homePageStyle.innerHTML = `
    :root {
      animation: rainbow 12s linear infinite
    }`
        document.body.appendChild(homePageStyle)
    } else {
        if (!homePageStyle) return

        homePageStyle.remove()
        homePageStyle = undefined
    }
}