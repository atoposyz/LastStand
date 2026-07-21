<script setup>
import { ref, computed } from 'vue'
import { SONG_LIBRARY, YEARS } from '../songLibrary.js'

const props = defineProps({
  pool: Array,
})
const emit = defineEmits(['shuffle', 'reroll', 'importLegend', 'togglePin', 'add', 'clear', 'addFromLib', 'import', 'remove', 'save', 'close'])

const tab = ref('library')
const fileInput = ref(null)
const exportCode = ref('')
const importText = ref('')
const showExport = ref(false)
const showImport = ref(false)

// ── 曲库筛选（本地状态）──
const filterYear = ref(null)     // null = all years
const filterLegend = ref(null)   // null=all, 'legend'=myth+legend, 'non-legend'=hall+sub-hall

const filteredLibrary = computed(() => {
  let arr = SONG_LIBRARY
  if (filterYear.value) {
    arr = arr.filter(s => s.year === filterYear.value)
  }
  if (filterLegend.value === 'legend') {
    arr = arr.filter(s => s.category === 'myth' || s.category === 'legend')
  } else if (filterLegend.value === 'non-legend') {
    arr = arr.filter(s => s.category === 'hall' || s.category === 'sub-hall')
  }
  return arr
})

const allYears = YEARS

function setYear(ev) {
  const v = ev.target.value
  filterYear.value = v ? Number(v) : null
}
function setLegend(val) {
  filterLegend.value = filterLegend.value === val ? null : val
}
function addSong(name) { emit('addFromLib', name) }

function triggerImport() { fileInput.value?.click() }
function handleFileImport(e) {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => { emit('import', reader.result); showImport.value = false }
  reader.readAsText(file)
  e.target.value = ''
}

function doExport() {
  // The composable's poolExport returns the base64 string
  // We need to compute it here since emit doesn't return values
  const data = props.pool.map(p => ({ text: p.text, pinned: p.pinned }))
  const json = JSON.stringify(data)
  exportCode.value = btoa(unescape(encodeURIComponent(json)))
  showExport.value = true
}

async function copyExport() {
  await navigator.clipboard.writeText(exportCode.value)
}

function doImport() {
  if (!importText.value.trim()) return
  emit('import', importText.value.trim())
  importText.value = ''
  showImport.value = false
}
</script>

<template>
  <div class="pool-overlay" @click.self="emit('close')">
    <div class="pool-card">
      <!-- 标题栏 -->
      <div class="pool-header">
        <h3>🎯 对战池</h3>
        <div class="tabs">
          <button :class="{ on: tab === 'library' }" @click="tab = 'library'">📚 曲库挑选</button>
          <button :class="{ on: tab === 'pool' }" @click="tab = 'pool'">📋 当前池 ({{ pool.length }})</button>
        </div>
      </div>

      <!-- ═══ 曲库挑选 ═══ -->
      <div v-if="tab === 'library'" class="lib-section">
        <div class="lib-filters">
          <select :value="filterYear || ''" @change="setYear">
            <option value="">全部年份</option>
            <option v-for="y in allYears" :key="y" :value="y">{{ y }}</option>
          </select>
          <button :class="{ active: filterLegend === 'legend' }" @click="setLegend('legend')">
            {{ filterLegend === 'legend' ? '⭐ 传说/神话' : '☆ 传说/神话' }}
          </button>
          <button :class="{ active: filterLegend === 'non-legend' }" @click="setLegend('non-legend')">
            {{ filterLegend === 'non-legend' ? '🎵 非传说' : '🎵 非传说' }}
          </button>
          <span class="lib-count">{{ filteredLibrary.length }} 首</span>
        </div>
        <div class="lib-list">
          <div v-for="s in filteredLibrary" :key="s.name" class="lib-item">
            <span class="lib-cat" :class="s.category">
              {{ { myth: '👑', legend: '⭐', hall: '🏠', 'sub-hall': '' }[s.category] || '' }}
            </span>
            <span class="lib-name">{{ s.name }}</span>
            <span class="lib-year">{{ s.year }}</span>
            <button class="lib-add" @click="addSong(s.name)" :disabled="pool.some(p => p.text === s.name)">＋</button>
          </div>
        </div>
      </div>

      <!-- ═══ 当前对战池 ═══ -->
      <div v-if="tab === 'pool'" class="pool-section">
        <div class="pool-toolbar">
          <button class="accent" @click="emit('reroll')">🎰 从曲库重抽</button>
          <button @click="emit('importLegend')">⭐ 传说曲导入</button>
          <button @click="emit('shuffle')">🎲 打乱顺序</button>
          <button @click="emit('add')">＋ 自定义</button>
          <button @click="emit('clear')">🗑️ 清空</button>
          <button @click="doExport">💾 导出</button>
          <button @click="showImport = !showImport">📥 导入</button>
          <button class="accent" @click="emit('save')">✓ 应用并重置</button>
        </div>

        <!-- 导出编码区 -->
        <div v-if="showExport" class="code-block">
          <textarea readonly :value="exportCode" rows="3" @click="$event.target.select()"></textarea>
          <div class="code-actions">
            <button @click="copyExport">📋 复制编码</button>
            <button @click="showExport = false">关闭</button>
          </div>
        </div>

        <!-- 导入区 -->
        <div v-if="showImport" class="code-block">
          <textarea v-model="importText" rows="3" placeholder="粘贴 base64 编码或 JSON…"></textarea>
          <div class="code-actions">
            <button class="accent" @click="doImport">📥 导入</button>
            <button @click="triggerImport">📁 从文件</button>
            <button @click="showImport = false">关闭</button>
          </div>
        </div>
        <input type="file" ref="fileInput" accept=".json,.txt" style="display:none" @change="handleFileImport" />
        <p class="pool-hint">📌 图钉 = 重抽时保留 · 点击歌曲名旁的 📍 固定</p>
        <div class="pool-list">
          <div v-for="(item, i) in pool" :key="i" class="pool-item" :class="{ fixed: item.pinned }">
            <span class="idx">{{ i + 1 }}</span>
            <span class="pin" :class="{ on: item.pinned }" @click="emit('togglePin', i)" :title="item.pinned ? '取消固定' : '固定'">
              {{ item.pinned ? '📌' : '📍' }}
            </span>
            <input v-model="item.text" />
            <span class="del" @click="emit('remove', i)" title="删除">✕</span>
          </div>
        </div>
      </div>

      <div class="pool-close"><button @click="emit('close')">关闭</button></div>
    </div>
  </div>
