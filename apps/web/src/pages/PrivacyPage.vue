<script setup lang="ts">
import SitePage from './SitePage.vue';
</script>

<template>
  <SitePage title="隐私说明">
    <section class="paper-card">
      <h2>家庭资料和临时课堂</h2>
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
    </section>
    <section class="paper-card">
      <h2>使用生成服务之前</h2>
      <p>
        自编故事只在成人确认后发送给
        DeepSeek，用于生成英语句子、词卡和练习。请使用虚构情节，并删除可识别个人的信息。启用配图时，成人另行确认把当前教学文字交给
        OpenAI 配图和审核。
      </p>
      <p>
        录音仅限成人。麦克风由你点击开启，试听时音频只在本页保存。在家庭授权与本次发送都得到确认后，OpenAI
        会处理音频并返回可编辑文字。转写成功、取消、页面隐藏或离开后，浏览器清理录音。TellTale
        不把音频写入长期存储。
      </p>
      <p>
        课堂朗读由 AI 生成。经成人审核的英语句子和单词会发送给
        OpenAI。示例还可以使用预录音频。供应商可能保留部分处理记录，详见<a
          href="https://developers.openai.com/api/docs/guides/your-data/"
          rel="noreferrer"
          target="_blank"
          >OpenAI 数据处理说明</a
        >。
      </p>
    </section>
    <section class="paper-card">
      <h2>撤回授权和删除</h2>
      <p>
        请在<RouterLink to="/family">家庭档案</RouterLink
        >分别管理学习记录、成人语音和作品分享。撤回记录授权会删除本家庭全部儿童档案与关联记录。撤回语音不影响已经确认的文字。撤回分享会停止后续读取，接收人已取得的副本无法远程收回。
      </p>
      <p>
        成人验证后可以导出所选儿童资料、删除单个档案或注销整个家庭。导出下载有效 30
        分钟，在线产物最多保留 24 小时。请自行保管下载文件。
      </p>
    </section>
  </SitePage>
</template>
