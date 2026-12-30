import { PRODUCTS, STAGES, act, canExpand, available, createGame, summary } from './engine.mjs'
import { openSave } from './storage.mjs'
import { mountScene } from './art/scene.mjs'
import { drawFruit } from './art/fruit.mjs'
import { mountLedger } from './ledger.mjs'
import { mountDemand } from './demand.mjs'

const $ = selector => document.querySelector(selector)
const num = new Intl.NumberFormat('ru-RU')
const cash = n => num.format(n) + '\u00a0₽'
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`
const fruit = id => `<canvas width="28" height="28" data-fruit="${id}" aria-hidden="true"></canvas>`
const modal = $('#modal')
const form = $('#action-form')
const other = $('#other')
const toast = $('#feedback')
const scene = mountScene($('#scene'))
const names = { stock: 'Склад', ledger: 'Журнал', demand: 'Спрос' }
const shop = () => game.shops[point]
const stage = () => STAGES[game.stage]
const assortment = () => PRODUCTS.filter(p => p.stage <= game.stage)
const product = id => PRODUCTS.find(p => p.id === id)
const buttons = (title, disabled = false) => `<button type="submit" class="primary" ${disabled ? 'disabled' : ''}>${title}</button>`
const link = (op, title, mode = 'text') => `<button type="button" class="${mode}" data-op="${op}">${title}</button>`
const cancel = link('close', 'Отмена', 'secondary')
const pairs = rows => `<dl class="pairs">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
const field = (name, title, min, max, value) => `<label><span>${title}</span><input name="${name}" type="number" min="${min}" max="${max}" value="${value}" inputmode="numeric" required></label>`
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

let game, save, busy = false, conflict = false, view = 'counter', point = 0
let cleanup, onSubmit, toastTimer
let query = '', filter = ''

function paintFruit(root) {
  root.querySelectorAll('canvas[data-fruit]').forEach(canvas =>
    drawFruit(canvas.getContext('2d'), canvas.dataset.fruit, 0, 0, canvas.width))
}

function notify(text) {
  clearTimeout(toastTimer)
  toast.textContent = text
  toast.hidden = false
  toastTimer = setTimeout(() => { toast.hidden = true }, 4300)
}

function renderOrder() {
  const s = shop()
  const [o] = s.orders
  const p = product(o.product)
  const price = s.prices[p.id]
  const qty = s.stock[p.id]
  const need = o.qty - qty
  const canBuy = need * p.cost <= s.cash
  $('#order').innerHTML = `
    <div class="order-head"><h2>Заказ покупателя</h2><span>${s.done + 1} из ${stage().quota}</span></div>
    <div class="ticks" aria-hidden="true">${Array.from({ length: stage().quota }, (_, i) =>
      `<i class="${i === s.done ? 'current' : i < s.done ? 'done' : ''}"></i>`).join('')}</div>
    <div class="requested">
      ${fruit(p.id)}
      <div><h3>${p.name}</h3><span>${o.qty} шт. × ${cash(price)}</span></div>
    </div>
    <div class="receipt">
      <div><span>В наличии</span><strong>${qty} шт.</strong></div>
      <div><span>Сумма заказа</span><strong>${cash(o.qty * price)}</strong></div>
    </div>
    ${need > 0 ? `<p class="notice">Не хватает ${need} шт. ${canBuy ? 'Закупка обойдётся в ' + cash(need * p.cost) + '.' : 'В кассе мало денег. Пропустите заказ.'}</p>` : ''}
    <div class="order-actions">
      ${need > 0 ?
        `<button class="primary" data-op="buy" data-product="${p.id}" data-qty="${need}" ${canBuy ? '' : 'disabled'}>Докупить ${need} шт.</button>` :
        `<button class="primary" data-op="sell" data-order="${o.id}">Продать за ${cash(o.qty * price)} ${icon('go')}</button>`}
      <button class="text" data-op="skip" data-order="${o.id}">Пропустить</button>
    </div>`
  const list = assortment()
  $('#strip').innerHTML = `<div class="section-head"><h2>На прилавке</h2>
      <button class="text" data-view="stock">Управлять складом ${icon('go')}</button></div>
    <div class="fruit-row">${list.map(item => `<button data-op="buy" data-product="${item.id}"
      aria-label="Закупить. ${item.name}, в наличии ${s.stock[item.id]} шт.">
      ${fruit(item.id)}<span>${item.name}<strong class="${s.stock[item.id] ? '' : 'loss'}">${s.stock[item.id]} шт.</strong></span></button>`).join('')}</div>`
  const next = STAGES[game.stage + 1]
  const main = game.shops[0]
  const ok = canExpand(game).ok
  $('#growth').innerHTML = `
    <button class="growth" data-op="expand" aria-label="Развитие">
      <span class="section-head"><strong>Развитие</strong>${icon('go')}</span>
      <span class="goal">${next ? `${stage().name} ${icon('go')} ${next.name}` : 'Все три точки открыты'}</span>
      ${next ? `<progress value="${Math.min(main.sold, next.orders)}" max="${next.orders}" aria-label="Продажи основной точки"></progress>
        <span class="fine">${ok ? 'Можно расширяться!' : `${main.sold} из ${next.orders} продаж · ${cash(next.cost)}`}</span>` :
        `<span class="fine">Продаж по сети · ${num.format(game.shops.reduce((n, it) => n + it.sold, 0))}</span>`}
    </button>`
  paintFruit($('#counter'))
}

