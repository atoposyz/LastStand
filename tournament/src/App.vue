<script setup>
import { useTournament, ROUND_LABELS } from './tournament.js'
import BracketView from './components/BracketView.vue'
import BattleMode from './components/BattleMode.vue'
import PoolManager from './components/PoolManager.vue'
import PopoverMenu from './components/PopoverMenu.vue'
import ShareModal from './components/ShareModal.vue'

const {
  rounds, editing, toast,
  popover, battle,
  pool, poolOpen,
  shareOpen, shareText,
  allDone, progressPct, progressLabel,
  onSlotClick, closePopover, pickPopover, submitCustom,
  startEdit, endEdit,
  startBattle, pickBattle,
  poolShuffle, poolReroll, poolImportLegend, poolTogglePin, poolAdd, poolClear, poolAddFromLib, poolImport, poolRemove, poolSave,
  resetAll, openShare, doCopy, saveImage, shareImage,
  slotClass,
} = useTournament()
</script>

<template>
  <!-- Toast -->
  <div v-if="toast" class="toast">{{ toast }}</div>

  <!-- 各弹窗 -->
  <PopoverMenu :popover="popover" @pick="pickPopover" @custom="submitCustom" @close="closePopover" />
  <BattleMode v-if="battle.active" :battle="battle" @pick="pickBattle" @close="battle.active = false" />
  <PoolManager v-if="poolOpen" :pool="pool" @shuffle="poolShuffle" @reroll="poolReroll" @import-legend="poolImportLegend" @toggle-pin="poolTogglePin" @add="poolAdd" @clear="poolClear" @add-from-lib="poolAddFromLib" @import="poolImport" @remove="poolRemove" @save="poolSave" @close="poolOpen = false" />
  <ShareModal v-if="shareOpen" :text="shareText" :image="shareImage" @copy="doCopy" @save="saveImage" @close="shareOpen = false" />

  <!-- 头部 -->
  <header class="header">
    <h1>🎵 极限二选一</h1>
    <p class="sub">64 首歌，选出你唯一的热爱</p>
    <div class="toolbar">
      <button class="primary" :disabled="allDone" @click="startBattle">⚡ 对战模式</button>
      <button @click="poolOpen = true">🎯 对战池</button>
      <button @click="openShare">💌 分享战绩</button>
      <span class="sep"></span>
      <button @click="resetAll">🔄 重新来过</button>
    </div>
    <p class="hint">💡 点击虚线空格选择晋级者 · 单击格子编辑文字</p>
  </header>

  <!-- 进度 -->
  <div class="progress-wrap">
    <div class="progress-bar"><div class="progress-fill" :style="{ width: progressPct + '%' }"></div></div>
    <span class="progress-label">{{ progressLabel }}</span>
  </div>

  <!-- Bracket -->
  <BracketView
    :rounds="rounds"
    :round-labels="ROUND_LABELS"
    :editing="editing"
    :slot-class="slotClass"
    @click-slot="onSlotClick"
    @end-edit="endEdit"
    @close-popover="closePopover"
  />
</template>

<style>
/* ═══════════════════════════════════════
   全局样式
   ═══════════════════════════════════════ */
:root {
  --bg:       #f3f0f8;
  --surface:  #ffffff;
  --ink:      #2d2a38;
  --muted:    #9a94a8;
  --accent:   #6c5b9e;
  --warm:     #d4857b;
  --border:   #e4dfee;
  --hover:    #f7f4fd;
  --shadow:   0 2px 10px rgba(45,30,70,0.05);
  --shadow-md: 0 6px 24px rgba(45,30,70,0.10);
}

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', sans-serif;
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 18% 8%,  rgba(108,91,158,0.04) 0%, transparent 55%),
    radial-gradient(ellipse at 82% 92%, rgba(212,133,123,0.05) 0%, transparent 55%);
  min-height: 100vh;
  color: var(--ink);
  overflow-x: auto;
}

.header { text-align: center; padding: 40px 20px 0; }
.header h1 { font-size: 22px; font-weight: 700; color: var(--accent); letter-spacing: 5px; margin-bottom: 2px; }
.header .sub { font-size: 12.5px; color: var(--muted); }

.toolbar {
  display: flex; justify-content: center; align-items: center;
  gap: 10px; margin-top: 20px; flex-wrap: wrap;
}
.toolbar button {
  font-family: inherit; font-size: 13px; padding: 8px 20px;
  border-radius: 20px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink);
  cursor: pointer; transition: all 0.2s;
  box-shadow: var(--shadow);
  display: inline-flex; align-items: center; gap: 5px;
}
.toolbar button:hover { border-color: var(--accent); color: var(--accent); box-shadow: var(--shadow-md); }
.toolbar button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
.toolbar button.primary:hover { background: #5c4d8a; }
.toolbar button:disabled { opacity: 0.45; cursor: not-allowed; pointer-events: none; }
.toolbar .sep { width: 1px; height: 20px; background: var(--border); margin: 0 4px; }

.hint { text-align: center; font-size: 11px; color: var(--muted); margin-top: 10px; opacity: 0.8; }

.progress-wrap { max-width: 400px; margin: 14px auto 0; display: flex; align-items: center; gap: 10px; }
.progress-bar { flex: 1; height: 5px; background: var(--border); border-radius: 99px; overflow: hidden; }
.progress-fill {
  height: 100%; background: linear-gradient(90deg, var(--accent), var(--warm));
  border-radius: 99px; transition: width 0.4s ease;
}
.progress-label { font-size: 11px; color: var(--muted); white-space: nowrap; }

.toast {
  position: fixed; top: 24px; left: 50%; transform: translateX(-50%);
  background: var(--ink); color: #fff; padding: 10px 28px;
  border-radius: 24px; font-size: 13px; z-index: 400;
  animation: toastIn 2s ease forwards; pointer-events: none;
  max-width: 90vw; text-align: center;
}
@keyframes toastIn {
  0%   { opacity: 0; transform: translateX(-50%) translateY(-10px); }
  12%  { opacity: 1; transform: translateX(-50%) translateY(0); }
  75%  { opacity: 1; }
  100% { opacity: 0; }
}

/* ── 移动端 ── */
@media (max-width: 640px) {
  .header { padding: 24px 12px 0; }
  .header h1 { font-size: 18px; letter-spacing: 3px; }
  .header .sub { font-size: 11px; }
  .toolbar { gap: 6px; margin-top: 14px; }
  .toolbar button { font-size: 11px; padding: 7px 14px; border-radius: 16px; }
  .toolbar .sep { display: none; }
  .hint { font-size: 10px; margin-top: 8px; padding: 0 12px; }
  .progress-wrap { margin: 10px 12px 0; }
}
</style>
