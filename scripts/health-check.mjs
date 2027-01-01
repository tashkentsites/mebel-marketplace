/**
 * Проверка живого сайта снаружи: открывается ли он и закрыты ли личные данные.
 * Только читает, ничего не меняет и не печатает найденные данные.
 *
 *   node scripts/health-check.mjs
 *
 * Код выхода: 0 — всё хорошо, 1 — есть проблема, 2 — проверить не удалось
 * (сеть закрыта), это не значит, что сайт сломан.
 */
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)
const SITE = 'https://top-mebel.uz'
const env = readFileSync(new URL('../.env.production', import.meta.url), 'utf8')
const setting = (name) => env.match(new RegExp(`^${name}=(.+)$`, 'm'))?.[1].trim()
const DB = setting('NEXT_PUBLIC_SUPABASE_URL')
const KEY = setting('NEXT_PUBLIC_SUPABASE_ANON_KEY')

/** curl, а не fetch: он сам ходит через прокси, если тот настроен. */
async function get(url, args = []) {
  const mark = '\n@@status '
  try {
    const { stdout } = await run('curl', ['-sS', '-i', '-m', '25', '--suppress-connect-headers',
      '-w', `${mark}%{http_code} %{time_total}`, ...args, url], { maxBuffer: 20e6 })
    const at = stdout.lastIndexOf(mark)
    const [status, seconds] = stdout.slice(at + mark.length).split(' ').map(Number)
    const text = stdout.slice(0, at)
    const split = text.search(/\r?\n\r?\n/)
    return { status, seconds, head: text.slice(0, split).toLowerCase(), body: text.slice(split).trim() }
  } catch (error) {
    const why = String(error.stderr || error.message).trim()
    // Отказал наш прокси, а не сайт
    if (/CONNECT tunnel failed/i.test(why)) return { closed: true, why }
    return { status: 0, seconds: 0, head: '', body: '', why }
  }
}

const results = []
async function check(name, url, args, test) {
  let r = await get(url, args)
  let problem = r.closed ? null : test(r)
  // Разовый сбой сети — не поломка: перепроверяем один раз
  if (problem) {
    await new Promise((done) => setTimeout(done, 3000))
    r = await get(url, args)
    problem = r.closed ? null : test(r)
  }
  results.push({ name, state: r.closed ? 'closed' : problem ? 'bad' : 'ok', note: r.closed ? r.why : problem ?? '' })
}

const failed = (r) => `ответ ${r.status}${r.why ? ` (${r.why})` : ''}`
const page = (r) =>
  r.status !== 200 ? failed(r)
  : !/<\/html>/i.test(r.body) ? 'страница пришла не целиком'
  : r.seconds > 8 ? `открывается слишком долго: ${r.seconds.toFixed(1)} с`
  : null
const asGuest = ['-H', `apikey: ${KEY}`]

await Promise.all([
  ...['/', '/catalog', '/companies', '/news', '/auth', '/support'].map((path) =>
    check(`Страница ${path}`, SITE + path, [], page)),

  ...['/dashboard', '/admin', '/account'].map((path) =>
    check(`${path} закрыт без входа`, SITE + path, [], (r) =>
      r.status >= 300 && r.status < 400 && /location:.*\/auth/.test(r.head) ? null : failed(r))),

  check('Заголовки защиты', SITE, [], (r) => {
    const missing = ['content-security-policy', 'x-content-type-options', 'strict-transport-security', 'referrer-policy']
      .filter((h) => !r.head.includes(`\n${h}:`))
    return missing.length ? `нет: ${missing.join(', ')}` : null
  }),
  check('Бот не верит чужим запросам', `${SITE}/api/telegram`,
    ['-X', 'POST', '-H', 'content-type: application/json', '-d', '{}'],
    (r) => (r.status === 401 ? null : failed(r))),
  ...['/.env', '/.env.production', '/.git/config'].map((path) =>
    check(`${path} не отдаётся`, SITE + path, [], (r) =>
      r.status === 200 && /supabase|\[core\]/i.test(r.body) ? 'файл виден всем' : null)),

  check('База отвечает', `${DB}/rest/v1/categories?select=id&limit=1`, asGuest, (r) =>
    r.status === 200 && r.body.startsWith('[{') ? null : failed(r)),
  // Гостю должны вернуть отказ или пустой список. Данные в ответе — утечка.
  ...['profiles', 'clients', 'orders', 'order_attachments', 'support_tickets', 'app_secrets',
    'contact_views', 'view_marks', 'phone_code_sends', 'promotions', 'subscriptions'].map((table) =>
    check(`Гость не читает ${table}`, `${DB}/rest/v1/${table}?select=*&limit=1`, asGuest, (r) =>
      r.status === 200 ? (r.body === '[]' ? null : 'ДАННЫЕ ВИДНЫ ВСЕМ')
      : [401, 403, 404].includes(r.status) ? null : failed(r))),
  ...['phone_public', 'telegram_chat_id', 'telegram_link_code', 'moderation_note'].map((column) =>
    check(`Гость не читает companies.${column}`, `${DB}/rest/v1/companies?select=${column}&limit=1`, asGuest, (r) =>
      r.status === 200 ? 'СТОЛБЕЦ ОТКРЫТ ВСЕМ' : [400, 401, 403].includes(r.status) ? null : failed(r))),
  check('Гость не читает companies_private', `${DB}/rest/v1/companies_private?select=id&limit=1`, asGuest, (r) =>
    r.status === 200 ? 'ЛИЧНЫЕ ПОЛЯ ОТКРЫТЫ ВСЕМ' : [401, 403].includes(r.status) ? null : failed(r)),
  // Данные выдуманные: даже если функция откроется, она ничего не изменит
  check('Номер не подтвердить в обход бота', `${DB}/rest/v1/rpc/verify_phone_by_telegram`,
    ['-X', 'POST', ...asGuest, '-H', 'content-type: application/json', '-d', '{"p_chat_id":"0","p_phone":"0"}'],
    (r) => (r.status === 200 ? 'ФУНКЦИЯ ОТКРЫТА ВСЕМ' : [401, 403, 404].includes(r.status) ? null : failed(r))),
  check('Гость не получает список людей', `${DB}/rest/v1/rpc/admin_users`,
    ['-X', 'POST', ...asGuest, '-H', 'content-type: application/json', '-d', '{}'],
    (r) => (r.status === 200 && r.body !== '[]' ? 'СПИСОК ОТКРЫТ ВСЕМ' : [200, 400, 401, 403, 404].includes(r.status) ? null : failed(r))),
])

const icon = { ok: '✓', bad: '✗', closed: '?' }
for (const r of results) console.log(`${icon[r.state]} ${r.name}${r.note ? ` — ${r.note}` : ''}`)
const count = (state) => results.filter((r) => r.state === state).length
console.log(`\nХорошо: ${count('ok')}, проблем: ${count('bad')}, не проверено: ${count('closed')}`)
process.exitCode = count('bad') ? 1 : count('closed') ? 2 : 0
