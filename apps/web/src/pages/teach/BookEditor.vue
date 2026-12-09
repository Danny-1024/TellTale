<script setup lang="ts">
import type { StoryBook } from '@telltale/contracts';
const draft = defineModel<StoryBook>({ required: true });
</script>
<template>
  <section class="stack">
    <div class="twin">
      <label>中文标题<input v-model="draft.titleZh" /></label
      ><label>English title<input v-model="draft.title" lang="en" /></label>
    </div>
    <div v-for="(line, i) in draft.lines" :key="i" class="stack rule">
      <label>第 {{ i + 1 }} 句 · 英文<input v-model="line.en" lang="en" /></label>
      <label>中文<input v-model="line.zh" /></label>
    </div>
    <div class="flex">
      <button :disabled="draft.lines.length >= 5" @click="draft.lines.push({ en: '', zh: '' })">
        加一句
      </button>
      <button :disabled="draft.lines.length <= 3" @click="draft.lines.pop()">删末句</button>
    </div>
    <details>
      <summary>词卡与原句 · 点开编辑</summary>
      <div v-for="(w, i) in draft.words" :key="i" class="rule stack">
        <div class="twin">
          <label>单词 {{ i + 1 }}<input v-model="w.en" @change="draft.focus = []" /></label>
          <label>本课词义<input v-model="w.zh" /></label>
        </div>
        <label>例句<input v-model="w.example" /></label>
        <label
          >来自<select v-model.number="w.line">
            <option v-for="(_, j) in draft.lines" :key="j" :value="j">第 {{ j + 1 }} 句</option>
          </select></label
        >
      </div>
    </details>
    <fieldset>
      <legend>选择 2–3 个课堂重点词</legend>
      <label v-for="(w, i) in draft.words" :key="i" class="option"
        ><input
          v-model="draft.focus"
          type="checkbox"
          :value="w.en"
          :disabled="draft.focus.length >= 3 && !draft.focus.includes(w.en)"
        />{{ w.en }} · {{ w.zh }}</label
      >
    </fieldset>
    <div v-if="draft.culture" class="stack hint">
      <label>文化卡名称<input v-model="draft.culture.name" /></label>
      <label>说明<textarea v-model="draft.culture.description" /></label>
      <label>核实来源<input v-model="draft.culture.source" /></label>
      <button @click="delete draft.culture">无法核实，移除文化卡</button>
    </div>
    <button v-else @click="draft.culture = { name: '', description: '', source: '' }">
      添加文化卡
    </button>
  </section>
</template>
