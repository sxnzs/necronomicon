// Brings the API reference to life: language tabs, copying, finding, and live requests.
const $ = (sel, from = document) => from.querySelector(sel)
const $$ = (sel, from = document) => [...from.querySelectorAll(sel)]
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...kids)
  return node
}
// The published copy is only files, so it sends live requests to the hosted server.
const root = new URL(document.documentElement.dataset.api ?? '../', location.href)
document.documentElement.classList.add('live')
for (const node of $$('.tabs, .copy, .plate-foot, .find, .menu')) node.hidden = false

// Language tabs. Choosing one changes every plate that has it, and the choice is remembered.
const KEY = 'necronomicon-language'
function choose(name) {
  for (const plate of $$('.plate-code')) {
    const samples = $$('[data-sample]', plate)
    if (samples.length < 2 || !samples.some(s => s.dataset.sample === name)) continue
    for (const s of samples) s.hidden = s.dataset.sample !== name
    for (const b of $$('[data-show]', plate)) b.setAttribute('aria-pressed', b.dataset.show === name)
  }
}
const recall = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const remember = name => { try { localStorage.setItem(KEY, name) } catch {} }
if (recall()) choose(recall())

async function copy(button, text) {
  let done = true
  try { await navigator.clipboard.writeText(text) } catch { done = false }
  button.textContent = done ? 'Copied' : 'Press Ctrl+C'
  setTimeout(() => { button.textContent = 'Copy' }, 1600)
}

// Contents: a drawer on small screens, a filter, and a mark on the part being read.
const menu = $('.menu'), rail = $('.rail'), find = $('#find')
const drawer = open => {
  rail.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
  menu.textContent = open ? 'Close' : 'Menu'
}
menu.addEventListener('click', () => drawer(!rail.classList.contains('open')))
const links = $$('#contents a')
find.addEventListener('input', () => {
  const want = find.value.trim().toLowerCase()
  let hits = 0
  for (const group of $$('.rail-group')) {
    const found = $$('a', group).filter(a => `${a.textContent} ${a.dataset.find ?? ''}`.toLowerCase().includes(want))
    // An item stays while it, or a tool under it, matches.
    for (const item of $$('li', group)) item.hidden = !found.some(a => item.contains(a))
    const shown = found.length
    group.hidden = !shown
    hits += shown
  }
  $('.none').hidden = hits > 0
})
find.addEventListener('keydown', e => {
  if (e.key === 'Enter') links.find(a => a.offsetParent)?.click()
  if (e.key === 'Escape') { find.value = ''; find.dispatchEvent(new Event('input')); find.blur() }
})
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) || $('dialog[open]')
  if ((e.key === '/' && !typing) || (e.key === 'k' && (e.ctrlKey || e.metaKey) && !$('dialog[open]'))) {
    e.preventDefault()
    if (menu.offsetParent) drawer(true)
    find.focus()
  } else if (e.key === 'Escape' && rail.classList.contains('open')) {
    drawer(false)
    menu.focus()
  }
})

const parts = links.map(a => [a, document.getElementById(a.hash.slice(1))]).filter(p => p[1])
let current, chosen, waiting = false
function mark() {
  waiting = false
  // Just under where a link lands, so the part you chose is the one marked.
  const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 40
  const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2
  const passed = parts.filter(([, part]) => part.getBoundingClientRect().top <= line)
  const now = chosen ?? (atEnd ? parts.at(-1) : passed.at(-1) ?? parts[0])[0]
  if (now === current) return
  current?.removeAttribute('aria-current')
  now.setAttribute('aria-current', 'location')
  current = now
  const nav = $('#contents'), top = now.offsetTop - nav.offsetTop
  if (top < nav.scrollTop + 60 || top > nav.scrollTop + nav.clientHeight - 60) nav.scrollTop = top - nav.clientHeight / 2
}
const soon = () => { if (!waiting) { waiting = true; requestAnimationFrame(mark) } }
addEventListener('scroll', soon, { passive: true })
addEventListener('resize', soon)
// Parts near the end cannot reach the top, so a chosen link stays marked until the reader moves on.
for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => { chosen = undefined }, { passive: true })
mark()

// A link to a model opens it.
const unfold = () => { const part = document.getElementById(location.hash.slice(1)); if (part?.matches('details')) part.open = true }
addEventListener('hashchange', unfold)
unfold()

// Live requests, built from the description itself.
const MAX_SHOWN = 60000
let spec
const loadSpec = () => spec ??= fetch(new URL('openapi.json', root)).then(r => { if (!r.ok) throw new Error(r.status); return r.json() }).catch(e => { spec = undefined; throw e })
const dialog = el('dialog', { className: 'trial' })
dialog.setAttribute('aria-labelledby', 'trial-title')
document.body.append(dialog)
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })

function paint(code, text) {
  const token = /("(?:\\.|[^"\\])*")(:?)|-?\d[\d.eE+-]*|true|false|null/g
  let at = 0
  for (const m of text.matchAll(token)) {
    code.append(text.slice(at, m.index), el('span', { className: m[1] ? (m[2] ? 'k' : 's') : 'n', textContent: m[1] ?? m[0] }), m[2] ?? '')
    at = m.index + m[0].length
  }
  code.append(text.slice(at))
}

