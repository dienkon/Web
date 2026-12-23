'use strict'
let picks = [],
  rects = [],
  startPoint = null,
  dragRect = null,
  busyPick = false,
  scanId = '',
  run = 0
const overlay = $('hits')
function updatePick() {
  overlay.replaceChildren()
  for (const b of picks) {
    const span = el('span')
    place(span, b.slice(2))
    overlay.append(span)
  }
  $('again').disabled = busyPick || !picks.length
  $('resizeRegion').disabled = busyPick || !picks.length
  $('hint').textContent = picks.length
    ? 'Đã chọn ' + picks.length + ' cụm chữ'
    : 'Kéo trên trang để chọn chữ'
}
function place(node, [x, y, w, h]) {
  Object.assign(node.style, {
    left: x * 100 + '%',
    top: y * 100 + '%',
    width: w * 100 + '%',
    height: h * 100 + '%',
  })
}
window.resetHits = () => {
  rects = []
  picks = []
  startPoint = null
  overlay.hidden = true
  $('back').disabled = true
  updatePick()
}
window.mapHits = (map, n) => {
  rects = map.boxes
  overlay.hidden = false
  picks = picks.filter(
    (b) => rects.some((r) => r[0] === b[0] && r[1] === b[1]) && overlay.dataset.pg === String(n),
  )
  overlay.dataset.pg = String(n)
  $('back').disabled = !map.undo
  updatePick()
}
function coord(e) {
  const box = overlay.getBoundingClientRect()
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]
}
overlay.onpointerdown = (e) => {
  if (e.button !== 0 || !job || busyPick) return
  e.preventDefault()
  overlay.setPointerCapture(e.pointerId)
  startPoint = coord(e)
  if (!e.shiftKey) picks = []
  updatePick()
  dragRect = el('span')
  dragRect.className = 'rect'
  overlay.append(dragRect)
}
function drag(e) {
  const [x, y] = startPoint,
    [a, b] = coord(e)
  return [Math.min(a, x), Math.min(b, y), Math.abs(a - x), Math.abs(b - y)]
}
overlay.onpointermove = (e) => {
  if (startPoint) place(dragRect, drag(e))
}
overlay.onpointercancel = () => {
  startPoint = null
  updatePick()
}
overlay.onpointerup = (e) => {
  if (!startPoint) return
  const [x, y, w, h] = drag(e)
  startPoint = null
  const click = w < 0.004 && h < 0.004
  for (const b of rects) {
    const [i, j, l, t, bw, bh] = b
    const dx = Math.min(l + bw, x + w) - Math.max(l, x),
      dy = Math.min(t + bh, y + h) - Math.max(t, y)
    if (click ? dx >= -0.001 && dy >= -0.002 : dx > 0 && dy > 0) {
      const a = picks.findIndex((v) => v[0] === i && v[1] === j)
      if (a < 0) picks.push(b)
      else if (click) picks.splice(a, 1)
      if (click) break
    }
  }
  updatePick()
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('modal').open) {
    picks = []
    updatePick()
  }
})
async function change(op) {
  if (!job || busyPick) return
  const id = job.id
  busyPick = true
  $('again').disabled = $('resizeRegion').disabled = $('back').disabled = $('export').disabled = true
  try {
    const data = await api(op, { page, id, items: picks.map((b) => b.slice(0, 2)), scale: Number($('regionScale').value) })
    if (!job || job.id !== id) return
    await draw(data.page)
    toast(op === 'reroll' ? 'Đã viết lại ' + data.changed + ' cụm chữ.' : op === 'resize' ? 'Đã đổi cỡ ' + data.changed + ' cụm chữ.' : 'Đã khôi phục nét trước đó.')
  } finally {
    busyPick = false
    updatePick()
    if (job && job.id === id) $('export').disabled = exporting
  }
}
bind('again', () => change('reroll'))
bind('resizeRegion', () => change('resize'))
bind('back', () => change('revert'))
$('regionScale').oninput = () => {
  $('regionScaleVal').textContent = Math.round(Number($('regionScale').value) * 100) + '%'
}
async function formDownload() {
  const name = 'NetViet-NV4.pdf'
  try {
    await api('save', { kind: 'form', filename: name })
  } catch (e) {
    if (e.name !== 'AbortError') alert(e.message)
  }
}
function discard() {
  if (scanId) api('discard', { id: scanId }).catch(() => {})
  scanId = ''
  run++
}
$('modal').addEventListener('close', () => {
  discard()
  $('modal').classList.remove('studio')
})
window.startTraining = () => {
  discard()
  const body = modal('Học chữ từ phiếu PDF')
  $('modal').classList.add('studio')
  const intro = el('div')
  intro.className = 'intro'
  const info = el('div')
  info.append(
    el('strong', '1. In và viết vào phiếu NV4'),
    el(
      'p',
      'Điền trang 1. Trang 2 và 3 bổ sung nét nối và từ thường dùng. Trang 4 chép đoạn văn dưới từng tiếng, bỏ dấu chấm và dấu phẩy. Quét PDF 300 dpi, giữ đủ bốn mốc đen.',
    ),
  )
  intro.append(info, button('Tải phiếu A4', formDownload, 'bd'))
  const file = el('input')
  file.type = 'file'
  file.accept = 'application/pdf,.pdf'
  file.hidden = true
  const drop = el('label')
  drop.className = 'drop'
  const icon = el('i')
  icon.innerHTML = icons.Upload
  drop.append(
    icon,
    el('strong', '2. Chọn PDF đã quét hoặc kéo thả vào đây'),
      el('small', 'Phiếu NV4 · 1 đến 4 trang · tối đa 64 MB · xử lý trên máy'),
    file,
  )
  const msg = el('div')
  msg.className = 'msg'
  body.append(intro, drop, msg)
  const fail = (text) => {
    msg.textContent = text
    msg.classList.add('bad')
  }
  async function scan(f) {
    if (!f || file.disabled) return
    if (f.size > 64000000) return fail('Tệp vượt 64 MB. Hãy quét lại ở 300 dpi.')
    const current = ++run
    file.disabled = true
    msg.className = 'msg'
    msg.textContent = 'Đang căn góc, đọc mã trang và tách nét…'
    try {
      const result = await api('scan', { data: await encoded(f) })
      if (current !== run) {
        api('discard', { id: result.id })
        return
      }
      scanId = result.id
      review(result.cells)
    } catch (e) {
      fail(e.message)
    } finally {
      file.disabled = false
      file.value = ''
    }
  }
  file.onchange = () => scan(file.files[0])
  drop.ondragover = (e) => {
    e.preventDefault()
    drop.classList.add('hot')
  }
  drop.ondragleave = () => drop.classList.remove('hot')
  drop.ondrop = (e) => {
    e.preventDefault()
    drop.classList.remove('hot')
    scan(e.dataTransfer.files[0])
  }
}
bind('training', window.startTraining)
function review(cells) {
  const body = modal('Kiểm tra mẫu và tạo hồ sơ')
  const tabs = el('div'),
    tiles = el('div'),
    status = el('div'),
    omit = new Set()
  tabs.className = 'tabs'
  tiles.className = 'tiles'
  status.className = 'msg'
  body.append(
    el(
      'p',
      'Nhấn vào ô để bỏ hoặc lấy lại mẫu. Kiểm tra nhãn và hình trước khi lưu. Cần đủ 29 chữ thường, 29 chữ hoa và 5 dấu thanh.',
    ),
    tabs,
    tiles,
    status,
  )
  const name = el('input')
  name.type = 'text'
  name.placeholder = 'Tên hồ sơ mới'
  name.maxLength = 32
  name.id = 'newname'
  const train = button(
    'Huấn luyện và lưu',
    async () => {
      if (!name.value.trim()) {
        name.focus()
        return
      }
      train.disabled = true
      status.textContent = 'Đang học độ rộng chữ, nét nối và lưu hồ sơ…'
      try {
        const v = await api('train', { id: scanId, name: name.value.trim(), omit: [...omit] })
        scanId = ''
        activate(v)
        toast('Đã tạo và chọn hồ sơ ' + v.name)
      } catch (e) {
        status.className = 'msg bad'
        status.textContent = e.message
        train.disabled = false
      }
    },
    'primary',
  )
  train.id = 'trainNow'
  row().append(button('Quét lại', window.startTraining, 'bd'), name, train)
  function assess() {
    const active = cells.filter((c) => c.thumb && !omit.has(c.key))
    const missing = [
      ...new Set(
        cells.filter((c) => c.required && !active.some((a) => a.tag === c.tag)).map((c) => c.label),
      ),
    ]
    train.disabled = !!missing.length
    status.className = 'msg' + (missing.length ? ' bad' : '')
    status.textContent =
      active.length +
      ' / ' +
      cells.length +
      ' mẫu được chọn.' +
      (missing.length ? ' Thiếu mẫu bắt buộc — ' + missing.join(', ') : ' Hồ sơ cũ được giữ nguyên.')
  }
  function view(pg) {
    for (const btn of tabs.children) btn.classList.toggle('active', btn.dataset.pg === pg)
    tiles.replaceChildren()
    for (const c of cells.filter((c) => c.key.startsWith(pg + '-'))) {
      const tile = button(
        '',
        () => {
          if (omit.has(c.key)) omit.delete(c.key)
          else omit.add(c.key)
          tile.classList.toggle('skip', omit.has(c.key))
          assess()
        },
        'tile',
      )
      tile.title = 'Ô ' + c.key
      if (c.thumb) {
        const pic = el('img')
        pic.src = c.thumb
        pic.alt = c.label
        tile.append(pic)
      } else {
        tile.disabled = true
        tile.classList.toggle('missing', c.required)
        tile.append(el('span', 'Trống'))
      }
      tile.append(el('div', (c.tag.startsWith('@') ? 'Tắt · ' : '') + c.label))
      tiles.append(tile)
    }
  }
  const pages = [...new Set(cells.map((c) => c.key[0]))].sort()
  for (const pg of pages) {
    const tab = button('Trang ' + pg, () => view(pg), '')
    tab.dataset.pg = pg
    tabs.append(tab)
  }
  view(pages[0])
  assess()
}
