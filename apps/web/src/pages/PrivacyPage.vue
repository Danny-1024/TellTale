<script setup lang="ts">
import { usePublicLanguage } from '../entry/public-language';
import PublicShell from '../layouts/PublicShell.vue';
import { UiCard } from '../ui';

const { tr } = usePublicLanguage();
</script>

<template>
  <PublicShell
    :title="tr('隐私与儿童保护', 'Privacy & child safety')"
    :subtitle="
      tr(
        '最小化设计：因为不注册、不建档，从源头上减少风险。',
        'Privacy by omission: no accounts and no child profiles.',
      )
    "
    narrow
    show-page-header
  >
    <div class="space-y-5">
      <UiCard padding="md" class="space-y-2">
        <h2 class="font-serif text-lg font-bold text-ink">
          {{ tr('1. 我们不收集什么', '1. What we do not collect') }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '本工具没有账号系统，不设置 Cookie 登录态，不保存孩子真实姓名、照片、录音、学校、住址或手机号。在「我的小绘本」里临时选择的本机照片和小作者昵称只停留在当前浏览器内用于合成图片，不会上传至服务端图库。',
              'There are no accounts or login cookies. We never store children’s real names, photos, voice recordings, schools, addresses, or phone numbers. Local cover photos and optional nicknames stay strictly in your browser.',
            )
          }}
        </p>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '确认保存教案后，文字草稿会留在当前标签页，刷新可继续。请勿填入真实身份信息，交还设备前请清除草稿。座号标记只在当堂显示。课后登记仅预填汇总，确认提交后才写入。',
              'Saving a plan keeps a text draft in this tab. Use fictional details and clear the draft before handing back the device. Seat marks stay in class. Totals are only submitted when you confirm.',
            )
          }}
        </p>
      </UiCard>

      <UiCard padding="md" class="space-y-2">
        <h2 class="font-serif text-lg font-bold text-ink">
          {{ tr('2. 输入故事和语音如何处理', '2. How stories and audio are processed') }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '提交故事文本后，服务端会先拦截明显联系方式，再请求文本模型即时生成双语故事、词卡与小游戏，返回浏览器后服务端不持久化保存故事原文。录音转写只在当次请求中转为文字，不留存音频文件。',
              'Story inputs are checked to strip contact details, transformed into a lesson on the fly, and not persisted on the server. Voice clips are transcribed in memory and discarded immediately.',
            )
          }}
        </p>
      </UiCard>

      <UiCard padding="md" class="space-y-2">
        <h2 class="font-serif text-lg font-bold text-ink">
          {{ tr('3. 公益数据记录了什么', '3. What impact data stores') }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '「公益数据」页面只保存凭活动暗号提交的匿名课次汇总：日期、年级段、人数、故事数、可选的前后测平均词数和简短教学观察（自动拦截手机号与邮箱等隐私信息）。',
              'The impact log stores only anonymous session aggregates submitted with the shared pilot passphrase: date, grade band, headcount, story count, optional average scores, and a short non-identifying note.',
            )
          }}
        </p>
      </UiCard>
    </div>
  </PublicShell>
</template>
