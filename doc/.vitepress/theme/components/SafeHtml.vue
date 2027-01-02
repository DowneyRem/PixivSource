<script lang="ts">
import { defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { parseSafeHtml, type SafeHtmlProfile, type SafeNode } from '../utils/safeHtml'

const toChild = (node: SafeNode): VNodeChild => {
    if (node.kind === 'text') return node.text
    const children = node.children.length ? node.children.map(toChild) : undefined
    return h(node.tag, node.attrs, children)
}

export default defineComponent({
    name: 'SafeHtml',
    props: {
        html: { type: String, default: '' },
        profile: { type: String as PropType<SafeHtmlProfile>, default: 'html' },
    },
    setup(props) {
        return () => parseSafeHtml(props.html, props.profile).map(toChild)
    },
})
</script>
