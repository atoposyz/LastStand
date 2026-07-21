<script setup>
defineProps({ battle: Object })
const emit = defineEmits(['pick', 'close'])
</script>

<template>
  <div class="battle-overlay" @click.self="emit('close')">
    <div class="battle-card">
      <div class="battle-round">{{ battle.roundLabel }}</div>
      <div class="battle-prompt">你更喜欢哪一首？</div>
      <div class="battle-choices">
        <div class="battle-choice" @click="emit('pick', 0)">
          <span class="label">A</span>
          <span class="name">{{ battle.left.text }}</span>
        </div>
        <div class="battle-choice" @click="emit('pick', 1)">
          <span class="label">B</span>
          <span class="name">{{ battle.right.text }}</span>
        </div>
      </div>
      <button class="battle-close" @click="emit('close')">返回总览</button>
    </div>
  </div>
</template>

<style scoped>
.battle-overlay {
  position: fixed; inset: 0; background: rgba(30,25,45,0.55);
  display: flex; align-items: center; justify-content: center;
  z-index: 200; backdrop-filter: blur(8px);
  animation: fadeIn 0.2s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.battle-card {
  background: var(--surface); border-radius: 24px;
  padding: 28px 36px 30px; text-align: center;
  max-width: 520px; width: 92%;
  box-shadow: 0 24px 64px rgba(30,25,45,0.28);
}
.battle-round { font-size: 11px; color: var(--muted); letter-spacing: 3px; margin-bottom: 4px; }
.battle-prompt { font-size: 16px; color: var(--ink); margin-bottom: 22px; font-weight: 600; }
.battle-choices { display: flex; gap: 14px; align-items: stretch; }
.battle-choice {
  flex: 1; background: #faf9fd; border: 2px solid var(--border);
  border-radius: 18px; padding: 30px 14px; cursor: pointer;
  transition: all 0.2s; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center;
  min-height: 100px; gap: 4px;
}
.battle-choice:hover {
  border-color: var(--accent); background: var(--hover);
  box-shadow: 0 8px 28px rgba(108,91,158,0.15); transform: translateY(-2px);
}
.battle-choice .label { font-size: 11px; color: var(--muted); font-weight: 400; letter-spacing: 1px; }
.battle-choice .name { font-size: 16px; font-weight: 600; color: var(--ink); word-break: break-word; }
.battle-close {
  margin-top: 20px; font-size: 12px; color: var(--muted);
  cursor: pointer; background: none; border: none; font-family: inherit;
}

@media (max-width: 480px) {
  .battle-card { padding: 20px 16px 22px; border-radius: 18px; }
  .battle-prompt { font-size: 14px; margin-bottom: 14px; }
  .battle-choices { flex-direction: column; gap: 10px; }
  .battle-choice { min-height: 64px; padding: 18px 14px; border-radius: 14px; }
  .battle-choice .name { font-size: 14px; }
  .battle-round { font-size: 10px; }
}
</style>
