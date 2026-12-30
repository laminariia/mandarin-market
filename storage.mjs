import { PRODUCTS, STAGES } from './engine.mjs'

const count = n => Number.isSafeInteger(n) && n >= 0
const invalid = () => new DOMException('Сохранение повреждено или имеет неизвестный формат', 'DataError')
const conflict = () => new DOMException('В другой вкладке уже сохранена другая игра', 'ConflictError')

function validGame(game) {
  return game?.version === 1 && count(game.day) && game.day > 0 && count(game.wallet) &&
    count(game.nextId) && game.nextId > 0 && count(game.stage) && game.stage < STAGES.length &&
    Array.isArray(game.shops) && game.shops.length === Math.max(1, game.stage) && !game.shops.includes(undefined) &&
    game.shops.every((shop, index) => {
      const order = shop?.orders?.[0]
      return shop?.id === index && typeof shop.name === 'string' && count(shop.cash) &&
        count(shop.capital) && count(shop.seed) && count(shop.sold) && count(shop.done) && shop.done < STAGES[game.stage].quota &&
        Array.isArray(shop.history) && shop.history.length > 0 && shop.history.at(-1)?.cashAfter === shop.cash &&
        !shop.history.includes(undefined) && shop.history.every(row =>
          row?.shopId === index && count(row.id) && count(row.day) && typeof row.type === 'string' &&
          count(row.amount) && count(row.qty) && count(row.price) && count(row.cashBefore) && count(row.cashAfter) &&
          (row.product === null || (Object.hasOwn(shop.stock ?? {}, row.product) && count(row.stockBefore) && count(row.stockAfter)))) &&
        Array.isArray(shop.orders) && shop.orders.length === 1 && count(order?.id) && count(order.qty) && order.qty > 0 &&
        PRODUCTS.some(p => p.id === order.product && p.stage <= game.stage) &&
        PRODUCTS.every(({ id, min, max }) => {
          const rule = shop.rules?.[id]
          const stats = shop.observations?.[id]
          return count(shop.stock?.[id]) && count(shop.prices?.[id]) && shop.prices[id] >= min && shop.prices[id] <= max &&
            typeof rule?.enabled === 'boolean' && count(rule.threshold) && count(rule.target) && rule.target <= 999 && rule.threshold < rule.target &&
            count(stats?.served) && count(stats.missed)
        })
    })
}

export async function openSave(name = 'mandarin') {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore('save')
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      blocked = true
      reject(new DOMException('Закройте другие вкладки игры', 'InvalidStateError'))
    }
    request.onsuccess = () => blocked ? request.result.close() : resolve(request.result)
  })
  db.onversionchange = () => db.close()

  // undefined — ещё не прочитано, null — повреждено, '' — сохранения нет.
  let revision
  let pending = Promise.resolve()
  let reading = 0
  let closed = false

  function transaction(mode, game) {
    return new Promise((resolve, reject) => {
      const read = mode === 'read'
      const tx = db.transaction('save', read ? 'readonly' : 'readwrite')
      const store = tx.objectStore('save')
      const request = store.openCursor('current')
      let next, result, failure
      tx.onabort = () => reject(failure || tx.error || new DOMException('Запись прервана', 'AbortError'))
      tx.oncomplete = () => {
        revision = next
        if (next === null) reject(invalid())
        else resolve(result)
      }
      request.onsuccess = () => {
        try {
          const cursor = request.result
          const row = cursor?.value
          const broken = cursor && (!row?.revision || typeof row.revision !== 'string' || !validGame(row.game))
          const current = broken ? null : row?.revision ?? ''
          if (read) {
            next = current
            result = row?.game ?? null
            return
          }
          if (mode === 'write' && broken) throw invalid()
          if (current !== revision || (mode === 'recover' && !broken)) throw conflict()
          // Уникальная ревизия отличает восстановленную игру даже от старой первой записи.
          next = crypto.getRandomValues(new Uint32Array(4)).join('-')
          store.put({ revision: next, game }, 'current')
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
    })
  }

  async function submit(mode, game) {
    const read = mode === 'read'
    if (closed || (!read && (reading || revision === undefined || (mode === 'recover') !== (revision === null)))) {
      throw new DOMException('Сначала загрузите игру из открытой базы', 'InvalidStateError')
    }
    if (!read && !validGame(game)) throw invalid()
    const snapshot = read ? null : structuredClone(game)
    if (read) reading++
    const operation = pending.then(() => transaction(mode, snapshot))
    pending = operation.catch(() => {})
    try { return await operation } finally { if (read) reading-- }
  }

  return {
    read: () => submit('read'),
    write: game => submit('write', game),
    recover: game => submit('recover', game),
    close() {
      closed = true
      pending.then(() => db.close())
    },
  }
}
