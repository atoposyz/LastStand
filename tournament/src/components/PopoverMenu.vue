<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({ popover: Object })
const emit = defineEmits(['pick', 'custom', 'close'])

const customText = ref('')
const inputEl = ref(null)

watch(() => props.popover.show, (v) => {
  if (v) { customText.value = ''; nextTick(() => inputEl.value?.focus()) }
})

function submitCustom() {
  if (!customText.value.trim()) return
  emit('custom', customText.value)
}
</script>

<template>
  <div
    v-if="popover.show"
    class="popover"
    :style="{ left: popover.x + 'px', top: popover.y + 'px' }"
    @click.stop
  >
    <div class="pop-title">选择晋级者</div>
    <div class="pop-options">
      <button
        v-for="(opt, i) in popover.options" :key="i"
        class="pop-opt" @click="emit('pick', opt)"
      >
        <span class="opt-label">{{ i === 0 ? 'A' : 'B' }}</span>{{ opt }}
      </button>
      <div class="pop-divider">或自定义</div>
      <div class="pop-input-row">
        <input ref="inputEl" v-model="customText" placeholder="输入名称…" @keydown.enter="submitCustom" />
        <button @click="submitCustom">确定</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.popover {
  position: fixed; z-index: 500; background: var(--surface);
  border-radius: 14px; box-shadow: 0 16px 48px rgba(30,25,45,0.22);
  border: 1px solid var(--border); padding: 14px; min-width: 180px;
  animation: popIn 0.18s ease;
}
@keyframes popIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
.pop-title { font-size: 11px; color: var(--muted); letter-spacing: 1px; margin-bottom: 10px; text-align: center; }
.pop-options { display: flex; flex-direction: column; gap: 6px; }
.pop-opt {
  font-family: inherit; font-size: 13px; padding: 8px 14px;
  border-radius: 8px; border: 1px solid var(--border);
  background: #faf9fd; color: var(--ink); cursor: pointer;
  transition: all 0.15s; text-align: left;
}
.pop-opt:hover { border-color: var(--accent); background: var(--hover); }
.pop-opt .opt-label { font-size: 10px; color: var(--muted); margin-right: 6px; }
.pop-divider {
  display: flex; align-items: center; gap: 8px; margin: 4px 0;
  font-size: 10px; color: var(--muted);
}
.pop-divider::before, .pop-divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
.pop-input-row { display: flex; gap: 6px; margin-top: 2px; }
.pop-input-row input {
  flex: 1; font-family: inherit; font-size: 12px; padding: 7px 10px;
  border-radius: 8px; border: 1px solid var(--border);
  background: #faf9fd; color: var(--ink); outline: none;
}
.pop-input-row input:focus { border-color: var(--accent); }
.pop-input-row button {
  font-family: inherit; font-size: 11px; padding: 7px 12px;
  border-radius: 8px; border: none; background: var(--accent);
  color: #fff; cursor: pointer; white-space: nowrap;
}

@media (max-width: 480px) {
  .popover { min-width: 160px; padding: 10px; border-radius: 10px; }
  .pop-title { font-size: 10px; }
  .pop-opt { font-size: 12px; padding: 6px 10px; }
  .pop-input-row input { font-size: 11px; padding: 5px 8px; }
}
</style>
