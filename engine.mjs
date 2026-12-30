export const PRODUCTS = [
  { id: 'orange', name: 'Мандарины', cost: 28, price: 48, min: 38, max: 60, stage: 0 },
  { id: 'apple', name: 'Яблоки', cost: 24, price: 39, min: 31, max: 49, stage: 0 },
  { id: 'pear', name: 'Груши', cost: 34, price: 56, min: 45, max: 70, stage: 0 },
  { id: 'grape', name: 'Виноград', cost: 52, price: 82, min: 66, max: 103, stage: 0 },
  { id: 'strawberry', name: 'Клубника', cost: 66, price: 105, min: 84, max: 131, stage: 1 },
  { id: 'watermelon', name: 'Арбузы', cost: 90, price: 145, min: 116, max: 181, stage: 2 },
]

export const STAGES = [
  { name: 'Ларёк', cost: 0, capital: 2500, days: 1, orders: 0, quota: 8, unlock: 'Четыре вида фруктов' },
  { name: 'Магазин', cost: 650, capital: 0, days: 2, orders: 12, quota: 12, unlock: 'Клубника и 12 заказов в день' },
  { name: 'Торговая сеть', cost: 2500, capital: 1400, days: 4, orders: 30, quota: 14, unlock: 'Точка «На рынке», арбузы и 14 заказов на точку' },
  { name: 'Три точки', cost: 3900, capital: 1800, days: 7, orders: 60, quota: 16, unlock: 'Точка «У вокзала» и 16 заказов на точку' },
]

const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]))
const perProduct = value => Object.fromEntries(PRODUCTS.map(p => [p.id, value(p)]))
const ok = message => ({ ok: true, message })
const fail = message => ({ ok: false, message })
const inRange = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max

export function createGame(seed = 42) {
  const game = { version: 1, day: 1, stage: 0, wallet: 0, shops: [], nextId: 1 }
  openShop(game, 'У маяка', STAGES[0].capital, seed)
  return game
}

function openShop(game, name, capital, seed) {
  const shop = {
    id: game.shops.length, name, capital, cash: 0, sold: 0, done: 0, seed: seed >>> 0,
    stock: perProduct(() => 0), prices: perProduct(p => p.price),
    rules: perProduct(p => ({ enabled: p.id !== 'orange', threshold: 3, target: 9 })),
    observations: perProduct(() => ({ served: 0, missed: 0 })), orders: [], history: [],
  }
  game.shops.push(shop)
  record(game, shop, shop.id ? 'transfer' : 'opening', capital,
    shop.id ? 'Перевод из точки «У маяка»' : 'Стартовый капитал')
  for (const [product, qty] of Object.entries({ orange: 8, apple: 6, pear: 5, grape: 4 })) {
    buy(game, shop, product, qty, false, 'Стартовая поставка')
  }
  nextOrder(game, shop, true)
}

// Деньги и товар меняются только здесь, одновременно с записью в журнал.
function record(game, shop, type, delta, reason, product = null, qty = 0, price = 0, auto = false) {
  const cashBefore = shop.cash
  const stockBefore = product ? shop.stock[product] : null
  shop.cash += delta
  if (type === 'buy') shop.stock[product] += qty
  if (type === 'sell') shop.stock[product] -= qty
  shop.history.push({
    id: game.nextId++, day: game.day, shopId: shop.id, type, reason, auto, product, qty, price,
    amount: Math.abs(delta), cashBefore, cashAfter: shop.cash,
    stockBefore, stockAfter: product ? shop.stock[product] : null,
  })
}

function buy(game, shop, product, qty, auto, reason) {
  const { cost, name } = byId[product]
  const total = cost * qty
  if (total > shop.cash) {
    const message = 'Нужно ' + total + ' ₽, в кассе ' + shop.cash + ' ₽. Поставка отменена, деньги не списаны.'
    if (auto) record(game, shop, 'blocked', 0, message, product, qty, cost, true)
    return fail(message)
  }
  record(game, shop, 'buy', -total, reason, product, qty, cost, auto)
  return ok(name + ' · принято ' + qty + ' шт. за ' + total + ' ₽')
}

