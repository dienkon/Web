'use strict'
let picks = [],
  rects = [],
  startPoint = null,
  dragRect = null,
  busyPick = false,
  scanId = '',
  run = 0
const overlay = $('hits')
const mobileView = matchMedia('(max-width: 940px), (pointer: coarse)')
const pressed = (id) => $(id).getAttribute('aria-pressed') === 'true'
bind('selectMode', () => {
  $('selectMode').setAttribute('aria-pressed', String(!pressed('selectMode')))
  overlay.classList.toggle('drawing', pressed('selectMode'))
  updatePick()
})
bind('multi', () => $('multi').setAttribute('aria-pressed', String(!pressed('multi'))))
bind('selectPage', () => {
  picks = rects.slice()
  updatePick()
})
bind('unpick', () => {
  picks = []
  updatePick()
})
function updatePick() {
  overlay.replaceChildren()
  for (const b of picks) {
    const span = el('span')
    place(span, b.slice(2))
    overlay.append(span)
  }
  $('again').disabled = busyPick || !picks.length
  $('resizeRegion').disabled = busyPick || !picks.length
  $('selectionTools').hidden = !picks.length
  $('retouch').disabled = busyPick || picks.length !== 1
  $('eraseWords').disabled = busyPick
  $('selectPage').disabled = busyPick || !rects.length
  $('hint').textContent = picks.length
    ? 'Đã chọn ' + picks.length + ' cụm chữ'
    : mobileView.matches && !pressed('selectMode')
      ? 'Chạm chữ để sửa'
      : 'Kéo để chọn chữ'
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
  const keys = new Set(picks.map((b) => b[0] + ':' + b[1]))
  picks = overlay.dataset.pg === String(n) ? rects.filter((b) => keys.has(b[0] + ':' + b[1])) : []
  overlay.dataset.pg = String(n)
  $('back').disabled = !map.undo
  updatePick()
}
function coord(e) {
  const box = overlay.getBoundingClientRect()
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]
}
overlay.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary || !job || busyPick || exporting) return
  e.preventDefault()
  overlay.setPointerCapture(e.pointerId)
  startPoint = coord(e)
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
  const click =
    e.pointerType === 'touch'
      ? w * overlay.clientWidth < 9 && h * overlay.clientHeight < 9
      : w < 0.004 && h < 0.004
  if (!click && mobileView.matches && !pressed('selectMode')) return updatePick()
  if (!e.shiftKey && !pressed('multi')) picks = []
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
async function change(op, options = {}) {
  if (!job || busyPick || exporting) return
  const id = job.id
  busyPick = true
  $('again').disabled =
    $('resizeRegion').disabled =
    $('back').disabled =
    $('export').disabled =
      true
  try {
    const data = await api(op, {
      page,
      id,
      items: picks.map((b) => b.slice(0, 2)),
      scale: op === 'resize' ? Number($('regionScale').value) : 1,
      ...options,
    })
    if (!job || job.id !== id) return
    await draw(data.page)
    toast(
      op === 'revert' ? 'Đã khôi phục nét trước đó.' : 'Đã cập nhật ' + data.changed + ' cụm chữ.',
    )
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
  const body = modal('Học chữ mới')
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
  window.trainingOptions?.(body)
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
    omit = new Set(cells.filter((c) => c.warning).map((c) => c.key))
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
        train.dispatchEvent(new Event('trained'))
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
  const actions = row()
  actions.append(button('Quay lại', window.startTraining, 'bd'), name, train)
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
      ' mẫu được chọn. ' +
      (cells.some((c) => c.warning && omit.has(c.key)) ? 'Đã bỏ qua ô nghi sai. ' : '') +
      (missing.length
        ? ' Thiếu mẫu bắt buộc — ' + missing.join(', ')
        : ' Hồ sơ cũ được giữ nguyên.')
  }
  function view(pg) {
    for (const btn of tabs.children) btn.classList.toggle('active', btn.dataset.pg === pg)
    tiles.replaceChildren()
    tiles.scrollTop = 0
    for (const c of cells.filter((c) => c.key.startsWith(pg + '-'))) {
      const tile = button(
        '',
        () => {
          if (window.repairCell && (pressed('repair') || !c.thumb))
            return window.repairCell(c, () => {
              const offset = tiles.scrollTop
              omit.delete(c.key)
              view(pg)
              tiles.scrollTop = offset
              assess()
            })
          if (omit.has(c.key)) omit.delete(c.key)
          else omit.add(c.key)
          tile.classList.toggle('skip', omit.has(c.key))
          assess()
        },
        'tile',
      )
      tile.title = c.warning || 'Ô ' + c.key
      tile.classList.toggle('skip', omit.has(c.key))
      if (c.thumb) {
        const pic = el('img')
        pic.src = c.thumb
        pic.alt = c.label
        tile.append(pic)
      } else {
        tile.disabled = !window.repairCell
        tile.classList.toggle('missing', c.required)
        tile.append(el('span', 'Trống'))
      }
      tile.append(el('div', (c.tag.startsWith('@') ? 'Tắt · ' : '') + c.label))
      if (c.warning) tile.append(el('small', 'Kiểm tra'))
      tiles.append(tile)
    }
  }
  if (window.repairCell) {
    const repair = button('Viết lại từng ô', () => {
      repair.setAttribute('aria-pressed', String(!pressed('repair')))
      repair.textContent = pressed('repair') ? 'Chạm ô cần viết lại · Xong' : 'Viết lại từng ô'
    })
    repair.id = 'repair'
    tiles.before(repair)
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

/** Transparent ink layer. The paper and the guide never enter the saved mask. */
function inkPad(parent, width = 540, height = 340, base = 0.72) {
  const box = el('div'),
    pad = el('canvas'),
    tools = el('div')
  box.className = 'padBox'
  tools.className = 'padTools'
  Object.assign(pad, { width, height })
  pad.style.setProperty('--base', Math.min(99, base * 100) + '%')
  pad.style.width = 'min(100%, ' + (40 * width) / height + 'dvh)'
  pad.setAttribute('aria-label', 'Vùng vẽ nét chữ')
  box.append(pad)
  parent.append(box, tools)
  const ctx = pad.getContext('2d', { willReadFrequently: true }),
    undo = []
  let active = null,
    erasing = false
  const pen = button('Bút', () => mode(false))
  const gum = button('Tẩy', () => mode(true))
  const size = el('input')
  size.type = 'range'
  size.min = 2
  size.max = 38
  size.value = 10
  size.setAttribute('aria-label', 'Độ dày bút')
  const back = button('Hoàn tác', () => {
    if (undo.length) ctx.putImageData(undo.pop(), 0, 0)
    back.disabled = !undo.length
  })
  function snapshot() {
    undo.push(ctx.getImageData(0, 0, width, height))
    if (undo.length > Math.min(20, Math.max(1, Math.floor(5000000 / (width * height)))))
      undo.shift()
    back.disabled = false
  }
  function clear() {
    ctx.clearRect(0, 0, width, height)
  }
  function mode(value) {
    erasing = value
    pen.setAttribute('aria-pressed', String(!value))
    gum.setAttribute('aria-pressed', String(value))
  }
  tools.append(
    pen,
    gum,
    back,
    button('Xóa hết', () => {
      snapshot()
      clear()
      mode(false)
    }),
    size,
  )
  mode(false)
  back.disabled = true
  function point(e) {
    const r = pad.getBoundingClientRect()
    return [((e.clientX - r.left) * width) / r.width, ((e.clientY - r.top) * height) / r.height]
  }
  function move(e) {
    if (active !== e.pointerId) return
    const [x, y] = point(e)
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x, y)
  }
  pad.onpointerdown = (e) => {
    if (active !== null || e.button !== 0) return
    e.preventDefault()
    pad.setPointerCapture(e.pointerId)
    active = e.pointerId
    snapshot()
    ctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'
    ctx.strokeStyle = '#073085'
    ctx.lineWidth = +size.value * (erasing ? 3 : 1)
    ctx.lineCap = ctx.lineJoin = 'round'
    // A tap (e.g. dấu nặng) may have no pointermove event.
    ctx.fillStyle = ctx.strokeStyle
    ctx.beginPath()
    ctx.arc(...point(e), ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(...point(e))
  }
  pad.onpointermove = move
  pad.onpointerup = (e) => {
    move(e)
    if (active === e.pointerId) active = null
  }
  pad.onlostpointercapture = (e) => {
    if (active === e.pointerId) active = null
  }
  return {
    pad,
    size,
    ctx,
    reset(im) {
      clear()
      mode(false)
      undo.length = 0
      back.disabled = true
      ctx.globalCompositeOperation = 'source-over'
      if (im) ctx.drawImage(im, 0, 0, width, height)
    },
    png: () => pad.toDataURL().split(',')[1],
  }
}
bind('eraseWords', () => change('retouch', { erase: true }))
bind('retouch', async () => {
  if (!job || picks.length !== 1 || exporting) return
  const request = { id: job.id, page, items: [picks[0].slice(0, 2)] }
  const result = await api('ink', request)
  const im = new Image()
  im.src = result.src
  await im.decode()
  if (job?.id !== request.id || page !== request.page) return
  const body = modal('Sửa nét · ' + result.label)
  $('modal').classList.add('studio')
  body.append(
    el(
      'p',
      'Sửa trong khung chữ bằng ngón tay, bút hoặc chuột. Nét sửa chỉ áp dụng cho bản dàn trang này và được giữ khi xuất ảnh, PDF. Đổi bài, thông số hay hồ sơ sẽ đặt lại.',
    ),
  )
  const k = Math.min(8, 1200 / im.width, 500 / im.height)
  const pad = inkPad(
    body,
    Math.max(1, Math.round(im.width * k)),
    Math.max(1, Math.round(im.height * k)),
    result.base,
  )
  pad.reset(im)
  pad.size.value = Math.max(3, Math.round(k * 3))
  const repeat = el('input'),
    label = el('label')
  repeat.type = 'checkbox'
  repeat.id = 'repeatInk'
  label.className = 'repeatLabel'
  label.append(repeat, 'Sửa tất cả cụm giống hệt trong bài, kể cả dấu câu')
  body.append(label)
  const status = el('div')
  status.className = 'msg bad'
  body.append(status)
  const apply = button(
    'Áp dụng',
    async () => {
      if (job?.id !== request.id || page !== request.page)
        return (status.textContent = 'Trang đã thay đổi. Hãy chọn lại chữ.')
      apply.disabled = true
      try {
        await change('retouch', { ...request, png: pad.png(), repeat: repeat.checked })
        closeModal()
      } catch (e) {
        status.textContent = e.message
        apply.disabled = false
      }
    },
    'primary',
  )
  apply.id = 'applyInk'
  row().append(button('Hủy', closeModal), apply)
})
