/*
 * Картинки бренда: значки приложения, заставки айфона и картинка ссылки.
 * Запуск: node scripts/brand-images.mjs (нужен Playwright с Chromium).
 * Меняете цвет или логотип — запустите ещё раз, руками эти файлы не правят.
 */
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)('playwright')
const svg = readFileSync('app/brand/logo-light.svg', 'utf8')
const word = svg
// Только буква «М»: первые 120 единиц рисунка
const mark = svg.replace(/viewBox="[^"]*"/, 'viewBox="0 -13 120 116"')
const sofa = `data:image/webp;base64,${readFileSync('public/furniture/sofa.webp').toString('base64')}`

const BLUE = 'radial-gradient(90% 70% at 70% 8%, #4a70dc, transparent 70%), linear-gradient(#2a4cb0, #1b3684)'
const DROP = `border-radius:50%;background:radial-gradient(44% 18% at 36% 12%,rgb(255 255 255/.75),transparent 75%),linear-gradient(rgb(255 255 255/.2),rgb(255 255 255/.03));
  box-shadow:inset 0 0 0 max(1px,.5vmin) rgb(255 255 255/.5),inset 0 2vmin 5vmin rgb(255 255 255/.3),inset 0 -3vmin 7vmin rgb(10 20 70/.35),0 4vmin 9vmin rgb(8 16 56/.35)`
const page = (body) => `<style>*{margin:0;box-sizing:border-box}html,body{height:100%;overflow:hidden;background:transparent}svg{display:block;width:100%}</style>${body}`

/** scale: какую часть квадрата занимает буква; round: скругление фона */
const icon = (scale, round) => page(`<div style="height:100%;border-radius:${round};background:${BLUE};display:grid;place-items:center;overflow:hidden">
  <div style="grid-area:1/1;width:${scale * 1.62}%;aspect-ratio:1;${DROP}"></div><div style="grid-area:1/1;width:${scale}%">${mark}</div></div>`)
const splash = page(`<div style="height:100%;background:#21409a;display:grid;place-items:center"><div style="width:62vw">${word}</div></div>`)
const og = page(`<div style="height:100%;background:${BLUE};color:#fff;position:relative">
  <div style="position:absolute;left:72px;top:210px;width:470px">${word}</div>
  <p style="position:absolute;left:72px;top:380px;font:600 32px/1.25 'Sofia Sans','Noto Sans',sans-serif">Мебель и мастера Ташкента</p>
  <div style="position:absolute;right:40px;top:45px;width:540px;height:540px;overflow:hidden;border-radius:50%"><img src="${sofa}" style="width:100%;height:100%;object-fit:cover">
  <div style="position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 3px rgb(255 255 255/.7),inset 0 18px 50px rgb(255 255 255/.45),inset 0 -30px 70px rgb(10 20 70/.4)"></div></div></div>`)

const SPLASH = [[1125, 2436], [1170, 2532], [1179, 2556], [1206, 2622], [1242, 2688], [1260, 2736], [1284, 2778], [1290, 2796], [1320, 2868], [750, 1334], [828, 1792]]
const jobs = [
  ['public/icon-512.png', 512, 512, icon(54, '23%')],
  ['public/icon-192.png', 192, 192, icon(54, '23%')],
  ['public/icon-maskable.png', 512, 512, icon(44, '0')],
  ['public/apple-icon.png', 180, 180, icon(54, '0')],
  ['public/og.jpg', 1200, 630, og],
  ...SPLASH.map(([w, h]) => [`public/splash/${w}x${h}.png`, w, h, splash]),
]

const browser = await chromium.launch()
const tab = await browser.newPage()
for (const [path, width, height, html] of jobs) {
  await tab.setViewportSize({ width, height })
  await tab.setContent(html)
  await tab.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await tab.screenshot(path.endsWith('.jpg') ? { path, quality: 86, type: 'jpeg' } : { path, omitBackground: true })
}

// favicon.ico: один PNG 48×48 внутри контейнера ICO
await tab.setViewportSize({ width: 48, height: 48 })
await tab.setContent(icon(66, '23%'))
const png = await tab.screenshot({ omitBackground: true })
const head = Buffer.alloc(22)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(1, 4)
head.set([48, 48], 6)
head.writeUInt16LE(1, 10)
head.writeUInt16LE(32, 12)
head.writeUInt32LE(png.length, 14)
head.writeUInt32LE(22, 18)
writeFileSync('app/favicon.ico', Buffer.concat([head, png]))
await browser.close()
