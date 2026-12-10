<script setup lang="ts">
import { computed } from 'vue';
import type { Analysis } from '@telltale/contracts';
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
  <section aria-label="活动与学习统计" class="impact stack">
    <article class="sheet stack">
      <div class="between">
        <h2 class="book-heading">参与与投入</h2>
        <span class="flag">{{ report.activities }} 场活动 · {{ report.sessions }} 个小组课次</span>
      </div>
      <div class="numbers">
        <div>
          <span>参与人次</span><strong>{{ report.visits }}</strong
          ><small>含未编号 {{ report.anonymous }} 人次</small>
        </div>
        <div>
          <span>去重参与人数</span><strong>{{ report.participants }}</strong
          ><small>仅计有效学习编号</small>
        </div>
        <div>
          <span>重复参与率</span
          ><strong>{{ percent(report.repeaters, report.participants) }}</strong
          ><small>至少两次活动 {{ report.repeaters }} / {{ report.participants }} 人</small>
        </div>
        <div>
          <span>服务分钟</span><strong>{{ printNumber(report.serviceMinutes) }}</strong
          ><small>共 {{ report.volunteers }} 位授课者</small>
        </div>
      </div>
      <div class="flex">
        <b>新故事 {{ report.stories }} 个</b><b>绘本 {{ report.works }} 件</b
        ><span>提前结束 {{ report.early }} 课次</span>
      </div>
      <p class="sub">
        按当前筛选范围统计。同机构内同一编号参加同一场活动只计一次，无编号按现场核实的人次计入。服务时段按授课者合并重叠部分。
      </p>
    </article>

    <article class="sheet stack">
      <div class="between">
        <h2 class="book-heading">五词独立测评</h2>
        <span class="flag">{{ learning.subjects }} 人 · {{ learning.samples }} 份原课记录</span>
      </div>
      <div v-if="learning.samples" class="changes">
        <div v-for="[key, title] in pairLabels" :key="key">
          <span>{{ title }}</span>
          <strong>{{ words(learning[key].mean) }}</strong>
          <p>{{ learning[key].pairs }} 份有效配对 · {{ learning[key].people }} 人</p>
          <p>按人平均 {{ words(learning[key].perPerson) }}</p>
          <p v-if="key === 'immediate' && learning[key].pairs">
            进步 {{ learning[key].positive }} / {{ learning[key].pairs }} 份（{{
              percent(learning[key].positive, learning[key].pairs)
            }}）
          </p>
          <p v-if="key === 'delayed' && learning[key].meanDays !== null">
            平均相隔 {{ printNumber(learning[key].meanDays) }} 天
          </p>
        </div>
        <div>
          <span>词汇保持率</span>
          <strong>{{
            learning.retention.denominator
              ? percent(learning.retention.numerator, learning.retention.denominator)
              : '不适用'
          }}</strong>
          <p>
            复测仍对 {{ learning.retention.numerator }} /
            {{ learning.retention.denominator }} 个词项
          </p>
          <p>仅统计前测错、后测对且复测有效的词项。</p>
        </div>
      </div>
      <p v-else class="hint">无可用数据。需要在原课记录中录入独立作答，小组练习仅用于参与观察。</p>
      <p v-if="learning.samples" class="sub">
        仅比较同人、同原课、同词义的五个独立作答。各阶段与前测配对求差，按人平均先计算每位参与者的均值。
      </p>
      <template v-if="learning.samples">
        <h3>各阶段完成率</h3>
        <div v-for="[key, title] in stages" :key="key" class="stage">
          <span>{{ title }}</span>
          <progress
            :aria-label="title + '完成率'"
            :value="learning.completion[key].complete"
            :max="learning.completion[key].expected || 1"
          ></progress>
          <b>{{ percent(learning.completion[key].complete, learning.completion[key].expected) }}</b>
          <small
            >{{ learning.completion[key].complete }} / {{ learning.completion[key].expected }} 份 ·
            含辅助 {{ learning.completion[key].assisted }} · 含缺测
            {{ learning.completion[key].missing }}</small
          >
        </div>
        <p class="sub">
          复测未到期
          {{ learning.samples - learning.completion.delayed.expected }}
          份，已从分母排除。含辅助或缺测的记录可能重合，均不按零分计算。
        </p>
        <div v-if="learning.reasons.length" class="flex">
          <b>辅助和缺测原因（每张卡只计一次）</b>
          <span v-for="item in learning.reasons" :key="item.label"
            >{{ item.label }} {{ item.count }} 份</span
          >
        </div>
        <details>
          <summary>按课型、主讲角色和上课次序查看</summary>
          <div class="table-wrap" tabindex="0" role="region" aria-label="分组比较">
            <table>
              <thead>
                <tr>
                  <th scope="col">分类</th>
                  <th scope="col">人 / 份</th>
                  <th scope="col">即时配对</th>
                  <th scope="col">平均变化</th>
                  <th scope="col">复测配对</th>
                  <th scope="col">平均变化</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="group in report.groups" :key="group.label">
                  <th scope="row">{{ group.label }}</th>
                  <td>{{ group.subjects }} / {{ group.samples }}</td>
                  <td>{{ group.immediate.pairs }}</td>
                  <td>{{ words(group.immediate.mean) }}</td>
                  <td>{{ group.delayed.pairs }}</td>
                  <td>{{ words(group.delayed.mean) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="sub">
            三个维度分别统计，不能跨维相加。样本规模、轮换、教师差异和新鲜感均可能影响结果，仅供观察，不能据此推断因果。
          </p>
        </details>
      </template>
    </article>

    <article class="sheet stack">
      <div class="between">
        <h2 class="book-heading">小组观察</h2>
        <span class="flag">按课次记录</span>
      </div>
      <div class="numbers">
        <div v-for="item in report.observations" :key="item.label">
          <span>{{ item.label }}</span>
          <strong>{{ percent(item.numerator, item.denominator) }}</strong>
          <p>是 {{ item.numerator }} / 有效 {{ item.denominator }}</p>
          <small>未观察 {{ item.unknown }} · 不愿答 {{ item.declined }}</small>
        </div>
      </div>
      <p class="sub">分母只含明确回答“是”或“否”的课次，结果仅反映小组参与，不计入个人测评。</p>
    </article>
  </section>
</template>
<style scoped>
.impact {
  font-variant-numeric: tabular-nums;
  container-type: inline-size;
}
.numbers,
.changes {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.changes {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.numbers > div,
.changes > div {
  border-radius: 14px;
  padding: 16px;
  background: var(--mint);
}
.changes > div {
  background: #f8eedc;
}
.numbers strong,
.changes strong {
  display: block;
  margin: 6px 0;
  color: var(--forest);
  font: 700 clamp(1.2rem, 3.3cqi, 1.78rem)/1.3 var(--book);
}
.impact p {
  margin: 0;
}
.stage {
  display: grid;
  grid-template-columns: 3em 1fr 7em minmax(15em, auto);
  gap: 12px;
  align-items: center;
}
.stage b {
  text-align: right;
}
progress {
  width: 100%;
  height: 12px;
  accent-color: var(--forest);
}
.table-wrap {
  overflow-x: auto;
  margin-block: 12px;
}
table {
  border-collapse: collapse;
  width: 100%;
  white-space: nowrap;
}
th,
td {
  padding: 10px 8px;
  text-align: right;
  border-bottom: 1px solid var(--line);
}
th:first-child {
  text-align: left;
}
thead {
  background: var(--mint);
}
@container (max-width:720px) {
  .numbers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .changes {
    grid-template-columns: 1fr;
  }
  .stage {
    grid-template-columns: 3em 1fr 6em;
    gap: 5px;
  }
  .stage small {
    grid-column: 2/-1;
  }
  .numbers > div,
  .changes > div {
    padding: 12px;
  }
}
@container (max-width:310px) {
  .numbers {
    grid-template-columns: 1fr;
  }
}
</style>
