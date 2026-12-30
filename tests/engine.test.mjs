import test from 'node:test'
import assert from 'node:assert/strict'
import { PRODUCTS, STAGES, createGame, act, weights, available, canExpand, summary } from '../engine.mjs'

function run(game, action, shopId = 0) {
  const result = act(game, shopId, action)
  assert.ok(result.ok, result.message)
}

function reject(game, action, shopId = 0) {
  const before = structuredClone(game)
  const result = act(game, shopId, action)
  assert.equal(result.ok, false)
  assert.ok(result.message)
  assert.deepEqual(game, before)
}

const stockRule = (product, enabled = true, threshold = 3, target = 9) =>
  ({ type: 'rule', product, enabled, threshold, target })

function serve(game, shopId = 0) {
  const shop = game.shops[shopId]
  const [{ id, product, qty }] = shop.orders
  if (qty > shop.stock[product]) {
    run(game, { type: 'buy', product, qty: qty - shop.stock[product] }, shopId)
  }
  run(game, { type: 'sell', orderId: id }, shopId)
}

test('Начальный капитал оплачивает реальные поставки. Заказ можно провести один раз', () => {
  const game = createGame()
  const [shop] = game.shops
  assert.equal(shop.name, 'У маяка')
  assert.equal(shop.cash, 1754)
  assert.equal(summary(shop).purchases, 746)
  assert.equal(summary(shop).opening, 2500)
  assert.equal(available(shop), 0)
  reject(game, { type: 'withdraw', amount: 1 })
  const [order] = shop.orders
  assert.equal(order.product, 'orange')
  assert.ok(order.qty <= shop.stock.orange)
  run(game, { type: 'buy', product: 'orange', qty: 5 })
  assert.equal(shop.cash, 1754 - 5 * 28)
  assert.equal(shop.stock.orange, 13)
  run(game, { type: 'sell', orderId: order.id })
  assert.equal(shop.cash, 1754 - 5 * 28 + order.qty * 48)
  assert.equal(shop.stock.orange, 13 - order.qty)
  assert.equal(shop.done, 1)
  assert.equal(shop.sold, 1)
  assert.equal(shop.orders.length, 1)
  assert.notEqual(shop.orders[0].id, order.id)
  reject(game, { type: 'sell', orderId: order.id })
  reject(game, { type: 'skip', orderId: order.id })
})

test('Некорректные команды, чужой магазин и недоступные товары не меняют игру', () => {
  const game = createGame()
  for (const product of ['nope', '__proto__', 'watermelon', 'strawberry']) {
    reject(game, { type: 'buy', product, qty: 1 })
    reject(game, stockRule(product))
  }
  for (const qty of [NaN, Infinity, -2, 0, '5', 1.5, 999, 1000]) {
    reject(game, { type: 'buy', product: 'grape', qty })
  }
  for (const price of [0, 500, NaN, 48.5, '48']) reject(game, { type: 'price', product: 'orange', price })
  reject(game, stockRule('orange', true, 10, 10))
  reject(game, stockRule('orange', true, -1, 10))
  reject(game, stockRule('orange', true, 1, 1000))
  reject(game, stockRule('orange', 'false'))
  reject(game, { type: 'sell' })
  reject(game, { type: 'simulate', days: 0 })
  reject(game, { type: 'simulate', days: 2 })
  reject(game, { type: 'simulate', days: 30 }, 99)
  reject(game, { type: 'expand' })
  reject(game, {})
  reject(game, null)
})

test('Цена и результаты обслуживания меняют вес. Сброс сохраняет заказ, цены и журнал', () => {
  const game = createGame()
  const [shop] = game.shops
  assert.equal(weights(shop).orange, 100)
  const { max } = PRODUCTS[0]
  run(game, { type: 'price', product: 'orange', price: max })
  const baseline = weights(shop).orange
  assert.ok(baseline < 100)
  serve(game)
  assert.ok(weights(shop).orange > baseline)
  assert.equal(summary(shop).revenue, shop.history.at(-1).qty * max)
  const [{ id, product }] = shop.orders
  const before = weights(shop)[product]
  run(game, { type: 'skip', orderId: id })
  assert.equal(shop.observations[product].missed, 1)
  assert.ok(weights(shop)[product] < before)
  const { history, orders, prices, cash } = structuredClone(shop)
  run(game, { type: 'resetWeights' })
  assert.deepEqual(shop.history, history)
  assert.deepEqual(shop.orders, orders)
  assert.deepEqual(shop.prices, prices)
  assert.equal(shop.cash, cash)
  assert.equal(weights(shop).orange, baseline)
  for (const entry of Object.values(shop.observations)) assert.deepEqual(entry, { served: 0, missed: 0 })
})

