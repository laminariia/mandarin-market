import { PRODUCTS, summary } from './engine.mjs'

const types = new Map([
  ['opening', 'Стартовый взнос'], ['buy', 'Закупка'], ['sell', 'Продажа'], ['miss', 'Пропуск'],
  ['blocked', 'Отказ в закупке'], ['expand', 'Расширение'], ['transfer', 'Перевод'], ['withdraw', 'Вывод'],
])
const goods = new Map(PRODUCTS.map(p => [p.id, p.name]))
const normalize = text => text.trim().toLowerCase().replaceAll('ё', 'е')
const expectedCash = t => t.opening + t.revenue - t.purchases - t.expansion + t.transfers - t.withdrawn

export function ledgerPeriod(game, shopId = 0, from = 1, to = game.day) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || from > to || to > game.day) {
    throw new RangeError('Проверьте границы периода')
  }
  const shops = shopId === null ? game.shops : [game.shops[shopId]]
  const totals = { opening: 0, revenue: 0, purchases: 0, expansion: 0, transfers: 0, withdrawn: 0, profit: 0, closing: 0 }
  const issues = []
  const rows = []
  for (const shop of shops) {
    const report = summary(shop, from, to)
    const actual = to === game.day ? shop.cash : report.closing
    if (expectedCash(report) !== report.closing || actual !== report.closing) issues.push(shop.name)
    report.closing = actual
    for (const key of Object.keys(totals)) totals[key] += report[key]
    for (const row of shop.history) if (row.day >= from && row.day <= to) rows.push(row)
  }
  rows.sort((a, b) => b.id - a.id)
  return { totals, expected: expectedCash(totals), issues, rows, shops: game.shops }
}

export function ledgerPage(report, { q = '', type, product, auto, page = 1 } = {}) {
  const needle = normalize(q)
  const matches = report.rows.filter(row => {
    if (type && row.type !== type || product && row.product !== product || auto && row.auto !== (auto === 'yes')) return false
    if (!needle) return true
    const text = [report.shops[row.shopId].name, types.get(row.type), goods.get(row.product),
      row.reason, '№' + row.id, 'день ' + row.day, row.amount].join(' ')
    return normalize(text).includes(needle)
  })
  const size = 15
  const pages = Math.max(1, Math.ceil(matches.length / size))
  page = Math.max(1, Math.min(page, pages))
  return { page, pages, count: matches.length, rows: matches.slice((page - 1) * size, page * size) }
}

const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const format = new Intl.NumberFormat('ru-RU')
const money = n => format.format(n) + ' ₽'
const signed = n => `<span class="money ${n > 0 ? 'gain' : n < 0 ? 'loss' : ''}">${n > 0 ? '+' : ''}${money(n)}</span>`
const facts = pairs => pairs.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')

function balance({ totals: t, expected, issues }, title) {
  return `<h2>${escape(title)}</h2>
    <p class="ledger-check ${issues.length ? 'loss' : 'gain'}" role="status">
      ${issues.length ? 'Расхождение в кассе · ' + escape(issues.join(', ')) : 'Касса сходится'}
      · По расчёту ${money(expected)} · В кассе ${money(t.closing)}
    </p>
    <dl class="ledger-totals">${facts([
      ['На начало', money(t.opening)], ['Выручка', signed(t.revenue)], ['Закупки', signed(-t.purchases || 0)],
      ['Расширение', signed(-t.expansion || 0)], ['Переводы', signed(t.transfers)], ['В кошелёк', signed(-t.withdrawn || 0)],
      ['Результат', signed(t.profit)], ['На конец', money(t.closing)],
    ])}</dl>
    <details class="ledger-help"><summary>Как сверить кассу</summary>
      <p>Результат = выручка − закупки − расходы на расширение. Касса на конец = касса на начало + результат + переводы − вывод в кошелёк.</p>
      <p>Стартовые 2 500 ₽ уже включены в начало первого дня. Из взноса за новую точку часть идёт на оборудование и ремонт, остальное поступает в её кассу. Внутри сети переводы взаимно погашаются.</p>
      <p>Дни включены целиком. За прошлые дни сверяемся с остатком после последней операции, за текущий день — с кассой каждой точки.</p>
    </details>`
}

function entry(row, shop) {
  const product = goods.get(row.product)
  const delta = row.cashAfter - row.cashBefore
  const label = types.get(row.type) ?? 'Операция'
  const badge = row.auto ? '<span class="ledger-badge">Авто</span>' : ''
  return `<tr>
    <td>${row.day}</td>
    <td>${label} ${badge}${product ? `<br><span class="muted">${product} · ${row.qty} шт.</span>` : ''}</td>
    <td class="wide-only">${escape(shop.name)}</td>
    <td>${signed(delta)}</td>
    <td class="wide-only money">${money(row.cashAfter)}</td>
    <td><button type="button" class="secondary ledger-toggle" aria-expanded="false" aria-controls="event-${row.id}" aria-label="Подробности операции №${row.id}">Ещё</button></td>
  </tr>
  <tr hidden class="ledger-detail" id="event-${row.id}"><td colspan="6">
    <dl class="ledger-facts">${facts([
      ['Операция', `№${row.id} · ${label}`], ['День', row.day], ['Точка', escape(shop.name)],
      ['Товар', product ?? '—'], ['Количество', product ? row.qty + ' шт.' : '—'],
      ['Цена за шт.', product ? money(row.price) : '—'], ['Сумма', money(row.amount)],
      ['Остаток', product ? `${row.stockBefore} → ${row.stockAfter} шт.` : '—'],
      ['Касса', `${money(row.cashBefore)} → ${money(row.cashAfter)}`], ['Причина', escape(row.reason ?? '—')],
    ])}</dl>
  </td></tr>`
}