function restock(game, shop, product) {
  const { enabled, threshold, target } = shop.rules[product]
  const count = shop.stock[product]
  if (enabled && count <= threshold) {
    return buy(game, shop, product, target - count, true, 'Остаток ' + count + ' ≤ ' + threshold + '. Пополнение до ' + target)
  }
}

export function weights(shop) {
  return perProduct(p => {
    const { served, missed } = shop.observations[p.id]
    const adaptation = Math.round(60 * (served - missed) / (10 + served + missed))
    return Math.round((100 + adaptation) * p.price / shop.prices[p.id])
  })
}

function random(shop) {
  shop.seed = (Math.imul(shop.seed, 1664525) + 1013904223) >>> 0
  return shop.seed / 4294967296
}

function nextOrder(game, shop, first = false) {
  let product = 'orange'
  let qty = 2
  if (!first) {
    const unlocked = PRODUCTS.filter(p => p.stage <= game.stage)
    const demand = weights(shop)
    let ticket = random(shop) * unlocked.reduce((sum, p) => sum + demand[p.id], 0)
    product = unlocked.find(p => (ticket -= demand[p.id]) < 0).id
    qty = 1 + Math.floor(random(shop) * 3)
    // При нехватке денег на недостающие штуки покупатель выбирает из наличия.
    if ((qty - shop.stock[product]) * byId[product].cost > shop.cash) {
      const onHand = unlocked.filter(p => shop.stock[p.id] > 0)
      if (onHand.length) {
        product = onHand[Math.floor(random(shop) * onHand.length)].id
        qty = Math.min(qty, shop.stock[product])
      }
    }
  }
  shop.orders[0] = { id: game.nextId++, product, qty }
}

function processOrder(game, shop, sell, auto) {
  const [{ product, qty }] = shop.orders
  const price = shop.prices[product]
  const total = qty * price
  if (sell) {
    record(game, shop, 'sell', total, 'Заказ выполнен', product, qty, price, auto)
    shop.observations[product].served++
    shop.sold++
  } else {
    record(game, shop, 'miss', 0, auto ? 'Недостаточно товара' : 'Покупатель пропущен', product, qty, price, auto)
    shop.observations[product].missed++
  }
  shop.done++
  const supply = restock(game, shop, product)
  nextOrder(game, shop)
  const message = sell ? 'Продажа на ' + total + ' ₽' : 'Покупатель ушёл без покупки'
  return ok(supply ? message + '. Автозаказ. ' + supply.message : message)
}

function finishDay(game) {
  for (const shop of game.shops) {
    while (shop.done < STAGES[game.stage].quota) {
      const [{ product, qty }] = shop.orders
      processOrder(game, shop, shop.stock[product] >= qty, true)
    }
    shop.done = 0
  }
  game.day++
}

export const available = shop => Math.max(0, shop.cash - shop.capital)

export function canExpand(game) {
  const next = STAGES[game.stage + 1]
  if (!next) return fail('Все три точки открыты')
  const [main] = game.shops
  if (game.day < next.days) return fail('Расширение доступно с дня ' + next.days)
  if (main.sold < next.orders) return fail('Осталось продаж в точке «У маяка» — ' + (next.orders - main.sold))
  if (main.cash < next.cost + 120) return fail('Нужно ещё ' + (next.cost + 120 - main.cash) + ' ₽ в точке «У маяка» с учётом резерва 120 ₽')
  return ok('Можно открыть следующий этап')
}

function expand(game) {
  const check = canExpand(game)
  if (!check.ok) return check
  const [main] = game.shops
  const next = STAGES[++game.stage]
  record(game, main, 'expand', -(next.cost - next.capital), next.name + ' · оборудование и ремонт')
  if (next.capital) {
    const name = game.stage === 2 ? 'На рынке' : 'У вокзала'
    record(game, main, 'transfer', -next.capital, 'Перевод в точку «' + name + '»')
    openShop(game, name, next.capital, main.seed + game.stage)
  }
  return ok('Новый этап «' + next.name + '». ' + next.unlock)
}

