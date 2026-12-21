<script setup lang="ts">
import { computed } from 'vue';
import type { Analysis } from '@telltale/contracts';
import { UiBadge, UiCard } from '../../../ui';

const { report } = defineProps<{ report: Analysis }>();
const learning = computed(() => report.learning);
const stages = [
  ['pre', '课前'],
  ['post', '课后'],
  ['delayed', '复测'],
] as const;
const pairLabels = [
  ['immediate', '即时变化'],
  ['delayed', '延迟变化'],
] as const;

const printNumber = (n: number) => String(Number(n.toFixed(2)));
function words(n: number | null) {
  return n === null ? '无可用数据' : (n > 0 ? '+' : '') + printNumber(n) + ' 词';
}
function percent(n: number, d: number) {
  return d ? printNumber((n / d) * 100) + '%' : '无可用数据';
}
</script>

<template>
  <section aria-label="活动与学习统计" class="space-y-5 tabular-nums">
    <UiCard variant="default" padding="lg" as="article" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-serif text-xl font-bold text-ink">参与与投入</h2>
        <UiBadge tone="mint" dot>
          {{ report.activities }} 场活动 · {{ report.sessions }} 个小组课次
        </UiBadge>
      </div>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="rounded-2xl bg-mint/70 p-4">
          <span class="text-xs text-ink-muted">参与人次</span>
          <strong class="mt-1 block font-serif text-2xl font-bold text-forest">
            {{ report.visits }}
          </strong>
          <small class="text-[11px] text-ink-muted">含未编号 {{ report.anonymous }} 人次</small>
        </div>
        <div class="rounded-2xl bg-mint/70 p-4">
          <span class="text-xs text-ink-muted">去重参与人数</span>
          <strong class="mt-1 block font-serif text-2xl font-bold text-forest">
            {{ report.participants }}
          </strong>
          <small class="text-[11px] text-ink-muted">仅计有效学习编号</small>
        </div>
        <div class="rounded-2xl bg-mint/70 p-4">
          <span class="text-xs text-ink-muted">重复参与率</span>
          <strong class="mt-1 block font-serif text-2xl font-bold text-forest">
            {{ percent(report.repeaters, report.participants) }}
          </strong>
          <small class="text-[11px] text-ink-muted">
            {{ report.repeaters }} / {{ report.participants }} 人
          </small>
        </div>
        <div class="rounded-2xl bg-mint/70 p-4">
          <span class="text-xs text-ink-muted">服务分钟</span>
          <strong class="mt-1 block font-serif text-2xl font-bold text-forest">
            {{ printNumber(report.serviceMinutes) }}
          </strong>
          <small class="text-[11px] text-ink-muted">共 {{ report.volunteers }} 位授课者</small>
        </div>
      </div>
      <div class="flex flex-wrap gap-4 text-xs font-semibold text-ink-muted">
        <span>新故事 {{ report.stories }} 个</span>
        <span>绘本 {{ report.works }} 件</span>
        <span>提前结束 {{ report.early }} 课次</span>
      </div>
    </UiCard>

    <UiCard variant="default" padding="lg" as="article" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-serif text-xl font-bold text-ink">五词独立测评</h2>
        <UiBadge tone="warm" dot>
          {{ learning.subjects }} 人 · {{ learning.samples }} 份原课记录
        </UiBadge>
      </div>

      <div v-if="learning.samples" class="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div
          v-for="[key, title] in pairLabels"
          :key="key"
          class="space-y-1 rounded-2xl bg-terracotta-soft p-4"
        >
          <span class="text-xs text-ink-muted">{{ title }}</span>
          <strong class="block font-serif text-2xl font-bold text-terracotta-deep">
            {{ words(learning[key].mean) }}
          </strong>
          <p class="text-xs text-ink-muted">
            {{ learning[key].pairs }} 份配对 · {{ learning[key].people }} 人 · 按人平均
            {{ words(learning[key].perPerson) }}
          </p>
        </div>
        <div class="space-y-1 rounded-2xl bg-terracotta-soft p-4">
          <span class="text-xs text-ink-muted">词汇保持率</span>
          <strong class="block font-serif text-2xl font-bold text-terracotta-deep">
            {{
              learning.retention.denominator
                ? percent(learning.retention.numerator, learning.retention.denominator)
                : '不适用'
            }}
          </strong>
          <p class="text-xs text-ink-muted">
            复测仍对 {{ learning.retention.numerator }} / {{ learning.retention.denominator }} 词项
          </p>
        </div>
      </div>

      <p v-else class="rounded-xl bg-mint/60 p-4 text-sm text-ink-muted">
        无可用数据。需要在原课记录中录入独立作答，小组练习仅用于参与观察。
      </p>

      <template v-if="learning.samples">
        <h3 class="pt-1 text-sm font-bold text-ink">各阶段完成率</h3>
        <div class="space-y-2.5">
          <div
            v-for="[key, title] in stages"
            :key="key"
            class="grid grid-cols-[3rem_1fr_5rem] items-center gap-3 text-xs sm:grid-cols-[3rem_1fr_5rem_auto]"
          >
            <span class="font-semibold text-ink">{{ title }}</span>
            <progress
              :aria-label="title + '完成率'"
              :value="learning.completion[key].complete"
              :max="learning.completion[key].expected || 1"
              class="h-2.5 w-full accent-forest"
            />
            <strong class="text-right text-ink">
              {{ percent(learning.completion[key].complete, learning.completion[key].expected) }}
            </strong>
            <small class="col-span-3 text-ink-muted sm:col-span-1">
              {{ learning.completion[key].complete }} / {{ learning.completion[key].expected }} ·
              辅助 {{ learning.completion[key].assisted }} · 缺测
              {{ learning.completion[key].missing }}
            </small>
          </div>
        </div>

        <details class="rounded-xl border border-border bg-paper p-3.5 text-xs">
          <summary class="cursor-pointer font-bold text-ink">
            按课型、主讲角色和上课次序查看
          </summary>
          <div class="mt-3 overflow-x-auto" tabindex="0" role="region" aria-label="分组比较">
            <table class="w-full border-collapse whitespace-nowrap text-right">
              <thead class="bg-mint/70 text-ink">
                <tr>
                  <th scope="col" class="px-3 py-2 text-left">分类</th>
                  <th scope="col" class="px-3 py-2">人 / 份</th>
                  <th scope="col" class="px-3 py-2">即时配对</th>
                  <th scope="col" class="px-3 py-2">平均变化</th>
                  <th scope="col" class="px-3 py-2">复测配对</th>
                  <th scope="col" class="px-3 py-2">平均变化</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="group in report.groups" :key="group.label">
                  <th scope="row" class="px-3 py-2 text-left font-semibold text-ink">
                    {{ group.label }}
                  </th>
                  <td class="px-3 py-2">{{ group.subjects }} / {{ group.samples }}</td>
                  <td class="px-3 py-2">{{ group.immediate.pairs }}</td>
                  <td class="px-3 py-2">{{ words(group.immediate.mean) }}</td>
                  <td class="px-3 py-2">{{ group.delayed.pairs }}</td>
                  <td class="px-3 py-2">{{ words(group.delayed.mean) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
      </template>
    </UiCard>

    <UiCard variant="default" padding="lg" as="article" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-serif text-xl font-bold text-ink">小组观察</h2>
        <UiBadge tone="neutral">按课次记录</UiBadge>
      </div>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          v-for="item in report.observations"
          :key="item.label"
          class="rounded-2xl bg-surface-subtle p-4"
        >
          <span class="text-xs text-ink-muted">{{ item.label }}</span>
          <strong class="mt-1 block font-serif text-2xl font-bold text-forest">
            {{ percent(item.numerator, item.denominator) }}
          </strong>
          <p class="text-[11px] text-ink-muted">
            是 {{ item.numerator }} / 有效 {{ item.denominator }} · 未观察 {{ item.unknown }} ·
            不愿答
            {{ item.declined }}
          </p>
        </div>
      </div>
    </UiCard>
  </section>
</template>
