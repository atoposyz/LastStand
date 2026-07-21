<script setup>
const props = defineProps({
  rounds: Array,
  roundLabels: Array,
  editing: Object,
  slotClass: Function,
})
const emit = defineEmits(['clickSlot', 'endEdit', 'closePopover'])

const ROWS = 64
const ROW_H = 40  // 每行高度(px)，桌面端

function rowSpanVal(col) { return 2 ** col }
function slotIdx(row, col) { return Math.floor(row / rowSpanVal(col)) }
function cellStarts(row, col) { return row % rowSpanVal(col) === 0 }

// 7 列数据 + 6 列连接线 = 13 列
const N_COLS = 7
const N_CONN = N_COLS - 1
const TOTAL_COLS = N_COLS + N_CONN

// 列宽
const DATA_W = [124, 130, 136, 144, 152, 162, 178]
const CONN_W = 20
// 逐列递增字号
const FONT_SIZES = [12, 13, 14, 15, 16, 18, 20]

// 列定义：[{ type: 'conn'|'data', colIdx, width }]
const gridCols = []
for (let c = 0; c < N_COLS; c++) {
  if (c > 0) gridCols.push({ type: 'conn', idx: c - 1, w: CONN_W })
  gridCols.push({ type: 'data', idx: c, w: DATA_W[c] })
}

const gridTemplateColumns = gridCols.map(c => c.w + 'px').join(' ')

// 预计算所有格子
const cells = []
for (let ci = 0; ci < N_COLS; ci++) {
  const span = rowSpanVal(ci)
  for (let si = 0; si < props.rounds[ci].length; si++) {
    const row = si * span  // 0-indexed starting row
    cells.push({
      ri: ci, si, row, span,
      slot: props.rounds[ci][si],
      fontSize: FONT_SIZES[ci],
      gridRow: `${row + 1} / span ${span}`,
      gridCol: `${(ci > 0 ? ci * 2 : ci) + 1}`,
    })
  }
}

function connMerge(row, ci) {
  // ci = connector index (0 = between round 0-1, etc.)
  return row % rowSpanVal(ci + 1) === 0
}
</script>

