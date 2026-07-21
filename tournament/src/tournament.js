import { ref, reactive, computed, nextTick } from 'vue'
import { SONG_LIBRARY } from './songLibrary.js'
import html2canvas from 'html2canvas'

/** Fisher-Yates shuffle, returns a new array */
function shuffled(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Get all song names from the library (plain strings) */
function allSongNames() {
  return SONG_LIBRARY.map(s => s.name)
}

/**
 * Pick 64 songs from the library, respecting pinned songs.
 * @param {string[]} pinnedTexts - names of pinned songs
 * @returns {string[]} 64 song names
 */
function pickRandom64(pinnedTexts = []) {
  const pinnedSet = new Set(pinnedTexts)
  const all = allSongNames()
  const pinned = pinnedTexts.filter(t => t && all.includes(t))
  const result = [...pinned]
  const rest = all.filter(s => !pinnedSet.has(s))
  const fill = shuffled(rest).slice(0, 64 - result.length)
  return result.concat(fill)
}

export const ROUND_LABELS = ['64 进 32','32 进 16','16 进 8','8 进 4','半决赛','决赛','👑 冠军']
export const SLOT_HEIGHTS = [38, 38, 38, 38, 38, 38, 80]

function mkl(n, fill) {
  return Array.from({ length: n }, (_, i) => reactive({ text: fill || '?', idx: i }))
}

export function useTournament() {
  // ── 数据 ──
  // 初始随机抽 64 首（无固定项）
  const initialPicks = pickRandom64([])
  const r0 = mkl(64)
  initialPicks.forEach((s, i) => { r0[i].text = s })
  const rounds = reactive([r0, mkl(32), mkl(16), mkl(8), mkl(4), mkl(2), mkl(1, '🏆 冠军')])

  const editing = ref(null)
  const toast = ref('')

  // ── 弹出菜单 ──
  const popover = reactive({ show: false, x: 0, y: 0, target: null, options: [], custom: '' })

  // ── 对战模式 ──
  const battle = reactive({
    active: false, roundIdx: 0, slotIdx: 0,
    left: { text: '' }, right: { text: '' }, roundLabel: '',
  })

  // ── 对战池 ──
  const poolOpen = ref(false)
  const pool = reactive(initialPicks.map(s => reactive({ text: s, pinned: false })))

  // ── 分享 ──
  const shareOpen = ref(false)
  const shareText = ref('')

  // ── 辅助 ──
  function isUnfilled(s) { return s.text === '?' || s.text === '🏆 冠军' }

  function getParentOptions(s) {
    for (let ri = 1; ri < rounds.length; ri++) {
      const idx = rounds[ri].indexOf(s)
      if (idx < 0) continue
      const prev = rounds[ri - 1]
      const a = prev[idx * 2], b = prev[idx * 2 + 1]
      if (a && b && a.text !== '?' && b.text !== '?') return [a.text, b.text]
      return null
    }
    return null
  }

  // ── 点击 slot ──
  function onSlotClick(s, ri, ev) {
    if (editing.value === s) return
    if (popover.show) closePopover()

    // 非第一列且有父级选项 → 弹出选择菜单（可重复选择）
    if (ri > 0) {
      const opts = getParentOptions(s)
      if (!opts) { startEdit(s); return }
      const rect = ev.currentTarget.getBoundingClientRect()
      popover.show = true; popover.target = s; popover.options = opts; popover.custom = ''
      const isMobile = window.innerWidth < 480
      popover.x = isMobile
        ? Math.max(8, Math.min(rect.left, window.innerWidth - 188))
        : Math.min(rect.right + 8, window.innerWidth - 200)
      popover.y = Math.min(rect.top, window.innerHeight - 240)
      return
    }
    startEdit(s)
  }

  function closePopover() { popover.show = false; popover.target = null; popover.options = []; popover.custom = '' }

  function pickPopover(text) {
    if (popover.target) { popover.target.text = text; showToast(`✨ 「${text}」晋级！`) }
    closePopover()
  }

  function submitCustom(val) {
    if (!val.trim()) return
    if (popover.target) { popover.target.text = val.trim(); showToast(`✨ 「${val.trim()}」已填入`) }
    closePopover()
  }

  // ── 编辑 ──
  function startEdit(s) {
    editing.value = s
    nextTick(() => { const inp = document.querySelector('.slot.editing input'); if (inp) inp.select() })
  }
  function endEdit() { editing.value = null }

  // ── 对战模式 ──
  function firstIncompleteRound() {
    for (let ri = 0; ri < rounds.length - 1; ri++) {
      const r = rounds[ri]
      for (let si = 0; si < r.length; si += 2) {
        if (r[si].text !== '?' && r[si + 1]?.text !== '?') {
          if (isUnfilled(rounds[ri + 1][Math.floor(si / 2)])) return { ri, si }
        }
      }
    }
    return null
  }

  const allDone = computed(() => rounds[6][0].text !== '🏆 冠军')

  const progressPct = computed(() => {
    let filled = 0
    for (let ri = 1; ri < rounds.length; ri++) filled += rounds[ri].filter(s => s.text !== '?').length
    if (rounds[6][0].text !== '🏆 冠军') filled += 1
    return Math.round((filled / 63) * 100)
  })
  const progressLabel = computed(() => progressPct.value >= 100 ? '已完成 ✨' : `进度 ${progressPct.value}%`)

  function startBattle() {
    const next = firstIncompleteRound()
    if (!next) { showToast('🎉 所有对战已完成！'); return }
    const r = rounds[next.ri]
    battle.active = true; battle.roundIdx = next.ri; battle.slotIdx = next.si
    battle.left = r[next.si]; battle.right = r[next.si + 1]
    battle.roundLabel = ROUND_LABELS[next.ri]
  }

  function pickBattle(which) {
    const winner = which === 0 ? battle.left : battle.right
    rounds[battle.roundIdx + 1][Math.floor(battle.slotIdx / 2)].text = winner.text
    showToast(`✨ 「${winner.text}」晋级！`)
    const next = firstIncompleteRound()
    if (!next) { battle.active = false; showToast('🎉 冠军诞生！'); return }
    const r = rounds[next.ri]
    battle.roundIdx = next.ri; battle.slotIdx = next.si
    battle.left = r[next.si]; battle.right = r[next.si + 1]
    battle.roundLabel = ROUND_LABELS[next.ri]
  }

  // ── 对战池 ──
  // 打乱当前 64 首的排列顺序
  function poolShuffle() {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i].text, pool[j].text] = [pool[j].text, pool[i].text]
    }
    showToast('🎲 已打乱顺序')
  }

  // 从曲库重新随机 64 首，固定项不变
  function poolReroll() {
    const pinnedItems = pool.filter(p => p.pinned)
    const pinnedNames = pinnedItems.map(p => p.text)
    const picks = pickRandom64(pinnedNames)

    // 按 picks 顺序重建 pool
    pool.length = 0
    picks.forEach(s => {
      const existing = pinnedItems.find(p => p.text === s)
      if (existing) {
        pool.push(existing)  // 保留原 reactive 对象
      } else {
        pool.push(reactive({ text: s, pinned: false }))
      }
    })
    showToast(`🎰 已重抽 ${64 - pinnedItems.length} 首，${pinnedItems.length} 首固定保留`)
  }

  function poolTogglePin(i) {
    pool[i].pinned = !pool[i].pinned
    showToast(pool[i].pinned ? `📌 已固定「${pool[i].text}」` : `🔓 已取消固定「${pool[i].text}」`)
  }

  function poolClear() {
    pool.length = 0
    for (let i = 0; i < 64; i++) pool.push(reactive({ text: '?', pinned: false }))
    showToast('🗑️ 已清空对战池')
  }

  // 从曲库随机导入 64 首传说/神话曲
  function poolImportLegend() {
    const legend = SONG_LIBRARY.filter(s => s.category === 'myth' || s.category === 'legend')
    const picks = shuffled(legend).slice(0, 64).map(s => s.name)
    pool.length = 0
    picks.forEach(s => pool.push(reactive({ text: s, pinned: false })))
    showToast(`⭐ 已导入 ${picks.length} 首传说/神话曲`)
  }

  function poolAdd() { pool.push(reactive({ text: '新单位', pinned: false })) }

  // 从曲库添加一首到对战池（替换第一个非固定空位或追加）
  function poolAddFromLib(songName) {
    // 检查是否已存在
    if (pool.some(p => p.text === songName)) {
      showToast('该歌曲已在池中')
      return
    }
    // 找到第一个非固定的空位
    const slot = pool.find(p => !p.pinned && (p.text === '?' || p.text === '新单位'))
    if (slot) {
      slot.text = songName
      showToast(`✅ 已替换为「${songName}」`)
    } else if (pool.length < 64) {
      pool.push(reactive({ text: songName, pinned: false }))
      showToast(`✅ 已添加「${songName}」`)
    } else {
      showToast('对战池已满 64 首，请先删除或取消固定')
    }
  }

  // 导出对战池 → base64 编码字符串
  function poolExport() {
    const data = pool.map(p => ({ text: p.text, pinned: p.pinned }))
    const json = JSON.stringify(data)
    // UTF-8 safe base64
    const base64 = btoa(unescape(encodeURIComponent(json)))
    // Also trigger file download
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = '对战池_' + new Date().toISOString().slice(0, 10) + '.json'
    a.click()
    URL.revokeObjectURL(url)
    return base64
  }

  // 从 base64 字符串或 JSON 导入对战池
  function poolImport(input) {
    try {
      let data
      // 尝试 base64 解码
      try { data = JSON.parse(decodeURIComponent(escape(atob(input)))) }
      catch { data = JSON.parse(input) } // 纯 JSON 兜底
      if (!Array.isArray(data) || data.length === 0) throw new Error('格式错误')
      const items = data.slice(0, 64).map(d => reactive({
        text: typeof d.text === 'string' ? d.text : (typeof d === 'string' ? d : '?'),
        pinned: !!d.pinned,
      }))
      while (items.length < 64) items.push(reactive({ text: '?', pinned: false }))
      pool.length = 0
      items.forEach(it => pool.push(it))
      // 同步到 bracket
      pool.forEach((p, i) => { rounds[0][i].text = p.text })
      for (let ri = 1; ri < rounds.length; ri++) rounds[ri].forEach(s => { s.text = '?' })
      rounds[6][0].text = '🏆 冠军'
      editing.value = null; closePopover(); battle.active = false
      showToast(`📥 已导入 ${data.length} 首`)
    } catch (e) {
      showToast('❌ 导入失败：格式不正确')
    }
  }
  function poolRemove(i) {
    if (pool.length <= 2) { showToast('至少保留 2 个单位'); return }
    pool.splice(i, 1)
  }
  function poolSave() {
    const names = pool.map(p => p.text.trim()).filter(Boolean)
    while (names.length < 64) names.push('?')
    names.slice(0, 64).forEach((t, i) => { rounds[0][i].text = t })
    for (let ri = 1; ri < rounds.length; ri++) rounds[ri].forEach(s => { s.text = '?' })
    rounds[6][0].text = '🏆 冠军'
    editing.value = null; closePopover(); battle.active = false; poolOpen.value = false
    showToast('✅ 已应用对战池')
  }

  // ── 重置 ──
  function resetAll() {
    const pins = pool.filter(p => p.pinned).map(p => p.text)
    const picks = pickRandom64(pins)
    // 重建 pool，保留固定项的 pinned 状态
    const oldPinned = pool.filter(p => p.pinned)
    pool.length = 0
    picks.forEach(s => {
      const op = oldPinned.find(p => p.text === s)
      if (op) pool.push(op)
      else pool.push(reactive({ text: s, pinned: false }))
    })
    picks.forEach((s, i) => { rounds[0][i].text = s })
    for (let ri = 1; ri < rounds.length; ri++) rounds[ri].forEach(s => { s.text = '?' })
    rounds[6][0].text = '🏆 冠军'
    editing.value = null; closePopover(); battle.active = false
    showToast('🔄 已重置（新抽 64 首）')
  }

  // ── toast ──
  let tt
  function showToast(msg) {
    toast.value = msg; clearTimeout(tt)
    tt = setTimeout(() => { toast.value = '' }, 2000)
  }

  // ── 分享 ──
  const shareImage = ref(null)  // data URL of the captured bracket

  function buildShare() {
    const lines = ['🎵 我的极限二选一 · 本命歌单战绩', '']
    const labels = ['64强','32强','16强','8强','半决赛','决赛','🏆 冠军']
    rounds.forEach((r, i) => {
      const names = r.map(s => s.text === '?' ? '（未定）' : s.text)
      lines.push(`【${labels[i]}】 ${names.join('  |  ')}`)
    })
    return lines.join('\n')
  }

  async function openShare() {
    shareText.value = buildShare()
    shareOpen.value = true
    shareImage.value = null
    await nextTick()
    try {
      const el = document.querySelector('.scroll-wrap')
      if (el) {
        // 取内容实际宽高，不受视口限制
        const inner = el.querySelector('.grid-bracket') || el.firstElementChild
        const w = inner ? inner.scrollWidth + 40 : el.scrollWidth
        const h = inner ? inner.scrollHeight + 60 : el.scrollHeight
        const canvas = await html2canvas(el, {
          backgroundColor: '#f3f0f8',
          scale: 2,
          useCORS: true,
          windowWidth: w,
          windowHeight: h,
          x: 0,
          y: 0,
        })
        shareImage.value = canvas.toDataURL('image/png')
      }
    } catch (e) {
      shareImage.value = null
    }
  }

  async function saveImage() {
    if (!shareImage.value) return
    try {
      const a = document.createElement('a')
      a.href = shareImage.value
      a.download = '极限二选一_战绩_' + new Date().toISOString().slice(0, 10) + '.png'
      a.click()
      showToast('💾 图片已保存')
    } catch { showToast('❌ 保存失败') }
  }

  async function doCopy() {
    try { await navigator.clipboard.writeText(shareText.value); showToast('✅ 已复制文字，去和同好分享吧！') }
    catch { const ta = document.querySelector('.modal-card textarea'); if (ta) { ta.select(); document.execCommand('copy'); showToast('✅ 已复制！') } }
  }

  // ── slot class ──
  function slotClass(s, ri) {
    return {
      champion: ri === rounds.length - 1 && s.text !== '🏆 冠军',
      empty: s.text === '?' || s.text === '🏆 冠军',
      popper: popover.target === s,
      editing: editing.value === s,
    }
  }

  return {
    rounds, editing, toast,
    popover, battle,
    pool, poolOpen,
    shareOpen, shareText,
    allDone, progressPct, progressLabel,
    onSlotClick, closePopover, pickPopover, submitCustom,
    startEdit, endEdit,
    startBattle, pickBattle,
    poolShuffle, poolReroll, poolImportLegend, poolTogglePin, poolAdd, poolClear, poolAddFromLib, poolExport, poolImport, poolRemove, poolSave,
    resetAll, openShare, doCopy, saveImage, shareImage,
    slotClass,
  }
}
