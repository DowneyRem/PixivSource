<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useI18n } from '../utils/i18n'

const messages = {
  'zh-CN': '跳转到评论区',
  'zh-TW': '跳到評論區',
  'en-US': 'Jump to comments',
  zh: '跳转到评论区',
  en: 'Jump to comments',
}
const { t: title } = useI18n(messages)

const props = defineProps({
    // 目标容器 ID，通常是 giscus
    targetId: {
        type: String,
        default: "giscus"
    }
});

const showDiscuss = ref(false);

let resizeObserver = null;
let targetElement = null;
let resizeFrame = 0;
let settleTimer = 0;

const getTargetTop = (el) =>
    Math.max(0, window.scrollY + el.getBoundingClientRect().top - 20);

const scrollToTarget = (el) => {
    window.scrollTo({
        top: getTargetTop(el),
        behavior: "smooth"
    });
};

const stopTrackingTarget = () => {
    resizeObserver?.disconnect();
    resizeObserver = null;
    targetElement = null;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
    window.clearTimeout(settleTimer);
    settleTimer = 0;

    window.removeEventListener("wheel", stopTrackingTarget);
    window.removeEventListener("touchstart", stopTrackingTarget);
    window.removeEventListener("keydown", stopTrackingTarget);
    window.removeEventListener("pointerdown", stopTrackingTarget);
};

const scheduleAlignmentCheck = () => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
        settleTimer = 0;
        if (!targetElement) return;

        if (Math.abs(window.scrollY - getTargetTop(targetElement)) <= 2) {
            stopTrackingTarget();
        } else {
            scrollToTarget(targetElement);
        }
    }, 700);
};

const trackTargetExpansion = (el) => {
    stopTrackingTarget();
    targetElement = el;

    resizeObserver = new ResizeObserver(() => {
        if (!targetElement?.isConnected) {
            stopTrackingTarget();
            return;
        }

        if (resizeFrame) return;
        resizeFrame = requestAnimationFrame(() => {
            resizeFrame = 0;
            if (targetElement) scrollToTarget(targetElement);
        });
    });
    resizeObserver.observe(el);
    resizeObserver.observe(document.body);

    window.addEventListener("wheel", stopTrackingTarget, { passive: true });
    window.addEventListener("touchstart", stopTrackingTarget, {
        passive: true
    });
    window.addEventListener("keydown", stopTrackingTarget);
    window.addEventListener("pointerdown", stopTrackingTarget, {
        passive: true
    });
};

/**
 * 点击后只滚到评论区顶部，并在 Giscus iframe 异步撑高后继续对齐到同一位置
 */
const scrollToComments = () => {
    const el = document.getElementById(props.targetId);
    if (!el) return;

    trackTargetExpansion(el);
    scrollToTarget(el);
};

const handleScroll = () => {
    if (targetElement) {
        showDiscuss.value = false;
        scheduleAlignmentCheck();
        return;
    }

    const el = document.getElementById(props.targetId);
    if (!el) {
        showDiscuss.value = false;
        return;
    }

    const { scrollY, innerHeight } = window;
    const { scrollHeight } = document.documentElement;

    // 接近底部 350px 时隐藏，避免挡住输入框
    const atBottom = (scrollY + innerHeight) > (scrollHeight - 350);
    const reachedComments = scrollY >= getTargetTop(el) - 100;

    showDiscuss.value = scrollY > 100 && !atBottom && !reachedComments;
};

onMounted(() => {
    window.addEventListener("scroll", handleScroll);
    handleScroll();
});

onBeforeUnmount(() => {
    window.removeEventListener("scroll", handleScroll);
    stopTrackingTarget();
});
</script>

<template>
    <Transition name="fade">
        <div class="discuss-btn-container" v-show="showDiscuss">
            <div class="discuss-main" :title="title" @click="scrollToComments">
                <svg class="icon" viewBox="0 0 1024 1024">
                    <path d="M512 64C264.6 64 64 221.3 64 416c0 108.3 61.2 205.1 157.1 270.8L160 896l191.1-95.5c50.3 14.7 104.1 22.8 160.9 22.8 247.4 0 448-157.3 448-352S759.4 64 512 64z" fill="#FFF"/>
                </svg>
            </div>
        </div>
    </Transition>
</template>

<style scoped>
/* 还原到你最初定义的坐标和尺寸 */
.discuss-btn-container {
    position: fixed;
    bottom: 90px;
    right: 20px;
    width: 60px;
    height: 60px;
    z-index: 999;
    user-select: none;
}

.discuss-main {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    cursor: pointer;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background-color: #10b981;
    padding: 10px;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.discuss-main:hover {
    background-color: #059669;
    /* 悬停微调，保持你原有的 translate 逻辑 */
    transform: translate(-50%, -60%);
    box-shadow: 0 6px 16px rgba(5, 150, 105, 0.4);
}

.discuss-main:active {
    transform: translate(-50%, -50%) scale(0.9);
}

.icon {
    width: 22px;
    height: 22px;
}

.fade-enter-active,
.fade-leave-active {
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
    transform: translateY(20px) scale(0.8);
}
</style>