function stockTable() {
  const s = shop()
  const found = assortment().filter(p => p.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!filter || (filter === 'low' ? s.stock[p.id] <= s.rules[p.id].threshold :
      s.rules[p.id].enabled === (filter === 'on'))))
  const tbody = $('#stock-table tbody')
  tbody.innerHTML = found.map(p => {
    const rule = s.rules[p.id]
    const amount = s.stock[p.id]
    return `<tr data-product="${p.id}">
      <th scope="row">${fruit(p.id)}<span>${p.name}</span></th>
      <td data-label="Остаток" class="${amount === 0 ? 'loss' : ''}">${amount} шт.</td>
      <td data-label="Закупка">${cash(p.cost)}</td>
      <td data-label="Цена"><button class="text" data-op="price" aria-label="Цена продажи. ${p.name}, ${cash(s.prices[p.id])}">${cash(s.prices[p.id])} ${icon('edit')}</button></td>
      <td data-label="Автозаказ"><button class="text rule" data-op="rule" aria-label="Автозаказ. ${p.name}">${icon('auto')} ${rule.enabled ? `≤ ${rule.threshold} до ${rule.target}` : 'Выключен'}</button></td>
      <td><button class="secondary" data-op="buy">Купить</button></td>
    </tr>`
  }).join('') || '<tr><td class="empty" colspan="6">Нет совпадений. Измените запрос или фильтр.</td></tr>'
  paintFruit(tbody)
}

function renderStock() {
  other.innerHTML = `
    <div class="stock-filters">
      <label><span>Поиск товара</span><input type="search" id="stock-search" placeholder="Например, груши"></label>
      <label><span>Показать</span><select id="stock-filter"><option value="">Все товары</option><option value="low">Остаток на пороге или ниже</option><option value="on">С автозаказом</option><option value="off">Без автозаказа</option></select></label>
    </div>
    <table id="stock-table" aria-label="Товары">
      <thead><tr>${['Товар', 'Остаток', 'Закупка', 'Цена продажи', 'Автозаказ', 'Поставка'].map(title => `<th scope="col">${title}</th>`).join('')}</tr></thead>
      <tbody></tbody>
    </table>
    <p class="hint">Нажмите на цену или правило в строке товара, чтобы изменить их. Автозаказ сразу пополняет запас до цели, если достигнут порог и в кассе хватает денег.</p>`
  $('#stock-search').value = query
  $('#stock-filter').value = filter
  $('#stock-search').oninput = e => { query = e.target.value; stockTable() }
  $('#stock-filter').onchange = e => { filter = e.target.value; stockTable() }
  stockTable()
}

