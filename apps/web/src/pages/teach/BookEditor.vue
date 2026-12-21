<script setup lang="ts">
import type { StoryBook } from '@telltale/contracts';
import { UiButton, UiField } from '../../ui';

const draft = defineModel<StoryBook>({ required: true });
</script>

<template>
  <section class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <UiField label="中文标题">
        <input
          v-model="draft.titleZh"
          class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        />
      </UiField>
      <UiField label="English title">
        <input
          v-model="draft.title"
          lang="en"
          class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        />
      </UiField>
    </div>

    <div
      v-for="(line, i) in draft.lines"
      :key="i"
      class="space-y-2 rounded-xl border border-border bg-paper p-3.5"
    >
      <UiField :label="`第 ${i + 1} 句 · 英文`">
        <input
          v-model="line.en"
          lang="en"
          class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        />
      </UiField>
      <UiField label="中文">
        <input
          v-model="line.zh"
          class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        />
      </UiField>
    </div>

    <div class="flex flex-wrap gap-2">
      <UiButton
        variant="secondary"
        size="sm"
        :disabled="draft.lines.length >= 5"
        @click="draft.lines.push({ en: '', zh: '' })"
      >
        加一句
      </UiButton>
      <UiButton
        variant="ghost"
        size="sm"
        :disabled="draft.lines.length <= 3"
        @click="draft.lines.pop()"
      >
        删末句
      </UiButton>
    </div>

    <details class="rounded-xl border border-border bg-paper p-3.5">
      <summary class="cursor-pointer text-sm font-bold text-ink">词卡与原句 · 点开编辑</summary>
      <div class="mt-3 space-y-3">
        <div
          v-for="(w, i) in draft.words"
          :key="i"
          class="space-y-2 border-t border-border pt-3 first:border-t-0 first:pt-0"
        >
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <UiField :label="`单词 ${i + 1}`">
              <input
                v-model="w.en"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                @change="draft.focus = []"
              />
            </UiField>
            <UiField label="本课词义">
              <input
                v-model="w.zh"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
          </div>
          <UiField label="例句">
            <input
              v-model="w.example"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="来自">
            <select
              v-model.number="w.line"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(_, j) in draft.lines" :key="j" :value="j">第 {{ j + 1 }} 句</option>
            </select>
          </UiField>
        </div>
      </div>
    </details>

    <fieldset class="space-y-2 rounded-xl border border-border bg-paper p-3.5">
      <legend class="px-1 text-xs font-bold text-ink-muted">选择 2–3 个课堂重点词</legend>
      <div class="flex flex-wrap gap-2">
        <label
          v-for="(w, i) in draft.words"
          :key="i"
          :class="[
            'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold',
            draft.focus.includes(w.en)
              ? 'border-forest bg-mint text-ink'
              : 'border-border bg-surface text-ink-muted',
          ]"
        >
          <input
            v-model="draft.focus"
            type="checkbox"
            :value="w.en"
            :disabled="draft.focus.length >= 3 && !draft.focus.includes(w.en)"
            class="h-3.5 w-3.5 accent-forest"
          />
          <span>{{ w.en }} · {{ w.zh }}</span>
        </label>
      </div>
    </fieldset>

    <div
      v-if="draft.culture"
      class="space-y-2.5 rounded-xl border border-terracotta/40 bg-terracotta-soft p-3.5"
    >
      <UiField label="文化卡名称">
        <input
          v-model="draft.culture.name"
          class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        />
      </UiField>
      <UiField label="说明">
        <textarea
          v-model="draft.culture.description"
          rows="2"
          class="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
        />
      </UiField>
      <UiField label="核实来源">
        <input
          v-model="draft.culture.source"
          class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
        />
      </UiField>
      <UiButton variant="danger" size="sm" @click="delete draft.culture">
        无法核实，移除文化卡
      </UiButton>
    </div>
    <UiButton
      v-else
      variant="ghost"
      size="sm"
      @click="draft.culture = { name: '', description: '', source: '' }"
    >
      添加文化卡（可选）
    </UiButton>
  </section>
</template>
