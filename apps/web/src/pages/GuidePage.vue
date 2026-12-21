<script setup lang="ts">
import { computed } from 'vue';
import PublicShell from '../layouts/PublicShell.vue';
import { usePublicLanguage } from '../entry/public-language';
import { UiCard } from '../ui';

const { en, tr, link } = usePublicLanguage();

const toc = computed(() =>
  en.value
    ? [
        { id: 'try', label: 'Try & Family' },
        { id: 'prepare', label: 'Prepare & Read' },
        { id: 'volunteer', label: 'Volunteer Records' },
        { id: 'help', label: 'Records & Help' },
      ]
    : [
        { id: 'family', label: '家庭学习' },
        { id: 'prepare', label: '课堂准备与听读' },
        { id: 'photos', label: '小组图库' },
        { id: 'records', label: '课后记录与家庭查看' },
        { id: 'faq', label: '常见问题' },
      ],
);
</script>

<template>
  <PublicShell
    show-page-header
    :title="tr('使用指南', 'Using TellTale')"
    :subtitle="
      tr(
        '覆盖家庭学习、免注册临时课堂与机构志愿者带课流程。',
        'How to run family sessions, temporary lessons, and volunteer workshops.',
      )
    "
  >
    <div
      class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-16 sm:px-6 lg:flex-row lg:items-start lg:gap-8"
    >
      <nav
        :aria-label="tr('目录', 'On this page')"
        class="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:w-52 lg:shrink-0 lg:flex-col lg:gap-1"
      >
        <a
          v-for="item in toc"
          :key="item.id"
          :href="'#' + item.id"
          class="inline-flex min-h-9 shrink-0 items-center rounded-lg px-3 py-1.5 text-sm font-semibold text-ink-muted no-underline transition-colors hover:bg-mint/70 hover:text-forest"
        >
          {{ item.label }}
        </a>
      </nav>

      <!-- English -->
      <div v-if="en" class="min-w-0 flex-1 space-y-5">
        <UiCard
          id="try"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Try a lesson</h2>
          <p class="text-ink-muted">
            Begin with the
            <RouterLink
              :to="link('/demo')"
              class="font-semibold text-forest underline underline-offset-2"
            >
              three-minute demo
            </RouterLink>
            or browse the
            <RouterLink
              :to="{ path: '/demo', query: { lang: 'en', tab: 'classics' } }"
              class="font-semibold text-forest underline underline-offset-2"
            >
              classic stories bookshelf
            </RouterLink>
            . Switch languages, select any step, listen, play and download. Teaching and family
            controls are in Chinese.
          </p>
          <h2 class="pt-2 font-serif text-xl font-bold text-ink">Family learning</h2>
          <ol class="list-decimal space-y-2 pl-5 text-ink-muted">
            <li>
              Create a family in
              <RouterLink
                to="/family"
                class="font-semibold text-forest underline underline-offset-2"
              >
                家庭档案
              </RouterLink>
              . Store your personal login code securely. Invite each adult separately.
            </li>
            <li>
              Confirm guardianship and record consent. Use a nickname, grade and starting level.
              Select a profile to prepare a lesson.
            </li>
            <li>
              Adults can type, or record and confirm transcription. Edit the text before adding it.
              Switching back to adult mode requires your login code.
            </li>
            <li>
              Review up to three previous words in a new lesson. Delayed review needs independent
              work on a new story and new questions at least 24 hours later.
            </li>
          </ol>
        </UiCard>

        <UiCard
          id="prepare"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Prepare and read</h2>
          <ol class="list-decimal space-y-2 pl-5 text-ink-muted">
            <li>
              Pick a sample from the bookshelf or
              <RouterLink
                to="/course?mode=custom"
                class="font-semibold text-forest underline underline-offset-2"
              >
                create a temporary lesson
              </RouterLink>
              . An adult sets a six-digit code, grade and display preferences. Choose the difficulty
              of custom lessons.
            </li>
            <li>
              Use voluntary stories, pictures or fiction. Remove identifying details before
              confirming. DeepSeek prepares and checks custom text. Check edits, vocabulary, five
              review items, exercises and every illustration. Approve narration and wait for
              recordings before handing over the device.
            </li>
            <li>
              Play a sentence, tap a word or move with arrow keys. Take turns choosing words,
              matching meanings and filling gaps. Tab moves focus, Enter or Space selects, and
              Escape closes a dialog. A child can pause, ask for help or stop.
            </li>
            <li>
              Adults can verify and save a book or practice report as a PNG. Save any permitted work
              before closing. Clear downloads from shared devices. Refreshing loses unsubmitted
              choices and viewing results again requires adult verification. Closed or expired links
              stop working.
            </li>
          </ol>
        </UiCard>

        <UiCard
          id="volunteer"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Volunteer records</h2>
          <p>
            Collect independent answers or note omissions before revealing the five meanings. After
            class, check attendance and observations in the workspace. Group games record
            participation only. Use a paper form if offline, then enter it once connected.
          </p>
          <p>
            Use the original word order for scores. At the next activity, at least 24 hours after
            the lesson ended, retest before review. Link the retest to the original lesson from the
            statistics page. Exclude tests not yet due. Explain corrections and never enter names.
          </p>
          <a
            href="/offline/"
            class="inline-flex font-semibold text-forest underline underline-offset-2"
          >
            Offline teaching kit (中文)
          </a>
        </UiCard>

        <UiCard
          id="help"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">Family records and help</h2>
          <p>
            Verify again to view a child’s records for ten minutes. Review practice, retries and
            hints by lesson or word. Adjust suggestions for the next lesson, share selected
            materials privately using a separate link and code, revoke access or export a child’s
            ZIP archive.
          </p>
          <p>
            Only adults may record, up to 60 seconds and 3 MB. Confirm each submission to Cloudflare
            Workers AI and review the transcript. Leaving or hiding the page clears the recording.
            See the
            <RouterLink
              :to="link('/privacy')"
              class="font-semibold text-forest underline underline-offset-2"
            >
              privacy notice
            </RouterLink>
            or
            <RouterLink
              :to="link('/about')"
              class="font-semibold text-forest underline underline-offset-2"
            >
              contact the maintainer
            </RouterLink>
            .
          </p>
        </UiCard>
      </div>

      <!-- Chinese -->
      <div v-else class="min-w-0 flex-1 space-y-5">
        <UiCard
          id="family"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">家庭学习</h2>
          <ol class="list-decimal space-y-2 pl-5">
            <li>
              从「家庭档案」创建家庭，先把个人登录码保存在密码管理器。其他成人用一次性邀请加入，每人独立登录。
            </li>
            <li>
              确认监护关系，开启学习记录授权，保存昵称、年级和英语起点。选择一个档案，点击「为当前儿童准备课程」。
            </li>
            <li>
              成人可选择开启语音录入，试听录音后确认发送，编辑转写文字，再检查完整故事。拒绝麦克风权限也可以输入文字。
            </li>
            <li>
              返回成人模式需要个人登录码。查看记录时重新验证，选择最多三个历史词语带入下一课。只有间隔至少
              24 小时，在另一课的新故事和新题中再次独立完成，才记录为延迟复习中独立完成。
            </li>
          </ol>
        </UiCard>

        <UiCard
          id="prepare"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">课堂准备</h2>
          <ol class="list-decimal space-y-2 pl-5">
            <li>
              在
              <RouterLink
                to="/demo?tab=classics"
                class="font-semibold text-forest underline underline-offset-2"
              >
                体验绘本馆的经典故事书架
              </RouterLink>
              选一本示例故事，或进入「进入教学」创建课程。也可点「和孩子选故事」，在成人设置中更换示例，再陪孩子从「我的故事」和本课示例中选一个。选好再按「开始」。
            </li>
            <li>
              机构临时课堂由成人设置六位数字口令、年级段和显示设置，可填写小组人数。自编故事需要选择难度、检查全文并确认发送。可由成人整理自愿讲述的生活经历，也可看图或虚构。发送前删除姓名、学校、地址、联系方式及可识别的细节。
            </li>
            <li>
              成人查看故事、词卡、练习和重点词。确认五项并批准朗读后，等待句子和词卡音频全部就绪，再把设备交给孩子。
            </li>
            <li>
              发送前检查全文，删除姓名、学校与地址。也可以改用虚构情节。DeepSeek
              负责生成与文字检查。修改内容后，需重新确认检查及配图，并逐张核对本地插图。
            </li>
            <li>准备一个安静的位置。孩子可以休息、求助或提前结束。</li>
          </ol>

          <h2 class="pt-3 font-serif text-xl font-bold text-ink">陪孩子听读与练习</h2>
          <ol class="list-decimal space-y-2 pl-5">
            <li>
              按「开始读故事」，再按播放。点词语可以看释义和例句。用「上一句」「下一句」翻页，也可用键盘左右方向键。
            </li>
            <li>
              在选择和填空题里选一项。配对题先选英文，再选中文。按「确认选择」才提交；答错可以查看提示、重试或跳过。
            </li>
            <li>
              打开「我需要帮助」可以重听步骤、请成人协助或结束本课。休息时保持页面打开，按「继续」可回到原处。用
              Tab 移动焦点，按回车或空格操作按钮，按 Esc 关闭对话框。
            </li>
          </ol>
          <p>请成人逐项检查英语句子、词卡和练习。经典故事已编排好，选书后可直接打开审核。</p>
          <p>
            英语朗读和帮助中的中文操作步骤由 OpenAI
            合成。中文步骤和示例故事的朗读已随应用提供，无需设备安装语音包。更换句子、休息或离开页面会停止朗读。
          </p>
          <p>
            在结果页预览故事书与练习报告，成人验证后可下载
            PNG。结束机构课堂前，验证本课口令查看匿名小组摘要并保存需要的作品，离开共享设备前清理下载文件。
          </p>
          <p>结果页可以由成人采用陪伴建议，确认清理本课后，继承难度和显示设置准备下一课。</p>
        </UiCard>

        <UiCard
          id="photos"
          variant="default"
          padding="lg"
          class="space-y-3 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">志愿者如何使用小组图库</h2>
          <p>
            在「小组课堂」为待确认课次制作绘本。选择「看图讲故事」，登记并核对本课照片。有同组复用和导出许可时，可额外勾选授权并保存到小组图库。其他同组志愿者可在相同年级段「读取小组图库」，选图后按观察问题引导讲述，再由成人审核绘本。
          </p>
          <p>
            从单课撤下照片只影响这节课。需要停止全组使用时，在工作台「小组图库」按授权代号找到图片，选择「撤回全组授权」并确认。其他已打开的课堂会在下次联网核对时换用基础素材，导出前会再次核对授权。请另行回收已下载或打印的副本。
          </p>
        </UiCard>

        <UiCard
          id="records"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">志愿者如何登记课后记录</h2>
          <p>
            先收齐五词独立前测纸卡或注明缺测，再讲解词义。结束小组课堂后打开「课后与测评」，核实人数、课堂观察和异常，保存「一分钟回顾」。断网时先用纸表，恢复连接后补录。三道合作游戏只记录参与。
          </p>
          <p>
            在「五词独立测评」按原词序录入前测和后测。下一次活动须与原课结束相隔至少 24
            小时，复习前先测，再从「公益统计」回到原课关联复测。未到期不计入分母。更正需写明理由，请勿写入真实姓名。
          </p>
          <h2 class="pt-2 font-serif text-xl font-bold text-ink">在家庭档案中查看记录</h2>
          <p>
            选中儿童并用个人登录码验证。查看记录的权限持续 10
            分钟。按课程或词义查看日期、题目、作答、重做、提示与成人协助情况。采用建议后，只有当前儿童的新课继承设置，成人可调整、取消采用或反馈。
          </p>
          <p>
            在「共享与数据管理」中选择作品、课程或词语日期范围，私下分别传送链接与接收码。接收人只能查看指定内容。可撤销分享或单独导出当前儿童的
            ZIP 资料。
          </p>
        </UiCard>

        <UiCard
          id="faq"
          variant="default"
          padding="lg"
          class="space-y-4 text-sm leading-relaxed text-ink-muted"
        >
          <h2 class="font-serif text-xl font-bold text-ink">常见问题</h2>
          <div class="space-y-1.5 border-t border-border pt-3">
            <h3 class="text-base font-bold text-ink">需要注册吗？</h3>
            <p>
              临时课堂免注册。不开启长期学习记录时，可以在家庭档案页选择「退出家庭，体验示例课」。请先保管好个人登录码。示例课需要另设六位成人口令，只使用预置内容，可当课下载作品，结束后清理。保存跨课学习记录需要成人登录家庭并开启授权。每名成人使用自己的个人登录码。
            </p>
          </div>
          <div class="space-y-1.5 border-t border-border pt-3">
            <h3 class="text-base font-bold text-ink">刷新后课还在吗？</h3>
            <p>
              休息可保留当前选择。刷新学习页后未提交的选择会丢失，需要成人重新验证才能查看已提交结果。清理或过期后，原来的课程地址不再打开。
            </p>
          </div>
          <div class="space-y-1.5 border-t border-border pt-3">
            <h3 class="text-base font-bold text-ink">可以先录下故事吗？</h3>
            <p>
              成人可在故事输入页授权麦克风，录制最多 60 秒、3 MB
              的音频并试听、重录或删除。家庭需开启成人语音授权。机构需单独同意本次处理并验证课堂口令。确认发送给
              Cloudflare Workers AI 转写后，请校对再添加到故事。隐藏或离开页面会删除录音。
            </p>
          </div>
          <div class="space-y-1.5 border-t border-border pt-3">
            <h3 class="text-base font-bold text-ink">遇到问题如何联系？</h3>
            <p>
              可通过
              <RouterLink
                to="/about"
                class="font-semibold text-forest underline underline-offset-2"
              >
                项目公开反馈入口
              </RouterLink>
              联系维护者。请勿提交私人资料或账号凭证。
            </p>
          </div>
        </UiCard>
      </div>
    </div>
  </PublicShell>
</template>