function render(action = '') {
  cleanup?.()
  cleanup = null
  const s = shop()
  const today = summary(s, game.day)
  const booth = view === 'counter'
  const network = game.shops.length > 1
  const progress = stage()
  const select = $('#shop-select')
  select.hidden = !network || view === 'ledger'
  select.replaceChildren(...game.shops.map(sh => new Option(sh.name, sh.id, false, sh.id === point)))
  $('#counter').hidden = !booth
  other.hidden = booth
  other.replaceChildren()
  $('#page-title').textContent = booth ? (network ? 'Торговая сеть' : progress.name + ' «' + s.name + '»') : names[view]
  $('#day').textContent = 'День ' + game.day
  $('#wallet').textContent = cash(game.wallet)
  $('#cash').textContent = cash(s.cash)
  $('#revenue').textContent = cash(today.revenue)
  $('#expenses').textContent = cash(today.expenses)
  if (booth) $('.world').append($('#till'))
  else other.before($('#till'))
  $('#till').hidden = !booth && view !== 'stock'
  document.querySelectorAll('.tabs button').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  })
  if (booth) {
    renderOrder()
    $('#scene').setAttribute('aria-label', `${progress.name}. Точка «${s.name}», покупатель ${s.done+1} из ${progress.quota}`)
    scene.update({stage: Math.min(game.stage + 1, 3), store: point, buyer: (s.done + game.day - 1 + point) % 6,
      queue: Math.min(progress.quota - s.done, 4), day: game.day, action})
  } else if (view === 'stock') renderStock()
  else if (view === 'ledger') cleanup = mountLedger(other, game, point, id => {
    if (id !== null) point = id
  })
  else {
    cleanup = mountDemand(other, game, point, () => confirmReset(false))
    other.querySelectorAll('.demand-fruit').forEach((el, i) => el.insertAdjacentHTML('afterbegin', fruit(assortment()[i].id)))
    paintFruit(other)
  }
}


function openModal(title, html, actions, submit, update) {
  toast.hidden = true
  $('#modal-title').textContent = title
  $('#fields').innerHTML = html
  $('#actions').innerHTML = actions
  $('#error').hidden = true
  onSubmit = submit
  form.oninput = () => {
    $('#error').hidden = true
    update?.(form.elements)
  }
  update?.(form.elements)
  paintFruit(form)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  ;(form.querySelector('input:not([type=radio]), input:checked, .primary:not(:disabled)') || modal.querySelector('[data-op=close]')).focus({preventScroll:true})
}

function buy(p, qty) {
  const s = shop()
  openModal('Принять поставку', `
    <div class="detail">${fruit(p.id)}<div><h3>${p.name}</h3>${cash(p.cost)} за штуку</div></div>
    ${field('qty','Количество, шт.',1,999,qty)}
    <div id="preview"></div>`, cancel + buttons('Купить'),
    e => commit({type:'buy', product:p.id, qty:e.qty.valueAsNumber}), e => {
      const n = e.qty.valueAsNumber
      const enough = s.cash >= n * p.cost
      $('#actions .primary').disabled = !enough || !e.qty.validity.valid
      $('#preview').innerHTML = e.qty.validity.valid ?
        pairs([['К оплате',cash(n*p.cost)],['Запас после поставки',(s.stock[p.id] + n) + ' шт.'],['В кассе',cash(s.cash)]]) +
        (enough ? '' : `<p class="loss">На поставку не хватает ${cash(n*p.cost - s.cash)}. Уменьшите партию. Деньги не списаны.</p>`)
        : '<p class="loss">Введите целое число от 1 до 999.</p>'
    })
}

function rule(p) {
  const s = shop()
  const r = s.rules[p.id]
  openModal('Автозаказ · ' + p.name, `
    <label class="enable"><input type="checkbox" name="enabled" ${r.enabled ? 'checked' : ''}>Заказывать автоматически</label>
    <div class="double">${field('threshold','Порог, шт.',0,998,r.threshold)}${field('target','Пополнять до, шт.',1,999,r.target)}</div>
    <p>Заказ срабатывает на пороге и ниже. Остаток проверяется при изменении правила и после каждого заказа этого товара. Если денег не хватает, поставка отменяется и попадает в журнал.</p>
    <div id="preview"></div>`,cancel + buttons('Сохранить правило'),
    e => commit({type:'rule',product:p.id,enabled:e.enabled.checked,threshold:e.threshold.valueAsNumber,target:e.target.valueAsNumber}), e => {
      const a = e.threshold.valueAsNumber, b = e.target.valueAsNumber
      const n = s.stock[p.id]
      const cost = (b-n)*p.cost
      const valid = a < b && e.threshold.validity.valid && e.target.validity.valid
      const different = !r.enabled || a !== r.threshold || b !== r.target
      $('#actions .primary').disabled = !valid
      $('#preview').textContent = !valid ? 'Цель должна быть выше порога, максимум 999 шт.' :
        !e.enabled.checked ? 'Покупки только вручную.' :
        !different ? 'Сейчас в запасе ' + n + ' шт. Правило не изменилось.' :
        n > a ? `Сейчас ${n} шт. При остатке ${a} шт. закупка обойдётся в ${cash((b-a)*p.cost)}.` :
        cost > s.cash ? `В кассе ${cash(s.cash)}. Заказ на ${cash(cost)} будет отменён.` :
        `Сразу купим ${b-n} шт. за ${cash(cost)}. В кассе останется ${cash(s.cash-cost)}.`
    })
}

