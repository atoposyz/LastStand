<script setup>
const props = defineProps({ text: String, image: String })
const emit = defineEmits(['copy', 'save', 'close'])

function doSave() {
  if (!props.image) return
  const a = document.createElement('a')
  a.href = props.image
  a.download = '极限二选一_战绩_' + new Date().toISOString().slice(0, 10) + '.png'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
</script>

<template>
  <div class="modal-mask" @click.self="emit('close')">
    <div class="modal-card">
      <h3>📋 我的本命歌单战绩</h3>

      <div class="img-wrap" v-if="image">
        <img :src="image" alt="战绩截图" />
        <p class="img-hint">📱 长按图片保存 · 可双指放大查看</p>
      </div>
      <div v-else class="loading">正在生成截图…</div>

      <div class="btns">
        <button @click="emit('copy')">📋 复制文字</button>
        <button class="primary" @click="doSave">💾 保存图片</button>
        <button @click="emit('close')">关闭</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-mask {
  position: fixed; inset: 0; background: rgba(30,25,45,0.45);
  display: flex; align-items: center; justify-content: center;
  z-index: 300; backdrop-filter: blur(5px);
}
.modal-card {
  background: var(--surface); border-radius: 18px;
  padding: 20px 24px; max-width: 96vw; width: 900px;
  max-height: 92vh; overflow-y: auto;
  box-shadow: 0 20px 60px rgba(30,25,45,0.28); text-align: center;
}
.modal-card h3 { font-size: 16px; color: var(--accent); margin-bottom: 12px; }

.img-wrap { max-height: 55vh; border-radius: 8px; }
.img-wrap img {
  width: 100%; height: auto; max-height: 55vh; object-fit: contain;
  border-radius: 8px; box-shadow: var(--shadow-md);
  /* 允许长按保存 */
  -webkit-touch-callout: default;
  touch-action: auto;
}
.img-hint { font-size: 11px; color: var(--muted); margin-top: 6px; }
.loading { padding: 40px 0; color: var(--muted); font-size: 13px; }

.btns { margin-top: 14px; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
.btns button {
  font-family: inherit; font-size: 12px; padding: 7px 18px;
  border-radius: 18px; border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); cursor: pointer;
}
.btns button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }

@media (max-width: 480px) {
  .modal-card { width: 98vw; padding: 12px 8px; border-radius: 14px; }
  .modal-card h3 { font-size: 14px; }
  .img-wrap { max-height: 45vh; }
  .img-wrap img { max-height: 45vh; }
  .btns button { font-size: 11px; padding: 6px 14px; }
}
</style>
