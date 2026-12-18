# TellTale English

TellTale English 是面向 7–12 岁儿童的英语故事学习 Web 应用。成人可以从经典故事库选书，或把虚构的中文故事转化为英语学习材料，审核后交给孩子阅读和练习。

在线体验：[TellTale English](https://telltale.danny-dev.workers.dev/)

Cloudflare 部署通过 `AI` 绑定调用 Whisper 和 Aura。保持 Workers Free 套餐，每天最多预扣 8,000 Neurons，按北京时间 08:00 重置。账号额度共享，其他应用也可能消耗免费用量。语音不可用时可手动输入和带读。请勿升级到按量计费套餐后继续假设免费。

## 版本与入口 / Versions and entry points

**生产基线为 1.8.0。** 此处的 2.0 功能供本地评审，尚未发布或正式试点。下方经典故事、家庭与临时课堂说明保留原版范围。打开本地应用可按下表试用。

**Production baseline: 1.8.0.** The 2.0 preview adds volunteer-led group lessons for children aged 7–12. The pilot is still in preparation. The routes below refer to the local build.

| 使用场景 / Audience                  | 路径 / Route                                 | 操作 / What to try                                                                                                                 |
| ------------------------------------ | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 访客 / Visitors                      | `/zh`, `/en`, `/about`, `/guide`, `/privacy` | 切换语言，查看项目缘起和参与方式。Switch languages and find the contact link on the About page.                                    |
| 演示 / Demo                          | `/demo`, `/demo?lang=en`                     | 用预制故事体验六步课堂，跳步、重来、下载。Try the six-step lesson with prepared materials. No sign-in is required.                 |
| 离线 / Offline                       | `/offline/`                                  | 联网下载并校验教学包，再断网重开同一网址。Download the Chinese teaching kit, check its status and reopen the same address offline. |
| 志愿者 / Volunteers                  | `/teach`                                     | 机构邀请后备课，组织共读，填报独立测评。Use an invitation to prepare a group lesson and record individual assessments in Chinese.  |
| 家庭与临时课堂 / Families and guests | `/family`, `/course`, `/shared`              | 每位成人保管自己的凭证。Use separate adult credentials. A shared item also requires a recipient code.                              |

### 本地教学预览 / Local teaching preview

每组 3–5 名儿童共用一台设备，建议 20–30 分钟。按 8 个主题、3 个年级段准备 24 套示范课。先完成独立前测或记录缺测，再揭示词义。断网时用纸卡，恢复后由志愿者核对录入。小组练习只记录参与情况。

Each group shares one device. Choose one of 24 sample lessons across eight topics and three grade bands. Use paper for individual answers while offline. Group games measure participation. The offline kit includes synthetic narration for local review only. Replace it or confirm redistribution rights before any public release.

请勿在公开问题、截图或日志中附带儿童资料、家庭信息、登录码或下载凭证。离线试用音频的再分发权尚待核准。对外发布前应核准或替换整批音频。

Keep personal records, stories, recordings and credentials out of public issues, screenshots and logs. Use fictional data in local tests.

## 功能

- 经典故事库收录《龟兔赛跑》《狮子和老鼠》《乌鸦喝水》《狐狸和葡萄》，配有双语短句、原版插图、词卡和练习。故事改编自美国国会图书馆收藏的 [1919 年版《伊索寓言》](https://www.loc.gov/item/19014083/)，插图由 Milo Winter 绘制。
- 临时课堂由成人设置六位口令，最长保留 4 小时，连续 15 分钟没有活动后失效。结束后请妥善保管下载的作品。
- 家庭支持多位成人和多名儿童。首位成人保存个人登录码，其他成人通过一次性邀请加入并使用各自的登录码。成人分别授权学习记录、成人录音和作品分享。请勿录入儿童声音或可识别个人的信息。
- 成人可以输入虚构经历或确认发送成人录音，由 OpenAI 转写。成人编辑和确认后，DeepSeek 生成分级故事、五张词卡和练习。自编故事按句和词语从内置素材库配图。
- 成人审核故事、配图、词卡、题目、答案和重点词。AI 朗读由 OpenAI 合成。儿童可逐句听读、查看词卡、完成三类练习、请求支持、休息或提前结束。
- 课程提供逐词报告和绘本 PNG。家庭成人再次验证后可查阅所选儿童的学习记录、复习词和陪伴建议，保存绘本，导出包含清单、JSON、CSV 和已保存绘本的 ZIP。
- 选择绘本、课程或某段时间的词语记录后，成人自行分开转交链接与一次性接收码。验证只证明浏览器持有接收码。撤销后停止后续访问，已下载的文件仍由接收人保管。

## 技术与部署

前端使用 Vue 3、TypeScript 和 Vite。原 OpenGust 容器运行 workerd，通过 SQLite Durable Objects 保存课堂与家庭数据。使用单个实例并持久挂载 `/app/.wrangler/state`。课程配图采用 [Google Noto Emoji](https://github.com/googlefonts/noto-emoji/tree/main/svg) 授权素材，经缩放与合成后由 resvg-js 绘制。

## 本地运行

需要 Node.js 24 或以上版本以及 pnpm 10.33.4。

```bash
pnpm install --frozen-lockfile
pnpm build:worker
pnpm exec wrangler dev --local --var TELLTALE_LOCAL_ILLUSTRATIONS:1
```

在命令输出的本地地址访问应用。仅旧容器兼容模式通过本地忽略文件 `.dev.vars` 或容器运行环境注入 `DEEPSEEK_API_KEY` 和 `OPENAI_SPEECH_API_KEY`。语音密钥只用于成人转写和教学朗读。未启用外部图片服务时使用内置素材，不需要配置图片密钥。

## 验证与构建

```bash
pnpm check
pnpm test:worker
pnpm build:worker
```

`pnpm check` 覆盖类型、静态检查、格式、测试与构建。独立数据库兼容测试使用本地测试副本集。线上应用不依赖该数据库。运行 `pnpm --filter @telltale/web test` 验证前端行为。

### Running the preview

Use Node.js 24 and pnpm 10.33.4. From the repository root, run the install, build and local Wrangler commands above. Use the address printed by Wrangler. The web build generates the offline manifest in `apps/web/dist/offline/pack.json`. A Vite source preview alone lacks this build artifact. Service workers require a secure context such as HTTPS or a loopback address.

Vue 3 and Vite serve the interface. The Worker routes requests to SQLite-backed Durable Objects. Institutional records use a separate store from family and guest data. The previous deployment ran one workerd container on OpenGust with a persistent volume mounted at `/app/.wrangler/state`.

Run `pnpm check` for the full suite and `pnpm --filter @telltale/web test` for the standalone web tests. For a focused institution check, run `pnpm test:org` after the build. Run these commands sequentially because integration tests share local ports.

### 本地配置与限制 / Configuration and limits

- `pnpm build:worker` 会生成离线清单。请在 HTTPS 或本机回环地址试用。下载成功后，保留同一浏览器、主机和端口。浏览器清理存储后需要重新下载。
- 机构管理员使用服务端的 `ORG_ADMIN_SECRET` 和 `ORG_TOTP_SECRET`。预览与正式环境隔离。没有机构凭据时可使用公开演示和离线示范课。家庭会话另需 `FAMILY_SESSION_SECRET`。
- Keep keys and one-time code seeds in server-side configuration. Use separate secrets and storage per environment. Keep paid generation disabled for local demonstrations. The prepared demo and offline lessons need no live model calls.
- `/health/live` 检查服务是否响应。缺少供应商配置时 `/health/ready` 可以返回 503。A readiness response alone cannot establish that lessons, credentials, billing or recovery work end to end.

## 产品文档

- [产品需求文档](docs/telltale-prd.md)
- [技术规格文档](docs/telltale-spec.md)