function control(spec, p) {
  const schema = p.schema.$ref ? spec.components.schemas[p.schema.$ref.split('/').pop()] : p.schema
  const choices = schema.enum ?? (schema.type === 'boolean' ? ['true', 'false'] : null)
  if (choices) {
    const input = el('select', {}, ...(p.required ? [] : [el('option', { value: '', textContent: 'Any' })]), ...choices.map(v => el('option', { value: v, textContent: v })))
    input.value = p.example ?? ''
    return input
  }
  const input = el('input', { type: schema.type === 'integer' ? 'number' : 'text', autocomplete: 'off', spellcheck: false, value: p.example ?? '', placeholder: schema.default ?? '' })
  if (schema.minimum !== undefined) input.min = schema.minimum
  if (schema.maximum !== undefined) input.max = schema.maximum
  if (schema.maxLength) input.maxLength = schema.maxLength
  return input
}

async function openTrial(id) {
  let doc
  try { doc = await loadSpec() } catch {
    dialog.replaceChildren(el('h2', { id: 'trial-title', textContent: 'The description did not load' }), el('p', { textContent: 'Check your connection, close this and try again.' }), el('button', { className: 'button main', textContent: 'Close', onclick: () => dialog.close() }))
    dialog.showModal()
    return
  }
  const [path, item] = Object.entries(doc.paths).find(([, i]) => i.get.operationId === id)
  const params = (item.get.parameters ?? []).map(p => ({ ...p, input: Object.assign(control(doc, p), { id: `trial-${p.name}`, required: !!p.required }) }))
  const address = el('code'), send = el('button', { className: 'button main', textContent: 'Send' })
  const result = el('div', { className: 'result' })
  result.setAttribute('aria-live', 'polite')
  const build = () => {
    let filled = path
    const query = new URLSearchParams()
    for (const p of params) {
      const value = p.input.value.trim()
      if (p.in === 'path') filled = filled.replace(`{${p.name}}`, value ? encodeURIComponent(value.toLowerCase()) : `{${p.name}}`)
      else if (value) query.set(p.name, value)
    }
    const url = filled.slice(1) + (query.size ? `?${query}` : '')
    address.textContent = `/${url}`
    return new URL(url, root)
  }
  const form = el('form', {}, ...params.map(p => el('p', {}, el('label', { htmlFor: p.input.id, textContent: p.required ? p.name : `${p.name} (optional)` }), p.input)),
    el('div', { className: 'send' }, el('p', { className: 'address' }, el('b', { className: 'verb', textContent: 'GET' }), ' ', address), send))
  form.addEventListener('input', build)
  form.addEventListener('submit', async e => {
    e.preventDefault()
    send.disabled = true
    send.textContent = 'Sending'
    const started = performance.now()
    try {
      const res = await fetch(build(), { cache: 'no-store' })
      const body = await res.text()
      const took = Math.round(performance.now() - started)
      let text = body
      try { text = JSON.stringify(JSON.parse(body), null, 2) } catch {}
      const code = el('code'), cut = text.length > MAX_SHOWN
      paint(code, cut ? text.slice(0, MAX_SHOWN) : text)
      const pre = el('pre', { tabIndex: 0 }, code)
      const size = new Blob([body]).size
      const copyButton = el('button', { type: 'button', className: 'copy', textContent: 'Copy', onclick: () => copy(copyButton, text) })
      result.replaceChildren(el('div', { className: 'plate-code' },
        el('div', { className: 'plate-head' }, el('span', { className: 'plate-title' }, el('b', { className: `status ${res.ok ? 'good' : 'bad'}`, textContent: res.status }), ` ${took} ms, ${size < 1024 ? `${size} bytes` : `${(size / 1024).toFixed(1)} KB`}`), copyButton), pre,
        ...(cut ? [el('p', { className: 'note', textContent: 'This shows the first part. Copy gives you all of it.' })] : [])))
    } catch {
      result.replaceChildren(el('p', { className: 'failed', textContent: 'No answer came back. Check your connection and send it again.' }))
    }
    send.disabled = false
    send.textContent = 'Send'
  })
  const close = el('button', { type: 'button', className: 'button small', textContent: 'Close', onclick: () => dialog.close() })
  dialog.replaceChildren(el('div', { className: 'trial-head' }, el('h2', { id: 'trial-title', textContent: item.get.summary }), close), form, result)
  build()
  dialog.showModal()
  ;(params[0]?.input ?? send).focus()
}

document.addEventListener('click', e => {
  const button = e.target.closest('button'), link = e.target.closest('#contents a')
  if (link) { chosen = link; drawer(false); mark() }
  if (link?.hash === location.hash) unfold()
  if (!button) return
  if (button.dataset.show) {
    const before = button.getBoundingClientRect().top
    choose(button.dataset.show)
    remember(button.dataset.show)
    scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' })
  } else if (button.dataset.try) openTrial(button.dataset.try)
  else if (button.matches('main .copy')) copy(button, $('pre:not([hidden])', button.closest('.plate-code')).textContent)
})