test('Правило учитывает равенство порогу. Если денег мало, списаний нет, повторное сохранение безопасно', () => {
  const game = createGame()
  const [shop] = game.shops
  run(game, stockRule('orange', true, 8, 11))
  const buy = shop.history.at(-1)
  assert.equal(buy.type, 'buy')
  assert.equal(buy.auto, true)
  assert.equal(buy.stockBefore, 8)
  assert.equal(buy.stockAfter, 11)
  assert.equal(buy.cashBefore - buy.cashAfter, 3 * 28)
  const before = shop.cash
  run(game, stockRule('orange', true, 11, 999))
  assert.equal(shop.history.at(-1).type, 'blocked')
  assert.ok(shop.history.at(-1).reason.includes('₽'))
  assert.equal(shop.cash, before)
  assert.equal(shop.stock.orange, 11)
  assert.equal(summary(shop).blocked, 1)
  assert.equal(summary(shop).auto, 1)
  run(game, stockRule('orange', true, 11, 999))
  assert.equal(summary(shop).blocked, 1)
})

test('Продавать отсутствующий товар нельзя. Пропущенный клиент уходит без изменения кассы', () => {
  const game = createGame()
  const [shop] = game.shops
  for (const { id } of PRODUCTS.slice(0, 4)) run(game, stockRule(id, false))
  for (let i = 0; i < 30; i++) {
    const [{ id, product, qty }] = shop.orders
    if (qty <= shop.stock[product]) {
      serve(game)
      continue
    }
    reject(game, { type: 'sell', orderId: id })
    const before = shop.cash
    run(game, { type: 'skip', orderId: id })
    assert.equal(shop.cash, before)
    assert.equal(shop.history.at(-1).type, 'miss')
    assert.equal(shop.history.at(-1).amount, 0)
    return
  }
  assert.fail('Очередь не показала дефицит')
})

test('Почти пустая касса не блокирует игру. В очереди можно продать оставшийся товар', () => {
  const game = createGame()
  const [shop] = game.shops
  for (const { id } of PRODUCTS.slice(0, 4)) run(game, stockRule(id, false))
  run(game, { type: 'simulate', days: 30 })
  assert.ok(Object.values(shop.stock).every(count => !count))
  run(game, { type: 'buy', product: 'apple', qty: Math.floor(shop.cash / 24) })
  const before = shop.cash
  assert.ok(before < 24)
  reject(game, { type: 'buy', product: 'pear', qty: 1 })
  for (let i = 0; i < 10; i++) {
    run(game, { type: 'skip', orderId: shop.orders[0].id })
    assert.equal(shop.orders[0].product, 'apple')
  }
  serve(game)
  assert.ok(shop.cash > before)
})

test('Ручные продажи продвигают день и позволяют открыть магазин и сеть', () => {
  const game = createGame()
  const [main] = game.shops
  for (let i = 0; i < 8; i++) serve(game)
  assert.equal(game.day, 2)
  assert.equal(main.done, 0)
  assert.equal(canExpand(game).ok, false)
  for (let i = 0; i < 4; i++) serve(game)
  assert.equal(canExpand(game).ok, true)
  run(game, { type: 'expand' })
  assert.equal(game.stage, 1)
  assert.equal(main.done, 4)
  run(game, { type: 'buy', product: 'strawberry', qty: 2 })
  for (let i = 0; i < 80 && !canExpand(game).ok; i++) serve(game)
  run(game, { type: 'expand' })
  assert.equal(game.stage, 2)
  assert.equal(game.shops[1].name, 'На рынке')
  run(game, { type: 'buy', product: 'watermelon', qty: 1 }, 1)
  const day = game.day
  const remaining = STAGES[game.stage].quota - main.done
  const prior = summary(main)
  for (let i = 0; i < STAGES[game.stage].quota; i++) serve(game, 1)
  assert.equal(game.day, day + 1)
  const after = summary(main)
  assert.equal(after.sales + after.missed - prior.sales - prior.missed, remaining)
  assert.equal(main.done, 0)
  assert.equal(game.shops[1].done, 0)
})

function network() {
  const game = createGame()
  run(game, stockRule('orange'))
  for (let stage = 1; stage <= 3; stage++) {
    run(game, { type: 'simulate', days: 7 })
    const cash = game.shops[0].cash
    run(game, { type: 'expand' })
    assert.equal(game.stage, stage)
    assert.equal(game.shops[0].cash, cash - STAGES[stage].cost)
  }
  assert.equal(game.shops[2].name, 'У вокзала')
  reject(game, { type: 'expand' })
  return game
}

test('Сериализация и 30 дней потока дают те же операции, что и 30 отдельных дней', () => {
  const game = network()
  serve(game, 1)
  const saved = JSON.parse(JSON.stringify(game))
  const sold = game.shops[1].sold
  const lost = summary(game.shops[1]).missed
  run(game, { type: 'simulate', days: 30 }, 2)
  for (let i = 0; i < 30; i++) run(saved, { type: 'simulate', days: 1 })
  assert.deepEqual(game, saved)
  const report = summary(game.shops[1])
  assert.equal(report.sales + report.missed - sold - lost, 30 * STAGES[3].quota - 1)
})