export function act(game, shopId, action) {
  if (!inRange(shopId, 0, game.shops.length - 1) || !action) return fail('Неизвестная точка или команда')
  const shop = game.shops[shopId]
  const { type, product, qty, price, threshold, target, enabled, amount, orderId, days } = action
  const item = PRODUCTS.find(p => p.id === product && p.stage <= game.stage)
  if (['buy', 'rule', 'price'].includes(type) && !item) return fail('Этот товар недоступен')
  switch (type) {
    case 'buy':
      if (!inRange(qty, 1, 999)) return fail('Укажите от 1 до 999 целых штук')
      return buy(game, shop, product, qty, false, 'Ручная закупка')
    case 'price':
      if (!inRange(price, item.min, item.max)) return fail('Цена должна быть от ' + item.min + ' до ' + item.max + ' ₽')
      shop.prices[product] = price
      return ok(item.name + ' · новая цена ' + price + ' ₽')
    case 'rule': {
      if (typeof enabled !== 'boolean' || !inRange(target, 1, 999) || !inRange(threshold, 0, target - 1)) {
        return fail('Цель должна быть от 1 до 999 шт. Порог должен быть ниже цели и не меньше нуля.')
      }
      const old = shop.rules[product]
      if (enabled === old.enabled && threshold === old.threshold && target === old.target) return ok('Правило не изменилось')
      shop.rules[product] = { enabled, threshold, target }
      const result = restock(game, shop, product)
      return ok(result ? 'Правило сохранено. ' + result.message : enabled ? 'Автозаказ включён' : 'Автозаказ выключен')
    }
    case 'withdraw':
      if (!inRange(amount, 1, available(shop))) return fail('Доступно к выводу ' + available(shop) + ' ₽')
      record(game, shop, 'withdraw', -amount, 'В личный кошелёк')
      game.wallet += amount
      return ok('В кошелёк переведено ' + amount + ' ₽')
    case 'sell':
    case 'skip': {
      const [order] = shop.orders
      if (order.id !== orderId) return fail('Заказ уже обработан или принадлежит другой точке')
      if (type === 'sell' && shop.stock[order.product] < order.qty) return fail('Товара не хватает. Сделайте закупку или пропустите покупателя.')
      const result = processOrder(game, shop, type === 'sell', false)
      if (shop.done === STAGES[game.stage].quota) finishDay(game)
      return result
    }
    case 'simulate':
      if (![1, 7, 30].includes(days)) return fail('Выберите 1, 7 или 30 дней')
      for (let i = 0; i < days; i++) finishDay(game)
      return ok('Завершено дней — ' + days + '. Сегодня день ' + game.day)
    case 'expand':
      return expand(game)
    case 'resetWeights':
      shop.observations = perProduct(() => ({ served: 0, missed: 0 }))
      return ok('Наблюдения сброшены. Цены, текущий заказ и история сохранены.')
    default:
      return fail('Неизвестная команда')
  }
}

export function summary(shop, from = 1, to = Infinity) {
  const s = {
    opening: shop.id === 0 ? shop.capital : 0, closing: 0, sales: 0, missed: 0, purchases: 0, expansion: 0,
    revenue: 0, expenses: 0, profit: 0, transfers: 0, withdrawn: 0, auto: 0, blocked: 0,
  }
  for (const row of shop.history) {
    if (row.day > to) break
    s.closing = row.cashAfter
    if (row.day < from) {
      s.opening = row.cashAfter
      continue
    }
    switch (row.type) {
      case 'sell': s.sales++; s.revenue += row.amount; break
      case 'buy': s.purchases += row.amount; if (row.auto) s.auto++; break
      case 'expand': s.expansion += row.amount; break
      case 'transfer': s.transfers += row.cashAfter > row.cashBefore ? row.amount : -row.amount; break
      case 'withdraw': s.withdrawn += row.amount; break
      case 'miss': s.missed++; break
      case 'blocked': s.blocked++; break
    }
  }
  s.expenses = s.purchases + s.expansion
  s.profit = s.revenue - s.expenses
  return s
}