function changePrice(p) {
  openModal('Цена · ' + p.name, `
    ${field('price','За штуку, ₽',p.min,p.max,shop().prices[p.id])}
    <p>Допустимо от ${p.min} до ${p.max} ₽. Закупка по ${cash(p.cost)}, базовая цена ${cash(p.price)}.</p>
    <p>Цена изменит сумму текущего заказа, если покупатель ждёт этот товар. Чем выше цена, тем реже за ним придут в будущем.</p>`,
    cancel + buttons('Установить цену'), e => commit({type:'price',product:p.id,price:e.price.valueAsNumber}))
}

function withdraw(id = point) {
  const s = game.shops[id]
  const limit = available(s)
  openModal('Личный кошелёк', `
    ${game.shops.length > 1 ? `<label><span>Из какой точки забрать</span><select name="origin">${game.shops.map(sh =>
      `<option value="${sh.id}" ${sh.id === id ? 'selected' : ''}>${escape(sh.name)}</option>`).join('')}</select></label>` : ''}
    ${pairs([['Уже в кошельке',cash(game.wallet)],['Касса «'+escape(s.name)+'»',cash(s.cash)],['Резерв',cash(s.capital)],['Можно забрать',cash(limit)]])}
    <p>Забрать можно только часть кассы сверх стартового капитала точки. Эти деньги остаются в игровом кошельке. Вернуть их в кассу нельзя.</p>
    ${limit ? field('amount','Забрать в кошелёк, ₽',1,limit,Math.min(limit,100)) : 'Сначала продайте товар, чтобы пополнить кассу сверх резерва.'}`,
    limit ? cancel + buttons('Забрать') : link('close','Понятно','secondary'),
    limit ? e => commit({type:'withdraw',amount:e.amount.valueAsNumber},id) : null)
  if (form.elements.origin) form.elements.origin.onchange = event => {
    withdraw(Number(event.target.value))
    form.elements.origin.focus()
  }
}

function develop() {
  const n = STAGES[game.stage+1]
  const s = game.shops[0]
  const ready = canExpand(game)
  const track = STAGES.map((st,i) => `<li class="${i === game.stage ? 'present' : i < game.stage ? 'past' : ''}"><strong>${st.name}</strong>${st.unlock}${i > game.stage ? ` · ${cash(st.cost)}` : ''}</li>`).join('')
  openModal('Развитие', `<ol class="track">${track}</ol>${n ? `
    <h3>Следующий этап · ${n.name}</h3>
    ${pairs([['День',game.day + ' / ' + n.days],['Продажи «У маяка»',s.sold + ' / ' + n.orders],['Касса «У маяка»',cash(s.cash) + ' / ' + cash(n.cost+120)]])}
    <p>На оборудование уйдёт ${cash(n.cost-n.capital)}. ${n.capital ? 'В новую точку поступит ' + cash(n.capital) + ' на старт и закупку. ' : ''}В первой кассе должно остаться хотя бы 120 ₽.</p>
    <p class="${ready.ok?'gain':'muted'}">${ready.message}.</p>` :
    '<p class="gain">Сеть открыта! Меняйте цены и правила по точкам, сравнивайте выручку в журнале и пополняйте личный кошелёк.</p>'}`,
    n ? cancel + buttons('Расширить за ' + cash(n.cost),!ready.ok) : link('close','К прилавку','primary'),
    ready.ok ? () => commit({type:'expand'}) : null)
}

function simulate() {
  const count = game.shops.length
  const rest = game.shops.reduce((n,s) => n + stage().quota - s.done,0)
  openModal('Ускорить время', `
    <p>Продавцы закончат текущий день во всех точках. Если товара не хватит, заказ пропустят. Активные правила продолжат работать.</p>
    <fieldset class="speed"><legend>Сколько дней завершить</legend>${[[1,'1 день'],[7,'7 дней'],[30,'30 дней']].map(([n,label]) =>
      `<label><input type="radio" name="days" value="${n}" ${n === 1 ? 'checked' : ''}>${label}</label>`).join('')}</fieldset>
    <p id="preview"></p>`,cancel + buttons('Запустить'),
    e => commit({type:'simulate',days:Number(e.days.value)}),
    e => {
      const n = Number(e.days.value)
      $('#preview').textContent = `Обработаем заказов · ${num.format(rest + (n-1)*stage().quota*count)}. Игра продолжится с дня ${game.day+n}.`
    })
}