<template>
  <div class="scroll-wrap" @click="emit('closePopover')">
    <!-- 表头 -->
    <div class="grid-head" :style="{ gridTemplateColumns }">
      <template v-for="(gc, i) in gridCols" :key="'h'+i">
        <div v-if="gc.type === 'conn'" class="conn-head"></div>
        <div v-else class="round-head"><span>{{ roundLabels[gc.idx] }}</span></div>
      </template>
    </div>

    <!-- 格子区 -->
    <div class="grid-bracket" :style="{ gridTemplateColumns, gridTemplateRows: `repeat(${ROWS}, ${ROW_H}px)` }">
      <!-- 连接线 -->
      <template v-for="ci in N_CONN" :key="'conn'+ci">
        <div
          v-for="row in ROWS" :key="'c'+ci+'r'+row"
          class="conn-cell"
          :class="{ merge: connMerge(row - 1, ci - 1) }"
          :style="{ gridRow: row, gridColumn: ci * 2 }"
        >
          <div class="conn-inner"></div>
        </div>
      </template>

      <!-- 数据格 -->
      <div
        v-for="cell in cells" :key="'d'+cell.ri+'-'+cell.si"
        class="slot-cell"
        :style="{ gridRow: cell.gridRow, gridColumn: cell.gridCol }"
      >
        <div
          class="slot"
          :class="slotClass(cell.slot, cell.ri)"
          :style="{ fontSize: cell.fontSize + 'px' }"
          @click.stop="emit('clickSlot', cell.slot, cell.ri, $event)"
        >
          <input
            v-if="editing === cell.slot"
            :value="cell.slot.text"
            @input="cell.slot.text = $event.target.value"
            @blur="emit('endEdit')"
            @keydown.enter="emit('endEdit')"
            @keydown.esc="emit('endEdit')"
            @click.stop
            autofocus
          />
          <span v-else class="text" :class="{ ghost: cell.slot.text === '?' }">
            {{ cell.slot.text === '?' ? '' : cell.slot.text }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.scroll-wrap { overflow-x: auto; padding: 16px 20px 36px; }

/* ── 表头 Grid ── */
.grid-head {
  display: grid; margin: 0 auto; width: max-content;
}
.round-head {
  text-align: center; padding-bottom: 6px;
}
.round-head span { font-size: 10px; font-weight: 600; color: var(--muted); letter-spacing: 1px; }
.conn-head { width: 20px; }

/* ── 主体 Grid ── */
.grid-bracket {
  display: grid; margin: 0 auto; width: max-content;
}

/* ── 连接线 ── */
.conn-cell {
  position: relative; display: flex; align-items: center; justify-content: center;
}
.conn-inner { width: 100%; height: 100%; position: relative; }
.conn-inner::before {
  content: ''; position: absolute; left: 0; right: 0; top: 50%;
  height: 1px; background: #d8d2e8;
}
.conn-cell.merge .conn-inner::after {
  content: ''; position: absolute; left: 50%; top: 50%; bottom: 0;
  width: 1px; background: #d8d2e8;
}
.conn-cell.merge .conn-inner::before {
  left: calc(50% - 4px); right: auto; width: 8px; height: 8px;
  border-radius: 50%; background: #fff; border: 1.5px solid var(--accent);
  top: 50%; transform: translateY(-50%);
}

/* ── 数据格 ── */
.slot-cell { padding: 2px 3px; }
.slot {
  background: var(--surface); border: 1.5px solid var(--border); border-radius: 6px;
  cursor: pointer; transition: all 0.2s ease;
  display: flex; align-items: center; justify-content: center;
  text-align: center; word-break: break-word;
  overflow: hidden; box-shadow: var(--shadow);
  height: 100%;
}
.slot:hover { border-color: #c4bce0; box-shadow: 0 3px 14px rgba(108,91,158,0.10); }
.slot.empty { border-style: dashed; background: #faf9fd; }
.slot.empty:hover { border-color: var(--accent); background: var(--hover); }
.slot.popper { border-color: var(--accent) !important; box-shadow: 0 0 0 3px rgba(108,91,158,0.22) !important; z-index: 10; }
.slot.editing { border-color: var(--accent) !important; box-shadow: 0 0 0 3px rgba(108,91,158,0.25) !important; z-index: 10; }

.slot input {
  width: 100%; height: 100%; border: none; outline: none;
  background: #efeaf9; color: var(--ink); text-align: center;
  font-family: inherit; font-size: inherit; padding: 2px 4px;
  border-radius: 4px; caret-color: var(--accent);
}
.slot .text {
  padding: 2px 4px; line-height: 1.3;
  color: var(--ink); user-select: none; pointer-events: none;
  overflow: hidden; word-break: break-word;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
  max-width: 100%;
}
.slot .text.ghost { color: #d0cce0; }

/* 冠军 */
.slot.champion {
  border: 2px solid var(--accent) !important;
  background: linear-gradient(135deg, #f8f5ff, #fef5f5) !important;
  box-shadow: 0 6px 30px rgba(108,91,158,0.14);
}
.slot.champion .text { font-weight: 700; color: var(--accent); }
.slot-cell:has(.champion)::before {
  content: '👑'; position: absolute; top: -2px; left: 50%;
  transform: translateX(-50%); font-size: 16px; z-index: 5;
}

/* ── 移动端 ── */
@media (max-width: 768px) {
  .scroll-wrap { padding: 8px 6px 20px; }
  .grid-bracket { grid-template-rows: repeat(64, 26px) !important; }
  /* 重新定义列宽 */
  .grid-head, .grid-bracket {
    grid-template-columns: 70px 10px 74px 10px 78px 10px 82px 10px 88px 10px 96px 10px 106px !important;
  }
  .slot { border-radius: 4px; }
  .slot .text { font-size: 80% !important; }
  .slot input { font-size: 80% !important; }
  .round-head span { font-size: 8px; }
  .conn-cell.merge .conn-inner::before { left: calc(50% - 2px); width: 5px; height: 5px; }
}

@media (max-width: 400px) {
  .grid-head, .grid-bracket {
    grid-template-columns: 60px 8px 63px 8px 66px 8px 70px 8px 74px 8px 80px 8px 88px !important;
  }
  .grid-bracket { grid-template-rows: repeat(64, 22px) !important; }
  .slot { border-radius: 3px; }
  .slot .text { font-size: 65% !important; }
  .slot input { font-size: 65% !important; }
}
</style>
