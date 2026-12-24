const $ = (id) => document.getElementById(id)
const typed = () => meta?.name === 'Đánh máy'
let lastHand = 'Kchi'
const el = (tag, text) => {
  const e = document.createElement(tag)
  if (text !== undefined) e.textContent = text
  return e
}
const bind = (id, fn) => ($(id).onclick = fn)
document.querySelectorAll('[data-i]').forEach((n) => (n.innerHTML = icons[n.dataset.i] || ''))
let cfg,
  meta,
  revision = 0,
  job,
  page = 0,
  zoom = 1,
  timer,
  serial = 0,
  visibleURL,
  to,
  exporting = false
const editor = $('text')
function toast(t) {
  $('toast').textContent = t
  $('toast').hidden = false
  clearTimeout(to)
  to = setTimeout(() => ($('toast').hidden = true), 3900)
}
window.onunhandledrejection = (e) => toast(e.reason?.message || 'Thao tác không thành công')
const api = window.netViet
const swatches = {
  '#073085': 'Xanh đậm',
  '#1649bb': 'Xanh lam',
  '#392974': 'Tím than',
  '#19252d': 'Đen',
  '#076353': 'Xanh rêu',
}
const fields = [
  ['size', 'Cỡ chữ', 2, 4, 0.05, 'mm'],
  ['darkness', 'Độ đậm', 0.7, 1.5, 0.01, '%'],
  ['variation', 'Biến thiên nét', 0, 1.5, 0.05, '%'],
  ['bleed', 'Lem mực', 0, 0.1, 0.01, '%'],
  ['ink_spread', 'Độ loang', 0, 2, 0.1, 'px'],
  ['ink_blur', 'Mềm viền', 0, 2.5, 0.1, 'px'],
  ['step', 'Giãn dòng', 7, 15, 0.5, 'mm'],
  ['margin', 'Lề trái', 12, 38, 1, 'mm'],
  ['indent', 'Thụt đầu đoạn', 0, 25, 1, 'mm'],
]
for (const [i, [k, label, min, max, step]] of fields.entries()) {
  const wrap = $(i < 6 ? 'penfields' : 'pagefields')
  let a = el('div', label),
    b = el('output'),
    c = el('input')
  a.className = 'line'
  a.append(b)
  b.id = k + 'val'
  Object.assign(c, { type: 'range', min, max, step, id: k })
  c.setAttribute('aria-label', label)
  c.oninput = () => {
    cfg[k] = +c.value
    updateRange()
    schedule(250)
  }
  wrap.append(a, c)
}
function updateRange() {
  for (const [k, t, min, max, step, unit] of fields) {
    const val = cfg[k]
    $(k).value = val
    $(k).style.setProperty('--x', ((val - min) * 100) / (max - min) + '%')
    $(k + 'val').textContent =
      unit === '%' ? Math.round(val * 100) + '%' : val.toLocaleString('vi-VN') + ' ' + unit
  }
}
async function selectProfile(name) {
  const data = await api('config', { profile: name })
  activate(data)
}
bind('type', () => selectProfile('Đánh máy'))
bind('hand', () => (typed() ? selectProfile(lastHand) : $('profiles').click()))
$('font').onchange = () => {
  cfg.font = $('font').value
  schedule()
}
$('pt').oninput = () => {
  cfg.pt = +$('pt').value
  updatePoint()
  schedule(200)
}
function updatePoint() {
  $('pt').value = cfg.pt || 14
  $('pt').style.setProperty('--x', ((Number($('pt').value) - 10) / 12) * 100 + '%')
  $('ptval').textContent = $('pt').value + ' pt'
}
function showConfig() {
  const t = typed()
  if (!t) lastHand = meta.name
  $('profileNote').textContent = isBuiltIn(meta.name) ? 'Có sẵn · Đổi hồ sơ' : isSample(meta.name) ? 'Chữ mẫu · Đổi hồ sơ' : 'Chữ viết cá nhân'
  document.body.classList.toggle('typed', t)
  $('type').classList.toggle('active', t)
  $('hand').classList.toggle('active', !t)
  $('pickFont').hidden = !t
  $('profiles').hidden = t
  $('font').value = cfg.font || 'times'
  updatePoint()
  $('format').textContent = t ? 'A4 · 300 dpi' : 'A4 · 300 dpi'
  $('pen').textContent = t ? 'Phông chữ' : 'Nét chữ'

  $('name').textContent = meta.name
  $('initial').textContent = meta.name[0].toUpperCase()
  $('inkname').textContent = swatches[cfg.color] || 'Tùy chọn'
  $('swatches').replaceChildren()
  for (const [hex, t] of Object.entries(swatches)) {
    const b = el('button')
    b.title = t
    b.style.background = hex
    b.style.setProperty('--c', hex)
    if (hex === cfg.color) {
      b.className = 'chosen'
      b.innerHTML = icons.Check
    }
    b.onclick = () => {
      cfg.color = hex
      showConfig()
      schedule()
    }
    $('swatches').append(b)
  }
  for (const k of ['lined', 'justify', 'title']) {
    $(k).checked = cfg[k]
    $(k).onchange = () => {
      cfg[k] = $(k).checked
      schedule()
    }
  }
  $('abbreviate').disabled = $('short').disabled = !Object.keys(meta.shorts).length
  $('abbreviate').checked = !!cfg.allowed.length
  $('shortlabel').textContent =
    cfg.allowed.length + ' / ' + Object.keys(meta.shorts).length + ' mẫu đang dùng'
  updateRange()
}
$('abbreviate').onchange = () => {
  cfg.allowed = $('abbreviate').checked ? Object.keys(meta.shorts) : []
  showConfig()
  schedule()
}
for (const id of ['pen', 'paper'])
  bind(id, () => {
    for (const t of ['pen', 'paper']) {
      $(t + 'opts').hidden = id !== t
      $(t).classList.toggle('active', id === t)
    }
  })