test('Спрос меняет будущую очередь при том же источнике случайных чисел', () => {
  const game = createGame()
  run(game, { type: 'simulate', days: 7 })
  const reset = structuredClone(game)
  run(reset, { type: 'resetWeights' })
  const first = game.shops[0].history.length
  for (const state of [game, reset]) run(state, { type: 'simulate', days: 7 })
  const queue = state => state.shops[0].history.slice(first)
    .filter(row => row.type === 'sell' || row.type === 'miss').map(row => row.product)
  assert.notDeepEqual(queue(game), queue(reset))
  assert.deepEqual(game.shops[0].history.slice(0, first), reset.shops[0].history.slice(0, first))
})

test('Сверка выявляет расхождение суммы строки и реального движения кассы', () => {
  const game = createGame()
  serve(game)
  const [shop] = game.shops
  shop.history.at(-1).amount++
  const s = summary(shop)
  assert.equal(s.closing, shop.cash)
  assert.notEqual(s.opening + s.profit, s.closing)
})

test('Независимые кассы, цены и правила. Вывод ограничен заработанными деньгами', () => {
  const game = network()
  const [, shop] = game.shops
  const main = structuredClone(game.shops[0])
  run(game, { type: 'price', product: 'orange', price: PRODUCTS[0].min }, 1)
  run(game, stockRule('orange', false), 1)
  run(game, { type: 'resetWeights' }, 1)
  const earned = available(shop)
  assert.ok(earned > 0)
  for (const amount of [0, -1, NaN, earned + 1, 2.5]) reject(game, { type: 'withdraw', amount }, 1)
  run(game, { type: 'withdraw', amount: earned }, 1)
  assert.equal(shop.cash, shop.capital)
  assert.equal(available(shop), 0)
  assert.equal(game.wallet, earned)
  assert.equal(summary(shop).withdrawn, earned)
  assert.deepEqual(game.shops[0], main)
})

test('Все строки, день, диапазон и весь срок сходятся по кассе, запасам, переводам и кошельку', () => {
  const game = network()
  run(game, { type: 'withdraw', amount: 100 })
  for (let i = 0; i < 4; i++) run(game, { type: 'simulate', days: 30 })
  const ids = new Set()
  let transfers = 0, withdrawn = 0
  for (const shop of game.shops) {
    let cash = 0
    const stock = Object.fromEntries(PRODUCTS.map(({ id }) => [id, 0]))
    for (const row of shop.history) {
      assert.equal(ids.has(row.id), false)
      ids.add(row.id)
      assert.equal(row.shopId, shop.id)
      assert.equal(row.cashBefore, cash)
      assert.ok(Number.isSafeInteger(row.cashAfter) && row.cashAfter >= 0)
      const direction = { opening: 1, sell: 1, buy: -1, withdraw: -1, expand: -1, miss: 0, blocked: 0,
        transfer: shop.id === 0 ? -1 : 1 }[row.type]
      assert.equal(row.cashAfter, cash + row.amount * direction)
      cash = row.cashAfter
      if (row.product) {
        assert.equal(row.stockBefore, stock[row.product])
        if (row.type === 'buy' || row.type === 'sell') {
          stock[row.product] += row.type === 'buy' ? row.qty : -row.qty
          assert.equal(row.amount, row.qty * row.price)
        }
        assert.equal(row.stockAfter, stock[row.product])
        assert.ok(row.stockAfter >= 0)
      }
    }
    assert.equal(cash, shop.cash)
    assert.deepEqual(stock, shop.stock)
    for (const [from, to] of [[1, 1], [1, 10], [10, 20], [20, 20], [20, 90], [1, game.day], [game.day, game.day + 1]]) {
      const s = summary(shop, from, to)
      assert.equal(s.expenses, s.purchases + s.expansion)
      assert.equal(s.profit, s.revenue - s.expenses)
      assert.equal(s.closing, s.opening + s.profit - s.withdrawn + s.transfers)
      assert.equal(s.closing, shop.history.findLast(row => row.day <= to)?.cashAfter ?? 0)
    }
    transfers += summary(shop).transfers
    withdrawn += summary(shop).withdrawn
  }
  assert.ok(ids.size > 6000)
  assert.equal(transfers, 0)
  assert.equal(withdrawn, game.wallet)
  const fresh = createGame()
  assert.equal(fresh.day, 1)
  assert.equal(fresh.wallet, 0)
  assert.equal(fresh.shops.length, 1)
  assert.equal(fresh.shops[0].history.length, 5)
})
