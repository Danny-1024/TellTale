# TellTale English · 说来听听英语

**把孩子讲的中文故事，变成全组能一起读、演、带回家的英语绘本。**

[开始上课](https://telltale.cc.cd/course) · [试读《乌鸦喝水》](https://telltale.cc.cd/course?sample=crow-pitcher) · [准备教案](https://telltale.cc.cd/course?tab=plan) · [使用指南](https://telltale.cc.cd/guide) · [v2.0.0 更新说明](https://github.com/Danny-1024/TellTale/releases/tag/v2.0.0)

TellTale English 面向 7–12 岁儿童。建议一位志愿者带 3–5 名孩子共用一台设备。无需注册，选一本示范故事就能上课。第一次带课，可以先让大家看《乌鸦喝水》的封面，问一句「水在罐底，乌鸦怎么才能喝到？」

## 一节 25 分钟的课

| 环节     | 建议用时    | 带课提示                                                                   |
| -------- | ----------- | -------------------------------------------------------------------------- |
| 选年级   | 1 分钟      | 在同一页选年级段、小组人数和时长。                                         |
| 讲故事   | 5 分钟      | 孩子轮流说出主角、难题和办法。成人可输入中文，或录音、试听后确认转写。     |
| 生成     | 2 分钟      | 自编故事生成分级双语短句与五张词卡。示范故事直接打开微调页。               |
| 听读     | 9 分钟      | 第一遍听故事，第二遍轮流读、点词和回答问题。小小剧场可以分角色演出新结局。 |
| 三题测验 | 5 分钟      | 听音选图、中英配对、补全原句。提示、重试和自由加练与首次作答分开。         |
| 存绘本图 | 3 分钟      | 选封面、带走句和小组署名，下载 PNG 长图或 A4 PDF。                         |
| 课后记录 | 另加 1 分钟 | 核对课堂汇总，复制到本地记录。登记真实试点数据需要活动授权。               |

## 从 1.4.0 到 2.0.0

- **从读一本书到带一节课。** 可选择 20、25 或 30 分钟。提前备课时能修改引导语、打印手卡。教案附带绘本时可直接进入听读，只有大纲时可继续讲故事。
- **同一套课堂适用于经典故事和自编故事。** 四篇伊索寓言和七篇生活故事可以直接试用。自编故事支持按年级生成，封面可选内置插图、本机照片或可用的 AI 配图。
- **让每个孩子有事可做。** 轮流领读、找词、动作游戏、角色表演和小组续写都围绕当课内容。课堂音效可单独关闭，不影响英文朗读。
- **带走一本小组作品。** 用绘本回顾故事，用匿名小组记录复盘课堂。小组首次作答结果不等同于个人学习成效。

## 使用边界

请用虚构故事和小组别名，避免人脸、学校、住址、联系方式等可识别信息。由成人复述并确认转写。选择本机照片只在浏览器内合成封面。外部文字、图片及语音处理取决于服务配置和额度，可能产生用量费用。服务不可用时，可使用预制故事、内置插图和志愿者带读。详见[隐私说明](https://telltale.cc.cd/privacy)。

经典故事改编自[美国国会图书馆收藏的 1919 年版《伊索寓言》](https://www.loc.gov/item/19014083/)，插图作者为 Milo Winter。其他素材的许可信息见 [licenses](apps/web/public/licenses)。

## 本地运行与验证

使用 Node.js 24 和 pnpm 10.33.4。前端采用 Vue 3、TypeScript 和 Vite。正式环境由 Cloudflare Workers 提供静态资源和 API，SQLite Durable Objects 用于配额与试点汇总等数据。

```bash
pnpm install --frozen-lockfile
pnpm build:worker
pnpm exec wrangler dev --local
```

打开 Wrangler 输出的本机地址。使用示范故事无需配置外部模型。服务端按需配置 DeepSeek 文字生成、OpenAI 封面生成以及 Workers AI 语音绑定。密钥保留在服务端，不要写入仓库或浏览器代码。正式部署需满足 [Wrangler 配置](wrangler.jsonc) 中的绑定与密钥要求。

```bash
pnpm --filter @telltale/web test
pnpm check
```

完整检查包含类型、静态检查、格式、单元测试、集成测试和构建。数据库兼容测试会启动本地测试副本集。健康检查见 `/health/live` 与 `/health/ready`，当前服务能力见 `/api/v1/capabilities`。

[产品需求](docs/telltale-prd.md) · [技术规格](docs/telltale-spec.md)

## English

TellTale English turns a story told in Chinese into a bilingual picture book for a small group. A volunteer can lead a 20-, 25- or 30-minute lesson on one shared device. Start with [The Crow and the Pitcher](https://telltale.cc.cd/course?sample=crow-pitcher), read twice, act out a new ending, try three questions and save the group's book as a PNG or printable PDF. Allow one extra minute for a group summary. Use fictional details and keep children's identities out of the lesson.

[English home](https://telltale.cc.cd/en) · [Teaching guide](https://telltale.cc.cd/guide?lang=en) · [Privacy](https://telltale.cc.cd/privacy?lang=en)
