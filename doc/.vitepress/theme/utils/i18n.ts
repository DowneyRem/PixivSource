import { useData } from 'vitepress'
import { computed } from 'vue'
import { lookupUiMessage, resolveUiLocale, type UiMessageKey } from '../i18n/messages'

/**
 * 界面短句。文案在 theme/i18n/messages.ts，组件只传 key。
 */
export function useI18n() {
    const { lang } = useData()
    const locale = computed(() => resolveUiLocale(lang.value || ''))

    function t<K extends UiMessageKey>(key: K) {
        return lookupUiMessage(locale.value, key)
    }

    return { t, lang, locale }
}
