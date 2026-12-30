import { PRODUCTS, weights } from './engine.mjs'

const basePrices = Object.fromEntries(PRODUCTS.map(p => [p.id, p.price]))
const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

export function demandRows(game, shopId) {
  const shop = game.shops[shopId]
  const available = PRODUCTS.filter(p => p.stage <= game.stage)
  const current = weights(shop)
  const atBasePrice = weights({ ...shop, prices: basePrices })
  const total = available.reduce((sum, p) => sum + current[p.id], 0)
  return available.map(({ id, name, price }) => ({
    id, name, basePrice: price, price: shop.prices[id],
    served: shop.observations[id].served, missed: shop.observations[id].missed,
    baseShare: 100 / available.length, share: 100 * current[id] / total,
    weight: current[id], historyEffect: atBasePrice[id] - 100, priceEffect: current[id] - atBasePrice[id],
  }))
}

function effect(value) {
  const tone = value > 0 ? 'gain' : value < 0 ? 'loss' : 'muted'
  return `<span class="${tone}">${value > 0 ? '+' : ''}${value}</span>`
}

function bar(kind, label, name, share) {
  const text = percent.format(share) + ' %'
  return `<div class="demand-${kind}">
    <span>${label}</span>
    <meter min="0" max="100" value="${share}" aria-label="${name} · ${label}" aria-valuetext="${text}">${text}</meter>
    <strong>${text}</strong>
  </div>`
}

function row(item) {
  return `<article class="demand-row">
    <div class="demand-fruit">
      <h3>${item.name}</h3>
      <span class="muted">Покупок ${Number(item.served)} · Пропусков ${Number(item.missed)}</span>
    </div>
    <div class="demand-bars">
      ${bar('base', 'База', item.name, item.baseShare)}
      ${bar('now', 'Сейчас', item.name, item.share)}
    </div>
    <div class="demand-factors">
      <strong>Вес ${item.weight}</strong> · ${Number(item.price)} ₽ за шт.${item.price === item.basePrice ? '' : ` при базе ${item.basePrice} ₽`}
      <br>История ${effect(item.historyEffect)} · Цена ${effect(item.priceEffect)}
    </div>
  </article>`
}

export function mountDemand(root, game, shopId, requestReset) {
  const shop = game.shops[shopId]
  const items = demandRows(game, shopId)
  const [order] = shop.orders
  const current = items.find(item => item.id === order.product)
  root.innerHTML = `<section class="demand">
    <div class="demand-head">
      <h2></h2>
      <button class="secondary" type="button">Сбросить наблюдения</button>
    </div>
    <p class="demand-note">Текущий заказ · ${current.name}, ${Number(order.qty)} шт. Цена продажи меняется сразу. Новые доли действуют со следующего заказа.</p>
    <div class="demand-list">${items.map(row).join('')}</div>
    <details class="demand-help">
      <summary>Как меняется спрос</summary>
      <p>На старте у каждого доступного товара вес 100. Продажа повышает вес, пропуск снижает. Один заказ даёт одно наблюдение независимо от числа штук.</p>
      <p>Поправка за историю = 60 × (покупки − пропуски) / (10 + покупки + пропуски). Она ограничена ±60. Затем вес умножается на базовую цену и делится на текущую. Оба результата округляются до целого.</p>
      <p>Доля равна весу товара, делённому на сумму весов. Если кассе не хватает денег на недостающий товар, покупатель выбирает из наличия. Поэтому фактические продажи могут отличаться от прогноза.</p>
      <p>Сброс очищает наблюдения только в этой точке. Цены, журнал и текущий заказ сохраняются.</p>
    </details>
  </section>`
  root.querySelector('h2').textContent = 'Доли спроса · ' + shop.name
  const button = root.querySelector('button')
  const reset = () => requestReset()
  button.addEventListener('click', reset)
  return () => button.removeEventListener('click', reset)
}
