import type { GradeBand, LessonPlanRequest, LessonPlanResponse, PlanDuration } from './lesson.js';

export const PLAN_STEPS = [
  '选年级',
  '讲故事',
  '生成',
  '听读',
  '3 题测验',
  '存绘本图',
  '1 分钟记录',
] as const;
// First six steps are teaching time. The volunteer logs the session afterwards.
export const PLAN_TIMES: Record<
  PlanDuration,
  readonly [number, number, number, number, number, number, 1]
> = {
  20: [1, 4, 1, 7, 5, 2, 1],
  25: [1, 5, 2, 9, 5, 3, 1],
  30: [1, 6, 2, 11, 6, 4, 1],
};
const reading: Record<GradeBand, [string, string]> = {
  '1-2': [
    '看图听短句。请伙伴轮流指图、拍手或做动作，先一起说 3 个词。',
    '你能用动作演一个词，让我来猜吗？',
  ],
  '3-4': [
    '轮读短句，遇见转折先停下，让伙伴猜下一幕。交换提问者，再按顺序讲两件事。',
    '如果你是主角，下一步会做什么？用哪一句问伙伴？',
  ],
  '5-6': [
    '轮流演读对话，选两条线索推测结局，再换成另一个角色复述。',
    '哪条线索支持你的猜测？试着用 because 说明。',
  ],
};

export function templatePlan(
  input: Pick<LessonPlanRequest, 'theme' | 'minutes' | 'gradeBand' | 'groupSize'>,
): LessonPlanResponse {
  const { theme, minutes, gradeBand, groupSize } = input;
  const lead =
    groupSize < 3
      ? '老师和孩子互换角色'
      : groupSize <= 5
        ? '每轮换一位伙伴领讲'
        : '先分小组，组内人人参与，各组轮换代表';
  const [read, prompt] = reading[gradeBand];
  const activities: [string, string, string][] = [
    [
      `确认年级和人数，分配讲述、朗读、操作与表演。 ${lead}。`,
      `今天聊「${theme}」，谁想讲第一句？`,
      '人数少时老师也扮演一个角色。',
    ],
    [
      `从「${theme}」开始。轮流补充主角和地点、遇到的事与解决办法。${minutes === 20 ? '合成一段话。' : '商量两个结局，举手投票。'}`,
      '谁在哪里？接着发生了什么？最后怎么办？',
      '拿出一幅图，每人说一个细节。也可以选故事，猜一猜后面的情节。',
    ],
    [
      '一起猜英文标题，确认双语正文和五个词，图片未就绪可直接听读。',
      '哪个英文词和刚才讲的最有关系？',
      '生成暂不可用时，保留中文草稿，选示范故事。',
    ],
    [
      `先连听，再轮读，最后可演一演。${read}`,
      prompt,
      '志愿者示范朗读，大家用动作复述，可跳过表演。',
    ],
    [
      '只做三题。认词、配对、补句，轮流操作。先讨论，再作答。',
      '哪一句能证明你的答案？',
      '需要时看提示或跳过。加练不计入三题。',
    ],
    [
      '每人说一个词，选一句最喜欢的话和封面，给作品署小组名，保存绘本。',
      '你最想把哪句话讲给家人听？',
      '请一位伙伴读，其他人用动作回应。',
    ],
    [
      '课后由志愿者确认小组汇总，选填参与观察和前后测，不记实名。',
      '哪一步孩子最愿意开口？',
      '无试点暗号时只核对，不提交。',
    ],
  ];
  return {
    theme,
    minutes,
    gradeBand,
    groupSize,
    source: 'template',
    steps: activities.map(([action, prompt, backup], i) => ({
      title: PLAN_STEPS[i]!,
      minutes: PLAN_TIMES[minutes][i]!,
      action,
      prompt,
      backup,
    })),
  };
}
