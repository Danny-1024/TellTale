<script setup lang="ts">
import { computed } from 'vue';
import PublicShell from '../layouts/PublicShell.vue';
import { usePublicLanguage } from '../entry/public-language';
import { UiCard } from '../ui';

const { en, tr } = usePublicLanguage();

const anchors = computed(() =>
  en.value
    ? [
        { id: 'accounts', label: 'Families & temporary' },
        { id: 'generation', label: 'Generation tools' },
        { id: 'deletion', label: 'Consent & deletion' },
        { id: 'workshops', label: 'Volunteer workshops' },
      ]
    : [
        { id: 'accounts', label: '家庭与临时课堂' },
        { id: 'generation', label: '生成服务说明' },
        { id: 'deletion', label: '撤回授权和删除' },
      ],
);
</script>

<template>
  <PublicShell
    show-page-header
    narrow
    :title="tr('隐私说明', 'Privacy notice')"
    :subtitle="
      tr(
        '最小化采集、去标识创作、按用途独立授权。',
        'Minimal data collection, de-identified storytelling, and separate per-purpose consent.',
      )
    "
  >
    <div class="mx-auto w-full max-w-3xl space-y-5 px-4 pb-16 sm:px-6">
      <nav class="flex flex-wrap gap-2" :aria-label="tr('章节导航', 'Sections')">
        <a
          v-for="item in anchors"
          :key="item.id"
          :href="'#' + item.id"
          class="inline-flex min-h-9 items-center rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-ink-muted no-underline hover:border-forest hover:bg-mint/60 hover:text-forest"
        >
          {{ item.label }}
        </a>
      </nav>

      <template v-if="en">
        <UiCard
          id="accounts"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Families and temporary lessons</h2>
          <p>
            A temporary lesson needs no account. Adults create a family, use separate personal login
            codes and invite other trusted adults using one-time invitations. No SMS is sent. Keep
            codes private.
          </p>
          <p>
            Use a nickname. Omit names, schools, addresses, dates of birth, contact details and
            medical information. Only after an adult confirms guardianship and enables records do we
            save child profiles, reviewed lessons, responses, hints and word practice.
          </p>
          <p>
            The hosted service uses private TellTale storage on OpenGust. Sign-in lasts up to seven
            days and expires after 24 hours of inactivity. Temporary lessons last up to four hours
            and expire after 15 idle minutes. Closing clears temporary data. Saved family records
            remain available to adults.
          </p>
        </UiCard>

        <UiCard
          id="generation"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Before using generation tools</h2>
          <p>
            With adult confirmation, DeepSeek receives the story, grade band, difficulty, starting
            level and selected review words and meanings to prepare and check the lesson. Edited
            text is checked again. Use voluntary, fictional or picture-based stories and remove
            identifying details. Local illustrations use existing artwork. Optional OpenAI
            illustrations require separate adult confirmation to send lesson text for illustration
            and review.
          </p>
          <p>
            Only adults may record. The microphone starts on request. Previews stay on the page.
            Family recording requires voice consent. Temporary lessons require an adult code.
            Cloudflare Workers AI (Whisper) receives the clip for editable transcription only after
            each confirmation. Transcription, cancellation, hiding or leaving the page clears the
            clip. TellTale does not retain recordings in long-term storage.
          </p>
          <p>
            For custom narration Cloudflare Workers AI (Aura) receives reviewed English sentences
            and words. Sample narration and fixed help prompts are served locally. Replaying help
            does not send stories, audio or answers. Providers may retain processing records. See
            <a
              href="https://developers.cloudflare.com/workers-ai/platform/data-usage/"
              rel="noreferrer"
              class="font-semibold text-forest underline underline-offset-2"
            >
              Workers AI data handling
            </a>
            .
          </p>
        </UiCard>

        <UiCard
          id="deletion"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Consent and deletion</h2>
          <p>
            Use the
            <RouterLink to="/family" class="font-semibold text-forest underline underline-offset-2">
              family area (中文)
            </RouterLink>
            to manage records, voice and sharing separately. Withdrawing record consent removes all
            child profiles and linked records in the family. Withdrawing voice consent leaves
            confirmed text intact. Withdrawing sharing stops future access. Previously downloaded
            copies cannot be recalled.
          </p>
          <p>
            With consent, saved lessons retain reviewed text, pictures and lesson versions. Verified
            adults can create books, export one child’s data, remove a profile or delete their
            account. Export links expire after 30 minutes. Online exports expire within 24 hours.
            Secure any downloads.
          </p>
          <p>
            Deleting an adult account removes that adult’s account, lessons, invitations, shares and
            exports. Other adults and child profiles remain until the last adult leaves. Offline
            backups, if any, have a 30-day limit. Restores must exclude deleted records.
          </p>
        </UiCard>

        <UiCard
          id="workshops"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Volunteer workshops</h2>
          <p>
            A single-lesson photo stays on this device. With separate permission for group reuse and
            export, volunteers can save a resized picture and its registration details to their
            group. The original file and location metadata stay off the server. Clearing a lesson
            keeps the group copy. Withdrawal removes the group copy and its links, retaining a
            replay-prevention record. Previously downloaded or printed copies must be collected
            separately.
          </p>
          <p>
            Guest lessons retain only anonymous group results during class. Closing revokes access
            and clears temporary materials. Check downloads on shared devices.
          </p>
          <p>
            Invited volunteers use learning codes. With consent, attendance, word meanings and
            independent responses are saved per lesson for the original teacher. Clearing a picture
            book leaves assessments intact. Withdrawing learning consent removes related attendance
            and answers. Later consent does not restore them. Participants without codes count only
            as visits.
          </p>
          <p>
            Group observations, training, feedback and corrections are also recorded. Omit
            identifying details. Volunteers can view their group’s totals. Administrators can review
            across groups. Keep internal exports private and off shared devices.
          </p>
        </UiCard>
      </template>

      <template v-else>
        <UiCard
          id="accounts"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">家庭资料和临时课堂</h2>
          <p>
            使用临时课堂无需注册。家庭由成人创建，每名成人使用独立的个人登录码。请保管好登录码，只把一次性邀请交给可以管理家庭资料的成人。本站不发送短信。
          </p>
          <p>
            请使用昵称，不要填写真实姓名、学校、住址、生日、联系方式或诊断信息。成人确认监护关系并开启学习记录后，系统才会保存儿童档案、已审核课程、作答、提示使用情况和逐词记录。
          </p>
          <p>
            家庭数据保存在 OpenGust 上的 TellTale 私有存储中。登录最长 7 天，连续 24
            小时没有活动后失效。临时课堂最多保留 4 小时，连续 15
            分钟无活动后失效。关闭课堂会清理临时数据，家庭已保存的记录仍可由成人查看。
          </p>
        </UiCard>

        <UiCard
          id="generation"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">使用生成服务之前</h2>
          <p>
            自编故事只在成人确认后发送给
            DeepSeek。服务会根据故事、年级段、难度、英语起点和选定的复习词及词义生成英语句子、词卡和练习，并检查故事和教学文字。修改课程后，审核前会重新检查文字。可由成人整理自愿讲述的生活经历，也可看图或虚构。发送前删除姓名、学校、地址、联系方式及可识别的细节。本地配图从已选素材中组合，不向外部图片服务发送文字。若另行启用
            OpenAI 配图服务，须经成人单独确认才发送教学文字进行配图和审核。
          </p>
          <p>
            录音仅限成人。麦克风由你点击开启，试听时音频只在本页保存。家庭需要开启语音授权，临时课堂需要成人验证本课口令。每一次都须确认发送，Cloudflare
            Workers AI（Whisper）
            会处理音频并返回可编辑文字。转写成功、取消、页面隐藏或离开后，浏览器清理录音。TellTale
            不把音频写入长期存储。
          </p>
          <p>
            课堂朗读由 AI 生成。自编故事中经成人审核的英语句子和单词会发送给 Cloudflare Workers
            AI（Aura）。示例课朗读和帮助中的固定中文步骤已预先合成，播放时从本站读取。重听步骤不会上传录音、故事或作答。供应商可能保留部分处理记录，详见
            <a
              href="https://developers.cloudflare.com/workers-ai/platform/data-usage/"
              rel="noreferrer"
              target="_blank"
              class="font-semibold text-forest underline underline-offset-2"
            >
              Workers AI 数据处理说明
            </a>
            。
          </p>
        </UiCard>

        <UiCard
          id="deletion"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">撤回授权和删除</h2>
          <p>
            请在
            <RouterLink to="/family" class="font-semibold text-forest underline underline-offset-2">
              家庭档案
            </RouterLink>
            分别管理学习记录、成人语音和作品分享。撤回记录授权会删除本家庭全部儿童档案与关联记录。撤回语音不影响已经确认的文字。撤回分享会停止后续读取，接收人已取得的副本无法远程收回。
          </p>
          <p>
            授权记录的家庭课堂会保留已审核的句图和课程版本，可由成人验证后生成绘本、导出所选儿童资料、删除单个档案或注销自己的账号。导出下载有效
            30 分钟，在线产物最多保留 24 小时。请自行保管下载文件。
          </p>
          <p>
            有多名成人时，注销只会移除本人的账号、课堂、邀请、分享与导出，保留其他成人及儿童资料。最后一名成人注销后将清理全部家庭资料。若有离线备份，保留上限为
            30 天，恢复前必须按删除清单排除已删除内容。
          </p>
          <p>
            免登录的机构临时课堂只记录本课匿名小组的学习情况。结束后会撤销访问并清理临时材料。网站无法删除你或接收人已经下载的副本，使用共享设备后请检查下载目录。
          </p>
          <p>
            受邀志愿者在工作台使用机构学习编号。经授权后，系统按课次保存出席、五词词义和独立作答，供原授课者核对。清理本课绘本会保留这些测评。撤回学习授权后，对应出席和独立作答会移除，重新授权不会恢复旧记录。无编号参与者仅统计人次。
          </p>
          <p>
            单课照片仅在本机使用。另行确认同组跨课复用和导出授权后，志愿者可在小组图库保存缩小后的画面和登记信息。原文件和定位元数据不会上传。请勿使用含可识别人物、地址或地标的照片。清理课堂会保留图库副本。全组撤回会删除在线画面、登记内容和课程关联，保留防止重复提交的摘要和撤回记录。已下载或打印的副本需另行收回。
          </p>
          <p>
            工作台另存课堂观察、培训、改版反馈和更正记录。请勿填写身份信息。志愿者只能查看本组汇总，管理员可跨组复核。内部汇总文件仅限授权人员使用，请勿公开或留在共享设备上。
          </p>
        </UiCard>
      </template>
    </div>
  </PublicShell>
</template>
