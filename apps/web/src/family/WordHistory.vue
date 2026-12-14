<script setup lang="ts">
import { computed } from 'vue';
import type { LearningRecord } from '@telltale/contracts/family';
import { wordResultLabels } from '@telltale/contracts';

const props = defineProps<{ records: LearningRecord[]; filter: string }>();
type Evidence = LearningRecord['wordEvidence'][number];
const typeNames = { choice: '看中文选英文', match: '词语配对', cloze: '词库填空' };
const supports = { hint: '提示', adultHelp: '成人协助', replay: '重听' };
const results = { incorrect: '未答对', skipped: '跳过', correct: '答对' };
const conditions = {
  independent: '独立完成',
  supported: '提示或协助下完成',
  retry: '重做',
  skipped: '跳过',
};
const date = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Shanghai',
});
const describe = (entry: Evidence) =>
  entry.previousEvidenceId
    ? '延迟复习中独立完成'
    : entry.status === 'unpracticed'
      ? '已接触，尚未练习'
      : wordResultLabels[entry.status];
// 同一拼写的不同词义分开排列，历史日期仅取自服务端事件，旧记录缺少题干时不推断。
const groups = computed(() => {
  const rows = new Map<
    string,
    {
      word: string;
      meaning: string;
      recent: string;
      dates: { record: LearningRecord; entry: Evidence }[];
    }
  >();
  const query = props.filter.trim().toLowerCase();
  for (const record of props.records) {
    for (const entry of record.wordEvidence) {
      if (query && !entry.wordKey.toLowerCase().includes(query)) continue;
      const key = entry.wordKey;
      if (!rows.has(key))
        rows.set(key, {
          word: entry.word,
          meaning: key.slice(key.indexOf('|') + 1),
          recent: describe(entry),
          dates: [],
        });
      rows.get(key)!.dates.push({ record, entry });
    }
  }
  return rows;
});
function attempts(record: LearningRecord, entry: Evidence) {
  return (entry.questions ?? []).flatMap((q) => {
    const answer = record.attempts[q.attemptIndex];
    return answer ? [{ ...q, answer }] : [];
  });
}
</script>
<template>
  <section v-if="groups.size" class="word-history" aria-label="按词语查看历史">
    <h3>按词语查看历史</h3>
    <p class="small">同一词义按时间由近到远排列，日期采用北京时间。单次表现只描述当时的作答。</p>
    <details v-for="[key, group] in groups" :key="key">
      <summary>
        <strong lang="en">{{ group.word }}</strong> · {{ group.meaning }} · 最近{{ group.recent }}
      </summary>
      <section v-for="{ entry, record } in group.dates" :key="record.id">
        <p>
          <time :datetime="entry.firstSeenAt">{{ date.format(new Date(entry.firstSeenAt)) }}</time>
          · {{ describe(entry) }}
        </p>
        <p v-if="entry.status === 'unpracticed'" class="small">
          初次接触或再次听读，本课没有提交这个词的练习。
        </p>
        <ol v-else-if="entry.questions?.length">
          <li
            v-for="{ answer, type, prompt, attemptIndex } in attempts(record, entry)"
            :key="attemptIndex"
          >
            <p>{{ typeNames[type] }} · {{ prompt }}</p>
            <p class="small">
              {{ date.format(new Date(answer.createdAt)) }} · {{ results[answer.result]
              }}<span v-if="answer.result === 'correct' || answer.evidence === 'retry'">
                · {{ conditions[answer.evidence] }}</span
              >
              ·
              {{
                answer.support.length
                  ? answer.support.map((item) => supports[item]).join('、')
                  : '未记录提示、重听或成人协助'
              }}
            </p>
          </li>
        </ol>
        <p v-else class="small">这条历史记录没有可关联的题目。</p>
      </section>
    </details>
    <h3>按课程查看历史</h3>
  </section>
</template>
<style scoped>
.word-history {
  margin-block: 1rem;
  overflow-wrap: anywhere;
}
details {
  border-bottom: 1px solid var(--control-border);
  padding-block: 0.4rem;
}
summary {
  cursor: pointer;
  min-height: 3rem;
  padding: 0.75rem 0.25rem;
}
details section {
  border-left: 3px solid var(--control-border);
  padding-inline: 0.85rem;
  margin: 0.75rem 0;
}
p {
  margin: 0.4rem 0;
}
ol {
  padding-inline-start: 1.2rem;
}
li {
  margin-bottom: 1rem;
}
</style>
