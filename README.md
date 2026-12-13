# TellTale English

TellTale English 是面向 7–12 岁儿童的英语故事学习 Web 应用。成人可以从经典故事库选书，或把虚构的中文故事转化为英语学习材料，审核后交给孩子阅读和练习。

在线体验：[TellTale English 1.8.0](https://telltale-english-web-aazaii-sg.opengust.app/)

## 功能

- 经典故事库收录《龟兔赛跑》《狮子和老鼠》《乌鸦喝水》《狐狸和葡萄》，配有双语短句、原版插图、词卡和练习。故事改编自美国国会图书馆收藏的 [1919 年版《伊索寓言》](https://www.loc.gov/item/19014083/)，插图由 Milo Winter 绘制。
- 临时课堂由成人设置六位口令，最长保留 4 小时，连续 15 分钟没有活动后失效。结束后请妥善保管下载的作品。
- 家庭支持多位成人和多名儿童。首位成人保存个人登录码，其他成人通过一次性邀请加入并使用各自的登录码。成人分别授权学习记录、成人录音和作品分享。请勿录入儿童声音或可识别个人的信息。
- 成人可以输入虚构经历或确认发送成人录音，由 OpenAI 转写。成人编辑和确认后，DeepSeek 生成分级故事、五张词卡和练习。自编故事按句和词语从内置素材库配图。
- 成人审核故事、配图、词卡、题目、答案和重点词。AI 朗读由 OpenAI 合成。儿童可逐句听读、查看词卡、完成三类练习、请求支持、休息或提前结束。
- 课程提供逐词报告和绘本 PNG。家庭成人再次验证后可查阅所选儿童的学习记录、复习词和陪伴建议，保存绘本，导出包含清单、JSON、CSV 和已保存绘本的 ZIP。
- 选择绘本、课程或某段时间的词语记录后，成人自行分开转交链接与一次性接收码。验证只证明浏览器持有接收码。撤销后停止后续访问，已下载的文件仍由接收人保管。

## 技术与部署

前端使用 Vue 3、TypeScript 和 Vite。OpenGust 容器运行 workerd，通过 SQLite Durable Objects 保存课堂与家庭数据。使用单个实例并持久挂载 `/app/.wrangler/state`。课程配图采用 [Google Noto Emoji](https://github.com/googlefonts/noto-emoji/tree/main/svg) 授权素材，经缩放与合成后由 resvg-js 绘制。

## 本地运行

需要 Node.js 24 或以上版本以及 pnpm 10.33.4。

```bash
pnpm install --frozen-lockfile
pnpm build:worker
pnpm exec wrangler dev --local --var TELLTALE_LOCAL_ILLUSTRATIONS:1
```

在命令输出的本地地址访问应用。通过本地忽略文件 `.dev.vars` 或容器运行环境注入 `DEEPSEEK_API_KEY` 和 `OPENAI_SPEECH_API_KEY`。语音密钥只用于成人转写和教学朗读。未启用外部图片服务时使用内置素材，不需要配置图片密钥。

## 验证与构建

```bash
pnpm check
pnpm test:worker
pnpm build:worker
```

`pnpm check` 覆盖类型、静态检查、格式、测试与构建。独立数据库兼容测试使用本地测试副本集。线上应用不依赖该数据库。运行 `pnpm --filter @telltale/web test` 验证前端行为。

## 产品文档

- [产品需求文档](docs/telltale-prd.md)
- [技术规格文档](docs/telltale-spec.md)
