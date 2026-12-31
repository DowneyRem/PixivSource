// 每个 JSON 单独一条频道消息。有 message_id 就改原消息，没有就新发。
import fs from "node:fs"
import path from "node:path"

const token = process.env.BOT_TOKEN
const chatId = process.env.CHANNEL_ID
const release = JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
const files = process.argv.slice(3)
const tag = String(release.tagName || release.tag_name || "").replace(/^v/i, "").split("-")[0]
const body = release.body || ""

let ids = String(process.env.TG_MSG_IDS || "").split(",").map(id => id.trim()).filter(Boolean)
if (ids.length !== files.length) {
    ids = (body.match(/<!--\s*telegram-messages:([0-9,]+)\s*-->/)?.[1] || "").split(",").filter(Boolean)
}

function caption(file) {
    const base = path.basename(file)
    const name = base.toLowerCase().startsWith("linpx") ? "Linpx" : "Pixiv"
    const importUrl = `https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/${base}`
    return [
        `<b>#${name} ${tag} @PixivSource</b>`,
        "<b>🔰 导入方法</b>",
        "<b>https://pixivsource.pages.dev/ImportBookSource</b>",
        "<b>📚 功能手册</b>",
        `<b>https://pixivsource.pages.dev/${name}</b>`,
        "",
        "<b>📄 文件导入：下载后使用阅读打开</b>",
        "<b>🌐 网络导入/规则订阅：</b>",
        `<code>${importUrl}</code>`,
        "",
        "🔗 <b>项目地址：</b>",
        "<b>https://github.com/DowneyRem/PixivSource</b>",
    ].join("\n")
}

async function call(method, form) {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", body: form })
    const data = await response.json()
    if (!data.ok) throw new Error(`${method} 失败：${data.description || response.status}`)
    return data.result
}

function part(file) {
    return { blob: new Blob([fs.readFileSync(file)]), name: path.basename(file) }
}

async function send(file) {
    const form = new FormData()
    const document = part(file)
    form.append("chat_id", chatId)
    form.append("caption", caption(file))
    form.append("parse_mode", "HTML")
    form.append("document", document.blob, document.name)
    return String((await call("sendDocument", form)).message_id)
}

async function edit(file, messageId) {
    const form = new FormData()
    const document = part(file)
    form.append("chat_id", chatId)
    form.append("message_id", messageId)
    form.append("media", JSON.stringify({
        type: "document",
        media: "attach://file",
        caption: caption(file),
        parse_mode: "HTML",
    }))
    form.append("file", document.blob, document.name)
    try {
        await call("editMessageMedia", form)
    } catch (error) {
        if (!/message is not modified/i.test(error.message)) throw error
    }
}

if (!token || !chatId) throw new Error("缺少 BOT_TOKEN 或 CHANNEL_ID")
if (!tag) throw new Error("release.json 缺少 tagName")
if (files.some(file => !file.toLowerCase().endsWith(".json"))) throw new Error("只发 JSON 文件")

const sent = []
for (let index = 0; index < files.length; index++) {
    if (ids.length === files.length) await edit(files[index], ids[index])
    else sent.push(await send(files[index]))
}

const messageIds = ids.length === files.length ? ids : sent
const notes = `${body.replace(/<!--\s*telegram-messages:[0-9,]+\s*-->/g, "").trimEnd()}\n\n<!-- telegram-messages:${messageIds.join(",")} -->\n`
if (process.env.TG_NOTES_PATH) fs.writeFileSync(process.env.TG_NOTES_PATH, notes)
if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `notes_changed=${notes === body ? "false" : "true"}\n`)
}
console.log(messageIds.join(","))