bind('reset', () => {
  if (typed()) {
    cfg = {
      ...cfg,
      font: 'times',
      pt: 14,
      step: 8,
      margin: 22,
      indent: 10,
      lined: false,
      justify: true,
      title: false,
      color: '#19252d',
    }
    showConfig()
    schedule()
    return
  }
  cfg = {
    ...cfg,
    bleed: 0, ink_spread: 0, ink_blur: 0,
    size: 3.15,
    step: 10,
    margin: 22,
    darkness: 1.08,
    lined: true,
    title: false,
    justify: true,
    indent: 10,
    variation: 1,
    color: '#073085',
    allowed: Object.keys(meta.shorts),
  }
  showConfig()
  schedule()
})
function schedule(delay = 60) {
  window.resetHits?.()
  if (editor.value !== demoText) sessionStorage.setItem('netviet.draft', editor.value)
  else sessionStorage.removeItem('netviet.draft')
  const rev = ++revision
  serial++
  clearTimeout(timer)
  job = null
  $('export').disabled = true
  $('exportImage').disabled = true
  const text = editor.value.trim(),
    body = text
      .split('\n')
      .filter((l, i) => !l.startsWith('# ') && !(i === 0 && cfg.title))
      .join(' ')
  $('count').textContent = (body.match(/\S+/g) || []).length.toLocaleString('vi-VN') + ' chữ'
  $('chars').textContent = text.length.toLocaleString('vi-VN') + ' ký tự'
  $('empty').hidden = !!text
  if (!text) {
    $('page').hidden = true
    $('state').textContent = 'Sẵn sàng'
    $('pnum').textContent = '1 / 1'
    $('prev').disabled = $('next').disabled = true
    return
  }
  $('state').textContent = 'Đang viết với ' + meta.name + '…'
  timer = setTimeout(async () => {
    try {
      const data = await api('layout', { profile: meta.name, cfg, text })
      if (rev !== revision) return
      job = data
      await draw(Math.min(page, job.count - 1))
    } catch (err) {
      if (rev === revision) {
        $('state').textContent = 'Không thể tạo bản viết'
        toast(err.message)
      }
    }
  }, delay)
}
async function draw(n) {
  if (!job || n < 0 || n >= job.count) return
  const tick = ++serial
  const key = job.id
  const [blob, map] = await Promise.all([
    api('page', { page: n, id: key }),
    api('positions', { page: n, id: key }),
  ])
  if (tick !== serial) return
  if (page !== n) $('viewport').scrollTo(0, 0)
  page = n
  if (visibleURL) URL.revokeObjectURL(visibleURL)
  visibleURL = URL.createObjectURL(blob)
  $('page').src = visibleURL
  $('page').hidden = false
  $('pnum').textContent = page + 1 + ' / ' + job.count
  $('prev').disabled = page === 0
  $('next').disabled = page === job.count - 1
  $('export').disabled = exporting
  $('exportImage').disabled = exporting
  const msg = typed()
    ? job.lines + ' dòng · Đánh máy'
    : job.other
      ? 'Phông phụ cho ' + job.other
      : job.lines +
        ' dòng   ·   ' +
        job.abbr +
        ' lần viết tắt' +
        (job.step > cfg.step ? '   ·   Giãn dòng ' + job.step + ' mm' : '')
  window.mapHits?.(map, n)
  $('state').textContent = msg
  $('state').title = msg
}
let demoText = ''
editor.oninput = () => {
  if (editor.value !== demoText && $('filename').textContent === 'Bếp lửa lúc bốn giờ sáng')
    $('filename').textContent = 'Bản thảo mới'
  schedule(440)
}
editor.addEventListener('paste', () => {
  if (editor.value === demoText && !editor.selectionStart && !editor.selectionEnd) editor.select()
})
function replace(text, name) {
  if (matchMedia('(max-width: 940px)').matches) {
    editor.value = text
  } else {
    editor.focus()
    editor.select()
    document.execCommand('insertText', false, text)
  }
  if (!text) editor.value = ''
  editor.selectionStart = editor.selectionEnd = 0
  editor.scrollTop = 0
  page = 0
  $('viewport').scrollTo(0, 0)
  $('filename').textContent = name
  schedule()
}
bind('prev', () => draw(page - 1))
bind('next', () => draw(page + 1))
function zoomTo(v) {
  zoom = Math.max(0.4, Math.min(3, v))
  $('sheet').style.width = Math.round(zoom * 100) + '%'
  $('zoom').textContent = Math.round(zoom * 100) + '%'
}
bind('minus', () => zoomTo(zoom - 0.15))
bind('plus', () => zoomTo(zoom + 0.15))
bind('zoom', () => zoomTo(1))
bind('fit', () =>
  zoomTo(
    Math.min(1, (($('viewport').clientHeight - 36) * 210) / 297 / ($('viewport').clientWidth - 48)),
  ),
)
bind('shuffle', () => {
  cfg.seed = Math.floor(Math.random() * 2147483646)
  schedule()
})
for (const k of ['undo', 'redo'])
  bind(k, () => {
    editor.focus()
    document.execCommand(k)
  })
