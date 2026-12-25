// doc/.vitepress/theme/utils/i18n.ts
import { useData } from 'vitepress'
import { computed } from 'vue'

/**
 * 统一 i18n
 * 优先匹配完整语言代码（zh-CN / zh-TW / en-US），
 * 再回退到短代码（zh / en），最后给默认值。
 */
export function useI18n<T extends Record<string, any>>(messages: T) {
    const { lang } = useData()

    const t = computed(() => {
        const current = lang.value || ''
        const short = current.split('-')[0]

        return (
            messages[current] ||
            messages[short] ||
            messages['zh-CN'] ||
            messages['en'] ||
            messages['zh'] ||
            Object.values(messages)[0]
        )
    })

    return { t, lang }
}