function report(starts, firstDay) {
  // Учитываем только операции, выполненные во время ускорения или завершения дня.
  const stats = game.shops.map((s,i) => summary({...s, history:s.history.slice(starts[i])}))
  const sum = key => stats.reduce((total,t) => total+t[key],0)
  const gain = sum('profit')
  openModal(game.day === firstDay + 1 ? 'Итоги ускорения · день ' + firstDay : `Итоги ускорения · дни ${firstDay}–${game.day-1}`, `
    <p>Только новые операции за время ускорения по всем точкам.</p>
    ${pairs([['Продажи',sum('sales')],['Пропущенные заказы',sum('missed')],['Автопоставки',sum('auto')],['Не хватило денег',sum('blocked')],['Выручка',cash(sum('revenue'))],['Закупки',cash(sum('purchases'))],['Изменение касс',cash(gain)]])}
    <p>${sum('missed') ? 'Проверьте товары без автозаказа на складе. В журнале можно найти все пропуски.' : 'Товара хватило каждому покупателю.'}</p>`,
    '<button type="button" class="secondary" data-view="ledger">Журнал</button>'+link('close','Продолжить','primary'))
}

function help() {
  openModal('Как играть', `
    <p>Развейте ларёк у маяка до трёх фруктовых точек. В кассе было 2 500 ₽, первая закупка обошлась в 746 ₽.</p>
    <ol class="help">
      <li><b>Продайте</b> два мандарина. Сравните кассу и остаток. Нажмите на фрукт под витриной, чтобы принять поставку.</li>
      <li><b>На складе</b> задайте порог и цель автозаказа. У мандаринов он изначально выключен.</li>
      <li><b>Ускорьте</b> неделю. Сверьте выручку с записями в журнале. В разделе «Спрос» видны последствия продаж, пропусков и изменения цен.</li>
      <li><b>Откройте магазин</b> через «Развитие», затем сеть. Кнопка кошелька наверху выводит из кассы деньги сверх резерва.</li>
    </ol>
    <p>День общий для всех точек. Если очередь в одной закончится, остальные обслужатся автоматически. Время в игре идёт только по вашим действиям.</p>
    <p class="muted">Сохранение находится в этом браузере на этом устройстве. Все суммы игровые.</p>`,
    link('reset','Новая игра') + link('close','Понятно','primary'))
}

function confirmReset(all) {
  openModal(all ? 'Начать заново?' : 'Сбросить наблюдения?',
    all ? '<p>Текущая игра, включая все магазины, историю и кошелёк, будет заменена новым ларьком. Отменить это действие нельзя.</p>' :
    `<p>История спроса в точке «${escape(shop().name)}» обнулится. На доли продолжат влиять цены. Журнал, касса и текущий заказ сохранятся.</p>`,
    cancel + buttons(all ? 'Начать заново' : 'Сбросить'),
    () => commit({type:all ? 'reset' : 'resetWeights'}))
  $('#actions .secondary').focus()
}


function status() {
  $('#save').innerHTML = !save ? 'Без сохранения' : conflict ? 'Сохранение приостановлено' :
    busy ? 'Сохраняем…' : icon('check') + 'Сохранено в браузере'
}

function showError(message) {
  if (modal.open) {
    $('#error').textContent = message
    $('#error').hidden = false
  } else notify(message)
}

function block(message) {
  conflict = true
  modal.close()
  $('#warning').innerHTML = message + link('reload', 'Загрузить сохранение', 'secondary')
  $('#warning').hidden = false
  status()
}

