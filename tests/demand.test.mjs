import test from 'node:test'
import assert from 'node:assert/strict'
import { act, createGame, weights } from '../engine.mjs'
import { demandRows } from '../demand.mjs'

test('Базовые доли делятся поровну только между открытыми товарами', () => {
  const game = createGame()
  const rows = demandRows(game, 0)
  assert.deepEqual(rows.map(row => row.id), ['orange', 'apple', 'pear', 'grape'])
  for (const row of rows) {
    assert.equal(row.baseShare, 25)
    assert.equal(row.share, 25)
    assert.equal(row.weight, 100)
    assert.equal(row.historyEffect, 0)
    assert.equal(row.priceEffect, 0)
  }
})

test('Влияние цены и истории объясняет вес движка. Сброс сохраняет влияние цены и заказ', () => {
  const game = createGame()
  const [shop] = game.shops
  assert.ok(act(game, 0, { type: 'sell', orderId: shop.orders[0].id }).ok)
  assert.ok(act(game, 0, { type: 'price', product: 'orange', price: 60 }).ok)
  const before = structuredClone(game)
  const [orange] = demandRows(game, 0)
  assert.deepEqual(game, before)
  assert.equal(orange.served, 1)
  assert.ok(orange.historyEffect > 0)
  assert.ok(orange.priceEffect < 0)
  assert.equal(orange.weight, weights(shop).orange)
  assert.equal(orange.weight, 100 + orange.historyEffect + orange.priceEffect)
  assert.ok(orange.share < orange.baseShare)
  assert.ok(act(game, 0, { type: 'resetWeights' }).ok)
  const [reset] = demandRows(game, 0)
  assert.equal(reset.historyEffect, 0)
  assert.equal(reset.priceEffect, -20)
  assert.equal(reset.weight, 80)
  assert.deepEqual(shop.orders, before.shops[0].orders)
})

test('Наблюдения относятся к одной точке, пропуск снижает её долю, сумма долей равна 100%', () => {
  const game = createGame()
  for (let i = 0; i < 2; i++) {
    assert.ok(act(game, 0, { type: 'simulate', days: 7 }).ok)
    assert.ok(act(game, 0, { type: 'expand' }).ok)
  }
  const main = demandRows(game, 0)
  const branch = game.shops[1]
  assert.ok(act(game, 1, { type: 'skip', orderId: branch.orders[0].id }).ok)
  const rows = demandRows(game, 1)
  assert.equal(rows.length, 6)
  assert.equal(rows[0].missed, 1)
  assert.ok(rows[0].share < rows[0].baseShare)
  assert.ok(Math.abs(rows.reduce((sum, row) => sum + row.share, 0) - 100) < 1e-10)
  assert.deepEqual(demandRows(game, 0), main)
})
