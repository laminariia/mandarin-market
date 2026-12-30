// В консоли открытой игры: await import('./tests/storage.test.mjs')
import { act, createGame } from '../engine.mjs'

function assert(value, message) {
  if (!value) throw new Error(message)
}

async function rejects(promise, name) {
  try { await promise } catch (error) {
    assert(error.name === name, 'Ожидалось ' + name + ', получено ' + error)
    return
  }
  throw new Error('Ожидался отказ ' + name)
}

async function corrupt(name) {
  await new Promise((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('save', 'readwrite')
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error)
      const store = tx.objectStore('save')
      const row = store.get('current')
      row.onsuccess = () => store.put({ revision: row.result.revision, game: { version: 1, shops: [] } }, 'current')
      db.close()
    }
  })
}

async function smoke() {
  const { openSave } = await import('../storage.mjs')
  const name = 'mandarin-test-' + crypto.randomUUID()
  const handles = []
  async function connect() {
    const save = await openSave(name)
    handles.push(save)
    return save
  }
  try {
    const a = await connect()
    const b = await connect()
    const game = createGame()
    await rejects(a.write(game), 'InvalidStateError')
    await rejects(a.recover(game), 'InvalidStateError')
    assert(await a.read() === null && await b.read() === null, 'Новая база должна быть пустой')
    await a.write(game)
    await rejects(b.write(game), 'ConflictError')
    const copy = await b.read()
    assert(JSON.stringify(copy) === JSON.stringify(game), 'При чтении изменилось состояние')
    const saved = a.write(game)
    act(game, 0, { type: 'simulate', days: 7 })
    await saved
    assert((await b.read()).day === 1, 'Запись должна сохранять состояние на момент вызова')
    const first = a.write(game)
    act(game, 0, { type: 'simulate', days: 30 })
    await Promise.all([first, a.write(game)])
    await rejects(b.write(copy), 'ConflictError')
    const c = await connect()
    assert(JSON.stringify(await c.read()) === JSON.stringify(game), 'После перезапуска потерян последний ход')
    await rejects(c.write({ ...game, shops: [] }), 'DataError')
    const damaged = structuredClone(game)
    damaged.shops[0].history[1] = null
    await rejects(c.write(damaged), 'DataError')
    const race = await Promise.allSettled([a.write(game), c.write(game)])
    assert(race.filter(r => r.status === 'fulfilled').length === 1, 'Обе вкладки записали одну ревизию')
    assert(race.find(r => r.status === 'rejected')?.reason.name === 'ConflictError', 'Не обнаружен конфликт вкладок')
    await corrupt(name)
    await rejects(a.read(), 'DataError')
    await rejects(a.write(game), 'InvalidStateError')
    await rejects(b.read(), 'DataError')
    const recovery = a.recover(game)
    await rejects(a.recover(copy), 'ConflictError')
    await recovery
    await rejects(b.recover(copy), 'ConflictError')
    assert((await b.read()).day === 38, 'Восстановление затёрло исправленную игру')
    await rejects(b.recover(copy), 'InvalidStateError')
    b.close()
    await rejects(b.read(), 'InvalidStateError')
    console.info('IndexedDB · проверены сохранение, две вкладки, конфликт и восстановление')
  } finally {
    for (const handle of handles) handle.close()
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(name)
      request.onsuccess = resolve
      request.onerror = () => reject(request.error)
    })
  }
}

if (globalThis.indexedDB) await smoke()
else if (globalThis.process?.versions.node) {
  const { test } = await import('node:test')
  test.skip('IndexedDB · запустите tests/storage.test.mjs в браузере')
} else throw new Error('Браузер не предоставляет IndexedDB')