function select(label, field, options, selected = '') {
  return `<label><span>${label}</span><select name="${field}">${Array.from(options, ([value, name]) =>
    `<option value="${value}"${value === selected ? ' selected' : ''}>${escape(name)}</option>`).join('')}</select></label>`
}

export function mountLedger(root, game, initialShopId = 0, onShopChange) {
  const locations = [['', 'Все точки'], ...game.shops.map(s => [s.id, s.name])]
  root.innerHTML = `<form class="ledger-period">
    ${select('Точка', 'shop', locations, initialShopId)}
    <label><span>С дня</span><input name="from" type="number" min="1" max="${game.day}" value="1" required></label>
    <label><span>По день</span><input name="to" type="number" min="1" max="${game.day}" value="${game.day}" required></label>
    <button class="primary" type="submit">Показать</button>
  </form>
  <section class="ledger-balance"></section>
  <section class="ledger-history">
    <h2>Операции</h2>
    <form class="ledger-filters">
      <label><span>Поиск</span><input type="search" name="q" placeholder="Товар, точка или причина"></label>
      ${select('Тип', 'type', [['', 'Все типы'], ...types])}
      ${select('Товар', 'product', [['', 'Все товары'], ...goods])}
      ${select('Режим', 'auto', [['', 'Все'], ['yes', 'Только авто'], ['no', 'Без авто']])}
    </form>
    <p class="ledger-count muted" role="status"></p>
    <table class="ledger-table" aria-label="Операции за период">
      <thead><tr><th scope="col">День</th><th scope="col">Операция</th><th scope="col" class="wide-only">Точка</th>
      <th scope="col">Сумма</th><th scope="col" class="wide-only">Касса после</th><th scope="col" aria-label="Детали"></th></tr></thead>
      <tbody></tbody>
    </table>
    <nav class="ledger-pages" aria-label="Страницы журнала">
      <button class="secondary" type="button" data-step="-1">Назад</button>
      <span></span><button class="secondary" type="button" data-step="1">Далее</button>
    </nav>
  </section>`

  const period = root.querySelector('.ledger-period')
  const filters = root.querySelector('.ledger-filters')
  const pages = root.querySelector('.ledger-pages')
  const body = root.querySelector('tbody')
  const controller = new AbortController()
  const { signal } = controller
  let report, page

  function showRows(number = 1) {
    const result = ledgerPage(report, { ...Object.fromEntries(new FormData(filters)), page: number })
    page = result.page
    root.querySelector('.ledger-count').textContent =
      `Найдено ${result.count} из ${report.rows.length}. Фильтры меняют только список операций.`
    body.innerHTML = result.rows.map(row => entry(row, game.shops[row.shopId])).join('') ||
      '<tr><td class="muted" colspan="6">Нет операций по заданным условиям</td></tr>'
    pages.hidden = result.pages <= 1
    pages.firstElementChild.disabled = page === 1
    pages.lastElementChild.disabled = page === result.pages
    pages.querySelector('span').textContent = `${page} из ${result.pages}`
  }

  function showPeriod() {
    const { shop, from, to } = period.elements
    if (from.valueAsNumber > to.valueAsNumber) {
      to.setCustomValidity('Конец периода раньше начала')
      to.reportValidity()
      return
    }
    const id = shop.value === '' ? null : Number(shop.value)
    report = ledgerPeriod(game, id, from.valueAsNumber, to.valueAsNumber)
    onShopChange?.(id)
    const days = from.value === to.value ? 'день ' + from.value : 'дни ' + from.value + '–' + to.value
    const title = (id === null ? 'Все точки' : game.shops[id].name) + ' · ' + days
    root.querySelector('.ledger-balance').innerHTML = balance(report, title)
    showRows()
  }

  period.addEventListener('input', () => period.elements.to.setCustomValidity(''), { signal })
  period.addEventListener('submit', event => { event.preventDefault(); showPeriod() }, { signal })
  filters.addEventListener('submit', event => event.preventDefault(), { signal })
  filters.addEventListener('input', () => showRows(), { signal })
  pages.addEventListener('click', event => {
    if (event.target.dataset.step) showRows(page + Number(event.target.dataset.step))
  }, { signal })
  body.addEventListener('click', event => {
    const button = event.target.closest('.ledger-toggle')
    if (!button) return
    const detail = button.closest('tr').nextElementSibling
    detail.hidden = !detail.hidden
    button.setAttribute('aria-expanded', String(!detail.hidden))
    button.textContent = detail.hidden ? 'Ещё' : 'Скрыть'
  }, { signal })
  showPeriod()
  return () => controller.abort()
}
