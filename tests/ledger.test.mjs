import test from 'node:test'
import assert from 'node:assert/strict'
import { act, createGame } from '../engine.mjs'
import { ledgerPeriod, ledgerPage } from '../ledger.mjs'

function network() {
  const game = createGame()
  for (let i = 0; i < 3; i++) {
    assert.ok(act(game, 0, { type: 'simulate', days: 7 }).ok)
    assert.ok(act(game, 0, { type: 'expand' }).ok)
  }
  assert.ok(act(game, 0, { type: 'withdraw', amount: 100 }).ok)
  return game
}

test('Начальный взнос включён в открытие один раз, период без операций сохраняет кассу', () => {
  const game = createGame()
  const { totals, expected, issues } = ledgerPeriod(game)
  assert.equal(totals.opening, 2500)
  assert.equal(totals.revenue, 0)
  assert.equal(totals.purchases, 746)
  assert.equal(totals.profit, -746)
  assert.equal(totals.closing, 1754)
  assert.equal(expected, 1754)
  assert.deepEqual(issues, [])
  act(game, 0, { type: 'simulate', days: 1 })
  const empty = ledgerPeriod(game, 0, 2, 2)
  assert.equal(empty.rows.length, 0)
  assert.equal(empty.totals.opening, game.shops[0].cash)
  assert.equal(empty.totals.closing, empty.totals.opening)
})

test('Период включает обе границы. Внутренние переводы сети взаимно погашаются', () => {
  const game = network()
  const main = ledgerPeriod(game, 0, 15, 22)
  const branch = ledgerPeriod(game, 1, 15, 22)
  const all = ledgerPeriod(game, null, 15, 22)
  assert.equal(main.totals.transfers, -3200)
  assert.equal(branch.totals.transfers, 1400)
  assert.equal(all.totals.transfers, 0)
  assert.equal(all.totals.withdrawn, 100)
  assert.equal(all.totals.expansion, 3200)
  assert.equal(all.totals.profit, all.totals.revenue - all.totals.purchases - all.totals.expansion)
  assert.equal(all.expected, game.shops.reduce((sum, shop) => sum + shop.cash, 0))
  assert.equal(all.rows[0].day, 22)
  assert.equal(all.rows.at(-1).day, 15)
  assert.deepEqual(all.issues, [])
  assert.throws(() => ledgerPeriod(game, 0, 4, 2), RangeError)
  assert.throws(() => ledgerPeriod(game, 0, 0, 1), RangeError)
  assert.throws(() => ledgerPeriod(game, 0, 1, game.day + 1), RangeError)
})

test('Равные встречные ошибки не скрывают расхождения касс двух точек', () => {
  const game = network()
  game.shops[0].cash++
  game.shops[1].cash--
  const report = ledgerPeriod(game, null)
  assert.equal(report.expected, report.totals.closing)
  assert.deepEqual(report.issues, ['У маяка', 'На рынке'])
})

test('Фильтры и поиск с независимой пагинацией не меняют сводку и порядок журнала', () => {
  const game = network()
  const report = ledgerPeriod(game, null)
  const original = structuredClone(report.totals)
  const first = ledgerPage(report)
  const second = ledgerPage(report, { page: 2 })
  assert.ok(first.pages > 2)
  assert.ok(first.rows.at(-1).id > second.rows[0].id)
  assert.equal(first.count, report.rows.length)
  const filters = { q: '  НА РЫНКЕ ', type: 'buy', product: 'apple', auto: 'yes' }
  const found = ledgerPage(report, filters)
  assert.ok(found.rows.length > 0)
  assert.ok(found.rows.every(r => r.shopId === 1 && r.type === 'buy' && r.product === 'apple' && r.auto))
  assert.equal(ledgerPage(report, { q: 'выМЫшленный', page: 100 }).count, 0)
  assert.equal(ledgerPage(report, { q: 'выМЫшленный', page: 100 }).page, 1)
  assert.equal(ledgerPage(report, { q: 'кошелек' }).count, 1)
  assert.ok(ledgerPage(report, { q: 'груши', auto: 'no' }).rows.every(r => r.product === 'pear' && !r.auto))
  assert.deepEqual(report.totals, original)
  assert.ok(game.shops[0].history[0].id < game.shops[0].history[1].id)
})