bind('paste', async () => {
  try {
    const t = await navigator.clipboard.readText()
    editor.focus()
    if (editor.value === demoText) editor.select()
    document.execCommand('insertText', false, t)
  } catch {
    editor.focus()
    toast('Dùng Ctrl + V để dán vào bản thảo.')
  }
})
bind('clear', () => replace('', 'Bản thảo mới'))
async function example() {
  demoText = (await api('sample')).text
  replace(demoText, 'Bếp lửa lúc bốn giờ sáng')
}
bind('start', example)
bind('example', example)
bind('open', () => $('file').click())
function encoded(file) {
  return new Promise((ok, fail) => {
    let r = new FileReader()
    r.onload = () => ok(r.result.split(',')[1])
    r.onerror = fail
    r.readAsDataURL(file)
  })
}
$('file').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  if (f.size > 22000000) return toast('Vui lòng chọn tệp nhỏ hơn 22 MB.')
  if (!/\.(txt|docx)$/i.test(f.name)) return toast('Chỉ hỗ trợ TXT hoặc DOCX.')
  const text = /\.docx$/i.test(f.name)
    ? (await api('open', { data: await encoded(f) })).text
    : await f.text()
  if (!text.trim()) return toast('Tệp không có văn bản để viết.')
  replace(text, f.name)
}
bind('export', async () => {
  if (!job || exporting) return
  const id = job.id,
    suggestedName = meta.name + ' - ' + $('filename').textContent.replace(/\.(txt|docx)$/i, '') + '.pdf'
  exporting = true
  $('export').disabled = true
  $('export').textContent = 'Đang xuất…'
  try {
    const result = await api('save', { kind: 'export', id, filename: suggestedName })
    if (result.saved) toast('Đã bắt đầu tải PDF.')
  } catch (e) {
    if (e.name !== 'AbortError') toast(e.message)
  } finally {
    exporting = false
    $('export').disabled = !job
    $('export').innerHTML = icons.Download + 'Xuất PDF'
  }
})
bind('exportImage', async () => {
  if (!job || exporting) return
  exporting = true
  $('exportImage').disabled = true
  try {
    const result = await api('save', {
      kind: 'image',
      id: job.id,
      page,
      filename: meta.name + ' - ' + $('filename').textContent.replace(/\.(txt|docx)$/i, '') + ' - trang-' + (page + 1) + '.png',
    })
    if (result.saved) toast('Đã bắt đầu tải PNG.')
  } catch (e) {
    if (e.name !== 'AbortError') toast(e.message)
  } finally {
    exporting = false
    $('exportImage').disabled = !job
  }
})
function modal(title) {
  $('mtitle').textContent = title
  $('content').replaceChildren()
  if (!$('modal').open) $('modal').showModal()
  return $('content')
}
function button(title, fn, cls = 'bd') {
  let a = el('button', title)
  a.className = cls
  a.onclick = fn
  return a
}
function row() {
  let d = el('div')
  d.className = 'row'
  $('content').append(d)
  return d
}
const closeModal = () => $('modal').close()
bind('close', closeModal)
bind('short', () => {
  let body = modal('Viết tắt cá nhân'),
    grid = el('div')
  grid.className = 'grid'
  body.append(
    el('p', 'Chọn cách viết cho những cụm từ viết thường. Bản thảo gốc vẫn được giữ nguyên.'),
    grid,
  )
  for (const [s, src] of Object.entries(meta.shorts)) {
    let label = el('label'),
      c = el('input'),
      im = el('img')
    c.type = 'checkbox'
    c.value = s
    c.checked = cfg.allowed.includes(s)
    im.src = src
    im.alt = s
    label.append(c, s, im)
    grid.append(label)
  }
  function all(v) {
    grid.querySelectorAll('input').forEach((c) => (c.checked = v))
  }
  row().append(
    button('Bỏ hết', () => all(false)),
    button('Chọn hết', () => all(true)),
    button(
      'Áp dụng',
      () => {
        cfg.allowed = [...grid.querySelectorAll(':checked')].map((c) => c.value)
        closeModal()
        showConfig()
        schedule()
      },
      'primary',
    ),
  )
})
function activate(data) {
  try {
    localStorage.setItem('netviet.profile', data.name)
  } catch {}
  meta = data
  cfg = { ...data.prefs }
  showConfig()
  closeModal()
  schedule()
}
bind('profiles', async () => {
  const data = await api('list')
  let body = modal('Hồ sơ chữ viết')
  body.append(el('p', 'Chọn một nét chữ để áp dụng cho cả bài. Hồ sơ bạn tự thêm chỉ lưu trong trình duyệt này.'))
  for (const name of data.names) {
    const item = button(
      '',
      async () => {
        if (name === meta.name) return closeModal()
        await selectProfile(name)
      },
      'profileItem',
    )
    const tag = el('span', name[0].toUpperCase())
    tag.className = 'avatar'
    const label = el('div')
    label.append(
      el('strong', name),
      el(
        'small',
        isBuiltIn(name) ? 'Đã huấn luyện' : isSample(name)
          ? 'Chữ mẫu'
          : name === 'Đánh máy'
            ? 'Phông chữ trên máy'
            : 'Chữ viết cá nhân',
      ),
    )
    item.append(tag, label)
    if (isBuiltIn(name)) {
      const preview = el('img')
      preview.src = bundled[name].path + 'sample.png'
      preview.alt = 'Nét chữ Việt Nam'
      item.append(preview)
    }
    if (name === meta.name) {
      item.classList.add('current')
      item.insertAdjacentHTML('beforeend', icons.Check)
    }
    row().append(item)
  }
  row().append(button('Học chữ mới', () => window.startTraining(), 'primary'))
  row().append(
    button(
      'Nhập hồ sơ có sẵn',
      () => {
        body = modal('Thêm hồ sơ đã huấn luyện')
        const input = el('input'),
          files = el('input')
        input.type = 'text'
        input.placeholder = 'Tên hồ sơ mới'
        input.maxLength = 32
        files.type = 'file'
        files.multiple = true
        files.accept = '.json,.npz'
        body.append(
          el(
            'p',
            'Chọn đồng thời hai tệp model.json và ink.npz của một hồ sơ Nét Việt tương thích. Chỉ dùng dữ liệu có nguồn gốc tin cậy.',
          ),
        )
        row().append(input)
        row().append(files)
        row().append(
          button(
            'Thêm và sử dụng',
            async () => {
              const m = [...files.files].find((f) => f.name === 'model.json'),
                n = [...files.files].find((f) => f.name === 'ink.npz')
              if (!m || !n || !input.value.trim()) return toast('Hãy nhập tên và chọn đủ hai tệp.')
              if(m.size>4000000||n.size>40000000)return toast('Hồ sơ quá lớn.')
              try {
                const status=el('p','Đang chuẩn bị bộ xử lý và kiểm tra hồ sơ…')
                body.append(status)
                activate(
                  await api('install', {
                    name: input.value.trim(),
                    model: await m.text(),
                    ink: await encoded(n),
                  }),
                )
              } catch (err) {
                body.append(el('p', err.message))
              }
            },
            'primary',
          ),
        )
      },
      'primary',
    ),
  )
})
bind('help', () => {
  const body = modal('Sử dụng Nét Việt')
  for (const [h, txt] of [
    [
      'Bản thảo',
      'Kéo thả TXT, DOCX hoặc mở bằng Ctrl + O. Dùng Page Up và Page Down khi đang xem trang. Dùng Enter để tách đoạn. Thêm # và một dấu cách ở đầu tiêu đề.',
    ],
    [
      'Học chữ mới',
      'Viết 63 mẫu trên màn hình hoặc chụp, chọn ảnh hay quét PDF của phiếu NV4. Bấm Viết lại từng ô để bổ sung mẫu thiếu.',
    ],
    [
      'Đánh máy',
      'Chọn Times New Roman, Arial hoặc Calibri, rồi chỉnh cỡ chữ và lề. PDF lưu trang dưới dạng ảnh.',
    ],
    [
      'Chọn chữ',
      'Bấm một tiếng hoặc kéo vùng rồi chọn Viết lại vùng. Bật Khoanh vùng trên điện thoại để kéo chọn. Dùng Chọn thêm hoặc giữ Shift để chọn nhiều cụm. Chọn một cụm rồi bấm Sửa nét để vẽ, tẩy hoặc sửa mọi cụm giống hệt trong bài. Hoàn tác bằng nút mũi tên bên cạnh. Đổi nội dung, bố cục hoặc hồ sơ sẽ dựng lại cả bài.',
    ],
    [
      'Nét chữ',
      'Chọn hồ sơ để đổi người viết. Thay đổi mức biến thiên hoặc bấm Viết lại để thử nét khác.',
    ],
    [
      'Trang giấy',
      'Chọn lề và khoảng cách dòng. Ứng dụng tự tăng khoảng cách khi cần chừa chỗ cho dấu.',
    ],
    ['Lưu bài', 'Nhấn Ctrl + S để xuất PDF. Giữ tệp văn bản riêng vì bản thảo chỉ ở trong cửa sổ này.'],
  ]) {
    body.append(el('strong', h), el('p', txt))
  }
})
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && ['o', 's'].includes(e.key)) {
    e.preventDefault()
    $(e.key === 'o' ? 'open' : 'export').click()
  }
})
async function boot() {
  let profile = 'Kchi'
  try {
    profile = localStorage.getItem('netviet.profile') || profile
  } catch {}
  try {
    meta = await api('config', { profile })
  } catch (err) {
    if (profile === 'Patrick Hand') throw err
    toast(err.message)
    meta = await api('config', { profile: 'Patrick Hand' })
  }
  cfg = meta.prefs
  showConfig()
  const draft = sessionStorage.getItem('netviet.draft')
  if (draft !== null) replace(draft, 'Bản thảo mới')
  else await example()
}
boot().catch((err) => {
  $('state').textContent = 'Không mở được bản xem trước'
  toast(err.message)
  console.error(err)
})