</template>

<style scoped>
/* ── overlay & card ── */
.pool-overlay {
  position: fixed; inset: 0; background: rgba(30,25,45,0.45);
  display: flex; align-items: center; justify-content: center;
  z-index: 300; backdrop-filter: blur(5px);
}
.pool-card {
  background: var(--surface); border-radius: 20px;
  padding: 0; max-width: 680px; width: 95%;
  max-height: 85vh; display: flex; flex-direction: column;
  box-shadow: 0 24px 72px rgba(30,25,45,0.30);
  overflow: hidden;
}

/* ── header ── */
.pool-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px 12px; border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.pool-header h3 { font-size: 16px; color: var(--accent); }
.tabs { display: flex; gap: 4px; }
.tabs button {
  font-family: inherit; font-size: 11px; padding: 5px 12px;
  border-radius: 14px; border: 1px solid var(--border);
  background: var(--surface); color: var(--muted); cursor: pointer;
  transition: all 0.15s;
}
.tabs button.on { background: var(--accent); color: #fff; border-color: var(--accent); }

/* ── library section ── */
.lib-section { flex: 1; display: flex; flex-direction: column; overflow: hidden; padding: 10px 20px 0; }
.lib-filters { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; flex-shrink: 0; }
.lib-filters select {
  font-family: inherit; font-size: 12px; padding: 5px 10px;
  border-radius: 8px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); outline: none;
}
.lib-filters button {
  font-family: inherit; font-size: 11px; padding: 5px 12px;
  border-radius: 8px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); cursor: pointer;
}
.lib-filters button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
.lib-count { font-size: 11px; color: var(--muted); }

