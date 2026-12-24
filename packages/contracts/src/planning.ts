import type { GradeBand, LessonPlanRequest, LessonPlanResponse, PlanDuration } from './lesson.js';

export const PLAN_STEPS = [
  '看图猜一猜',
  '一起编开头',
  '跟着线索读',
  '合作闯关',
  '小小剧场',
  '带走一句话',
] as const;

export const PLAN_TIMES: Record<
  PlanDuration,
  readonly [number, number, number, number, number, number]
> = {
  20: [2, 3, 6, 4, 3, 2],
  25: [3, 4, 7, 5, 4, 2],
  30: [3, 5, 8, 6, 5, 3],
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
  const rounds = minutes === 20 ? '三轮' : minutes === 25 ? '四轮' : '五轮';
  const activities: [string, string, string][] = [
    [
      `展示封面，让大家先静静找一处细节。数到三，一起指出来。${lead}。`,
      `想到「${theme}」，画面里什么最吸引你？`,
      '老师先指一个细节，请伙伴找一个不一样的。',
    ],
    [
      `让大家商量主角从哪里出发、发生了什么。${minutes === 20 ? '选一个开头。' : '听完两种想法，投票选一条线索。'}`,
      '如果我们也进到故事里，会先去哪里？',
      '直接采用备选故事，给主角换一个昵称。',
    ],
    [read, prompt, '由志愿者带读，只保留开头、转折和结尾三幕。'],
    [
      `完成${rounds}合作挑战。每人先用手势表示答案，再由本轮代表操作。${minutes === 30 ? '最后请伙伴出一道新题。' : ''}`,
      '能给伙伴一个提示，先不说出答案吗？',
      '请一人读词，其他人指图。换个词再交换角色。',
    ],
    [
      minutes === 20
        ? '两人一组，一人问一句，另一人表演最后一幕。'
        : minutes === 25
          ? '给故事换一个结尾。分配问答和旁白角色，演完后请观众猜。'
          : '两组分别设计一个结局并演出，请观众比较两种结局的线索。',
      '如果换成你，最后一句会怎么说？',
      '害羞的伙伴负责动作表演，老师当旁白。',
    ],
    [
      '每人说出一个词、一句新台词或指一幅图。选出小组最喜欢的一句，放进绘本。',
      '你想把哪一句讲给家人听？',
      '老师读词，让每位伙伴独立用动作回应。',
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
