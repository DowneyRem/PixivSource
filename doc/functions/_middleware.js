export async function onRequest(context) {
    const ua = context.request.headers.get("User-Agent") || "";

    // 匹配 Anthropic / Claude 相关爬虫
    if (/ClaudeBot|Claude-SearchBot|Claude-User|anthropic-ai|Claude-Web/i.test(ua)) {
        return new Response("Not Found", {
            status: 404,
            headers: { "Content-Type": "text/plain" }
        });
    }

    // 其他请求正常放行
    return context.next();
}