.lib-list {
  flex: 1; overflow-y: auto; display: flex; flex-direction: column;
  gap: 2px; padding-bottom: 8px;
}
.lib-item {
  display: flex; align-items: center; gap: 6px;
  padding: 4px 8px; border-radius: 6px; transition: background 0.1s;
}
.lib-item:hover { background: #faf9fd; }
.lib-cat { font-size: 11px; width: 18px; text-align: center; flex-shrink: 0; }
.lib-name { flex: 1; font-size: 12px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lib-year { font-size: 10px; color: var(--muted); min-width: 32px; text-align: right; }
.lib-add {
  font-size: 14px; width: 24px; height: 24px; border-radius: 50%;
  border: 1px solid var(--border); background: var(--surface);
  color: var(--accent); cursor: pointer; display: flex; align-items: center;
  justify-content: center; transition: all 0.15s; flex-shrink: 0;
}
.lib-add:hover { background: var(--accent); color: #fff; }
.lib-add:disabled { opacity: 0.25; cursor: not-allowed; }

/* ── pool section ── */
.pool-section { flex: 1; display: flex; flex-direction: column; overflow: hidden; padding: 10px 20px 0; }
.pool-toolbar { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; flex-shrink: 0; }
.pool-toolbar button {
  font-family: inherit; font-size: 11px; padding: 5px 12px;
  border-radius: 14px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); cursor: pointer; transition: all 0.15s;
}
.pool-toolbar button:hover { border-color: var(--accent); color: var(--accent); }
.pool-toolbar button.accent { background: var(--accent); color: #fff; border-color: var(--accent); }
.pool-hint { font-size: 10px; color: var(--muted); margin-bottom: 6px; }

/* ── code block ── */
.code-block {
  margin-bottom: 8px; flex-shrink: 0;
}
.code-block textarea {
  width: 100%; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 10px;
  padding: 8px; border-radius: 8px; border: 1px solid var(--border);
  background: #faf9fd; color: var(--ink); resize: vertical; outline: none;
  word-break: break-all;
}
.code-actions { display: flex; gap: 6px; margin-top: 6px; }
.code-actions button {
  font-family: inherit; font-size: 11px; padding: 4px 12px;
  border-radius: 12px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); cursor: pointer;
}
.code-actions button.accent { background: var(--accent); color: #fff; border-color: var(--accent); }

.pool-list {
  flex: 1; overflow-y: auto;
  display: grid; grid-template-columns: repeat(2, 1fr);
  gap: 4px; align-content: start; padding-bottom: 8px;
}
.pool-item {
  display: flex; align-items: center; gap: 4px;
  background: #faf9fd; border-radius: 7px; padding: 4px 6px;
  border: 1px solid transparent; transition: all 0.15s;
}
.pool-item:hover { border-color: var(--border); }
.pool-item .idx { font-size: 9px; color: var(--muted); min-width: 16px; text-align: right; }
.pool-item input {
  flex: 1; font-family: inherit; font-size: 11px; padding: 2px 4px;
  border-radius: 4px; border: 1px solid transparent; background: transparent;
  color: var(--ink); outline: none; min-width: 0;
}
.pool-item input:hover { border-color: var(--border); }
.pool-item input:focus { border-color: var(--accent); background: #fff; }
.pool-item .del { font-size: 12px; color: #ccc; cursor: pointer; padding: 0 3px; line-height: 1; transition: color 0.15s; }
.pool-item .del:hover { color: var(--warm); }
.pool-item .pin { font-size: 11px; cursor: pointer; padding: 0 1px; opacity: 0.35; transition: opacity 0.15s; }
.pool-item .pin:hover { opacity: 0.7; }
.pool-item .pin.on { opacity: 1; }
.pool-item.fixed { border-color: var(--accent); background: #f7f4fd; }

.pool-close { text-align: center; padding: 12px 20px 16px; border-top: 1px solid var(--border); flex-shrink: 0; }
.pool-close button {
  font-family: inherit; font-size: 13px; padding: 6px 24px;
  border-radius: 18px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); cursor: pointer;
}

/* ── mobile ── */
@media (max-width: 600px) {
  .pool-overlay { align-items: flex-end; }
  .pool-card {
    max-height: 92vh; border-radius: 18px 18px 0 0;
    max-width: 100%; width: 100%;
  }
  .pool-header {
    padding: 14px 12px 10px; flex-wrap: wrap; gap: 8px;
  }
  .pool-header h3 { font-size: 16px; }
  .tabs { gap: 6px; }
  .tabs button { font-size: 13px; padding: 7px 16px; border-radius: 16px; }
  .lib-section, .pool-section { padding: 10px 10px 0; }
  .pool-toolbar { gap: 6px; }
  .pool-toolbar button { font-size: 13px; padding: 8px 14px; border-radius: 16px; }
  .pool-hint { font-size: 12px; }
  .pool-list { grid-template-columns: 1fr; gap: 6px; }
  .pool-item { padding: 8px 10px; border-radius: 8px; }
  .pool-item .idx { font-size: 12px; min-width: 20px; }
  .pool-item input { font-size: 14px; padding: 4px 6px; }
  .pool-item .pin { font-size: 16px; padding: 2px 4px; }
  .pool-item .del { font-size: 18px; padding: 2px 6px; }
  .lib-filters { gap: 6px; margin-bottom: 10px; }
  .lib-filters select { font-size: 13px; padding: 7px 12px; }
  .lib-filters button { font-size: 13px; padding: 7px 14px; }
  .lib-count { font-size: 12px; }
  .lib-item { padding: 8px 8px; }
  .lib-cat { font-size: 14px; width: 22px; }
  .lib-name { font-size: 14px; }
  .lib-year { font-size: 12px; }
  .lib-add {
    font-size: 18px; width: 32px; height: 32px;
  }
  .pool-close { padding: 12px 16px 18px; }
  .pool-close button { font-size: 14px; padding: 8px 28px; }
  .code-block textarea { font-size: 12px; }
  .code-actions button { font-size: 12px; padding: 6px 14px; }
}
</style>