async function commit(action, origin = point) {
  if (busy) return
  if (conflict) return showError('Обновите игру, чтобы продолжить с актуальным сохранением.')
  const reset = action.type === 'reset'
  const firstDay = game.day
  const starts = game.shops.map(s => s.history.length)
  const next = reset ? createGame() : structuredClone(game)
  const result = reset ? {ok:true, message:'Ларёк открыт заново'} : act(next,origin,action)
  if (!result.ok) return showError(result.message)
  busy = true
  status()
  try {
    if (save) await save.write(next)
  } catch (e) {
    if (e.name === 'ConflictError') block('В другой вкладке игра изменилась. Этот ход не записан.')
    else if (e.name === 'DataError') block('Сохранение изменено или повреждено. Этот ход не записан.')
    else showError('Ход отменён. Не удалось записать игру. Проверьте доступ к хранилищу и свободное место.')
    return
  } finally {
    busy = false
    status()
  }
  game = next
  point = origin
  modal.close()
  if (reset) {
    point = 0
    view = 'counter'
    filter = query = ''
  }
  const motion = {sell:'sale',skip:'skip',buy:'supply',expand:'upgrade'}
  render(motion[action.type])
  if (action.type === 'simulate') {
    report(starts,firstDay)
    return
  }
  let message = result.message
  if (game.day > firstDay) {
    const others = game.shops.reduce((n,s,i) => n + (i === point ? 0 :
      s.history.slice(starts[i]).filter(r => ['sell','miss'].includes(r.type)).length),0)
    message += '. Начат день ' + game.day + (others ? '. В других точках обработано заказов — ' + others : '')
  }
  notify(message)
  const trigger = action.orderId ? '.order-actions button:not(:disabled)' :
    action.product && view === 'stock' ? `tr[data-product="${action.product}"] [data-op="${action.type}"]` :
    action.product ? `#strip [data-product="${action.product}"]` :
    action.type === 'resetWeights' ? '.demand-head button' :
    action.type === 'expand' ? '[data-op=expand]' : ''
  if (trigger || document.activeElement === document.body) {
    (trigger && $(trigger) || $('#page-title')).focus({preventScroll:true})
  }
}

function navigate(dest) {
  modal.close()
  toast.hidden = true
  view = dest
  render()
  $('#page-title').focus({preventScroll:true})
  window.scrollTo(0,0)
}

document.addEventListener('click', event => {
  const b = event.target.closest('button[data-view],button[data-op]')
  if (!b || busy || b.disabled) return
  const {view:dest, op, order, qty} = b.dataset
  if (dest) return navigate(dest)
  if (op === 'close') return modal.close()
  if (op === 'reload') return location.reload()
  if (op === 'help') return help()
  if (conflict) return notify('Сначала загрузите актуальное сохранение.')
  const p = product(b.closest('[data-product]')?.dataset.product)
  switch (op) {
    case 'sell':
    case 'skip':
      if (event.detail <= 1) commit({type:op,orderId:Number(order)})
      break
    case 'buy': buy(p,Number(qty || 5)); break
    case 'price': changePrice(p); break
    case 'rule': rule(p); break
    case 'simulate': simulate(); break
    case 'expand': develop(); break
    case 'withdraw': withdraw(); break
    case 'reset': confirmReset(true); break
    case 'recover': recover(); break
  }
})

form.onsubmit = event => {
  event.preventDefault()
  if (!busy) onSubmit?.(form.elements)
}
modal.oncancel = event => { if (busy) event.preventDefault() }
$('#shop-select').onchange = e => {
  if (busy) {
    e.target.value = point
    return
  }
  point = Number(e.target.value)
  toast.hidden = true
  render()
}

function start() {
  $('#boot').hidden = true
  $('#game').hidden = false
  status()
  render()
}

function recover() {
  openModal('Заменить повреждённую игру?', '<p>Загрузить сохранение не удалось. Начать новую игру вместо него? Предыдущие данные будут потеряны.</p>',
    cancel + buttons('Заменить и начать'), async () => {
      busy = true
      try {
        const fresh = createGame()
        await save.recover(fresh)
        game = fresh
        modal.close()
        start()
      } catch {
        showError('Не удалось заменить сохранение. Закройте другие вкладки игры и обновите страницу.')
      } finally {
        busy = false
        status()
      }
    })
  $('#actions .secondary').focus()
}

async function init() {
  try {
    save = await openSave()
    game = await save.read()
    if (!game) {
      game = createGame()
      await save.write(game)
    }
  } catch (e) {
    if (save && e.name === 'DataError') {
      $('#boot').innerHTML = 'Не удалось прочитать сохранение. ' + link('reload','Повторить','secondary') + ' ' + link('recover','Начать заново','secondary')
      return
    }
    if (e.name === 'ConflictError') {
      $('#boot').innerHTML = 'Игра уже открыта в другой вкладке. ' + link('reload','Загрузить игру','secondary')
      return
    }
    save?.close()
    save = null
    game = createGame()
    $('#warning').textContent = 'Хранилище недоступно. Эта партия временная. После закрытия вкладки прогресс пропадёт.'
    $('#warning').hidden = false
  }
  start()
}

init().catch(() => { $('#boot').hidden = false; $('#boot').textContent = 'Не удалось открыть игру. Обновите страницу в современном браузере.' })
