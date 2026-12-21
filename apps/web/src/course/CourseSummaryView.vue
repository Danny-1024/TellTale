<script setup lang="ts">
import { wordResultLabels } from '@telltale/contracts';
import { UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import MistakeReviewList from './MistakeReviewList.vue';
import type { CourseContext } from './types';

const props = defineProps<{
  course: CourseContext;
  title: string;
  sourceLabel: string;
}>();

const {
  stage,
  session,
  busy,
  sampleOnly,
  lesson,
  bookUrl,
  reportUrl,
  adoptNextSuggestion,
  favoriteWords,
  dialog,
  makeReport,
  makeBook,
  downloadPreview,
  unlockAdult,
  move,
} = props.course;
</script>

<template>
  <div class="mx-auto w-full max-w-4xl space-y-5">
    <!-- Summary -->
    <template v-if="stage === 'summary' && session?.summary">
      <UiCard variant="accented" padding="lg" class="space-y-4">
        <UiBadge tone="warm" dot>{{ props.sourceLabel }}</UiBadge>
        <h1 data-title tabindex="-1" class="font-serif text-3xl font-bold text-ink">
          {{
            session.summary.reason === 'early' ? '今天先到这里，也很好。' : '你完成了今天的故事。'
          }}
        </h1>
        <p class="text-sm text-ink-muted">每一次阅读和尝试，都值得留下。</p>

        <div class="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          <div class="rounded-2xl border border-border bg-mint/60 p-4 text-center">
            <strong class="block font-serif text-3xl font-bold text-ink tabular-nums">
              {{ session.summary.sentences }}
            </strong>
            <span class="text-xs font-medium text-ink-muted">句故事已阅读</span>
          </div>
          <div class="rounded-2xl border border-border bg-mint/60 p-4 text-center">
            <strong class="block font-serif text-3xl font-bold text-ink tabular-nums">
              {{ session.summary.words }}
            </strong>
            <span class="text-xs font-medium text-ink-muted">张词卡已查看</span>
          </div>
          <div class="rounded-2xl border border-border bg-mint/60 p-4 text-center">
            <strong class="block font-serif text-3xl font-bold text-ink tabular-nums">
              {{ session.summary.completed }}
            </strong>
            <span class="text-xs font-medium text-ink-muted">项练习已完成</span>
          </div>
          <div class="rounded-2xl border border-border bg-surface-subtle p-4 text-center">
            <strong class="block font-serif text-3xl font-bold text-ink tabular-nums">
              {{ session.summary.skipped }}
            </strong>
            <span class="text-xs font-medium text-ink-muted">项练习先放一放</span>
          </div>
        </div>

        <div class="flex flex-wrap gap-3 pt-2">
          <UiButton variant="primary" size="lg" :disabled="busy" @click="makeBook">
            <UiIcon name="book" :size="18" />
            <span>生成故事书</span>
          </UiButton>
          <UiButton variant="secondary" size="lg" :disabled="busy" @click="makeReport">
            <UiIcon name="download" :size="18" />
            <span>生成本课报告 PNG</span>
          </UiButton>
        </div>
      </UiCard>

      <!-- Group summary for temporary classroom -->
      <UiCard
        v-if="session.requiresAdultCode"
        variant="default"
        padding="md"
        class="space-y-3"
        aria-label="小组课堂回顾"
      >
        <template v-if="session.groupSummary">
          <h2 class="text-base font-bold text-ink">本课匿名小组摘要</h2>
          <p class="text-sm text-ink-muted">
            {{
              session.groupSummary.participants
                ? '成人登记 ' + session.groupSummary.participants + ' 人参与'
                : '未登记参与人数'
            }}
            · {{ session.summary.reason === 'early' ? '提前结束' : '完成本课' }}。全组作答正确
            {{ session.groupSummary.correct }} 次，未答对
            {{ session.groupSummary.incorrect }} 次。使用提示
            {{ session.groupSummary.hints }} 次，成人陪伴
            {{ session.groupSummary.adultHelp }} 次，重听
            {{ session.groupSummary.replays }} 次，休息 {{ session.groupSummary.rests }} 次。
          </p>
          <p class="text-xs text-ink-muted">本课不记录个人表现。关闭后请清理共享设备的下载目录。</p>
        </template>
        <UiButton v-else variant="secondary" :disabled="busy" @click="unlockAdult">
          <UiIcon name="lock" :size="16" />
          <span>成人查看匿名小组摘要</span>
        </UiButton>
      </UiCard>

      <!-- Word-by-word results -->
      <section class="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="逐词练习报告">
        <UiCard
          v-for="result in session.summary.wordResults"
          :key="result.wordId"
          variant="default"
          padding="sm"
          as="article"
          class="space-y-2"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="font-display text-lg font-extrabold text-ink">
                <span lang="en">{{ result.word }}</span>
                <span class="ml-1.5 font-sans text-sm font-semibold text-ink-muted">
                  · {{ result.meaning }}
                </span>
              </h2>
              <p class="text-xs font-semibold text-forest">
                {{ wordResultLabels[result.status] }}
              </p>
            </div>
            <UiBadge :tone="result.isFocus ? 'warm' : 'neutral'">
              {{ result.isFocus ? '重点词' : '故事词' }}
            </UiBadge>
          </div>
          <p class="text-xs text-ink-muted">
            {{ result.sentenceViewed ? '已阅读原句' : '未记录原句阅读' }} ·
            {{ result.cardViewed ? '已查看词卡' : '未查看词卡' }}
          </p>
        </UiCard>
      </section>

      <!-- Favorites & Mistakes -->
      <details class="rounded-2xl border border-border bg-surface p-4">
        <summary class="cursor-pointer text-sm font-bold text-ink">
          本课收藏（{{ favoriteWords.length }}）
        </summary>
        <p v-if="!favoriteWords.length" class="mt-2 text-sm text-ink-muted">本课没有收藏词卡。</p>
        <ul v-else class="mt-2 flex flex-wrap gap-2 text-sm">
          <li
            v-for="item in favoriteWords"
            :key="item.id"
            class="rounded-full bg-mint px-3 py-1 font-semibold text-ink"
          >
            {{ item.word }} · {{ item.meaning }}
          </li>
        </ul>
      </details>

      <MistakeReviewList
        v-if="lesson"
        :exercises="lesson.exercises"
        :mistakes="session.mistakes ?? []"
      />

      <!-- Next lesson suggestion -->
      <UiCard v-if="!sampleOnly" variant="subtle" padding="md" class="space-y-3">
        <h2 class="text-base font-bold text-ink">下一课可以这样准备</h2>
        <p class="text-sm text-ink-muted">{{ session.summary.suggestion }}</p>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
          <input
            v-model="adoptNextSuggestion"
            type="checkbox"
            :disabled="busy"
            class="h-4 w-4 accent-forest"
          />
          <span>成人采用这条建议</span>
        </label>
        <UiButton
          variant="secondary"
          :disabled="busy || !adoptNextSuggestion"
          @click="dialog = 'next'"
        >
          按此设置准备下一课
        </UiButton>
      </UiCard>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p class="text-xs text-ink-muted">
          {{
            session.kind === 'family'
              ? '本课练习记录已保存到家庭档案。返回成人模式需要个人登录码。'
              : '本课记录只在当前课堂保留，请在结束前保存作品。'
          }}
        </p>
        <UiButton variant="danger" :disabled="busy" @click="dialog = 'close'">
          结束并清理本课
        </UiButton>
      </div>
    </template>

    <!-- Report PNG -->
    <UiCard
      v-else-if="stage === 'report' && reportUrl"
      variant="default"
      padding="lg"
      class="space-y-4"
    >
      <UiBadge tone="mint">成人保存 · 本课匿名练习</UiBadge>
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">本课练习报告</h1>
      <img
        :src="reportUrl"
        alt="包含本课重点词及真实逐词结果的练习报告预览"
        class="mx-auto h-auto w-full max-w-2xl rounded-2xl border border-border"
      />
      <div class="flex flex-wrap gap-3">
        <UiButton variant="primary" :disabled="busy" @click="downloadPreview('report')">
          <UiIcon name="download" :size="16" />
          <span>成人下载练习报告 PNG</span>
        </UiButton>
        <UiButton variant="secondary" :disabled="busy" @click="move('summary')">
          回到本课结果
        </UiButton>
      </div>
    </UiCard>

    <!-- Book PNG -->
    <UiCard
      v-else-if="stage === 'book' && bookUrl"
      variant="default"
      padding="lg"
      class="space-y-4"
    >
      <UiBadge tone="warm">我的故事书</UiBadge>
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">
        {{ lesson?.title }}
      </h1>
      <img
        :src="bookUrl"
        :alt="`${lesson?.title}的完整故事书预览`"
        class="mx-auto h-auto w-full max-w-2xl rounded-2xl border border-border"
      />
      <div class="flex flex-wrap gap-3">
        <UiButton variant="primary" :disabled="busy" @click="downloadPreview('book')">
          <UiIcon name="download" :size="16" />
          <span>成人下载故事书 PNG</span>
        </UiButton>
        <UiButton variant="secondary" :disabled="busy" @click="move('summary')">
          回到本课结果
        </UiButton>
      </div>
    </UiCard>

    <!-- Recover -->
    <UiCard v-else-if="stage === 'recover'" variant="default" padding="lg" class="space-y-4">
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">
        {{ props.title }}
      </h1>
      <p class="text-sm text-ink-muted">
        页面已重新打开，未提交的选择已结束。可以查看已提交的结果并重新准备。
      </p>
      <UiButton variant="primary" @click="dialog = 'adult'">查看本课结果</UiButton>
    </UiCard>

    <!-- Expired -->
    <UiCard v-else-if="stage === 'expired'" variant="default" padding="lg" class="space-y-4">
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">
        {{ props.title }}
      </h1>
      <p class="text-sm text-ink-muted">课程有效期已结束。可以由成人重新准备一节课。</p>
      <UiButton variant="primary" @click="move('setup')">准备新课</UiButton>
    </UiCard>

    <!-- Fallback -->
    <UiCard v-else variant="default" padding="lg" class="space-y-4">
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">
        这一页还没有内容
      </h1>
      <p class="text-sm text-ink-muted">当前步骤还没有可显示的课程内容。请返回课程设置。</p>
      <div class="flex flex-wrap gap-3">
        <UiButton variant="secondary" @click="move('setup')">返回准备</UiButton>
        <UiButton variant="primary" to="/">回到首页</UiButton>
      </div>
    </UiCard>
  </div>
</template>
