import { z } from 'zod';
import {
  GRADE_BAND_OPTIONS,
  type GradeBand,
  type LessonPlanRequest,
  type LessonPlanResponse,
  type LessonPlanStep,
  type PlanDuration,
} from '@telltale/contracts';
import { productPolicy } from './release';

const stepMinutes: Record<PlanDuration, readonly [number, number, number, number]> = {
  20: [3, 7, 5, 5],
  25: [3, 9, 6, 7],
  30: [4, 10, 8, 8],
};

const stepTitles = ['热身开场', '讲故事与词卡', '逐句听读', '小游戏与小绘本'] as const;

const stepSchema = z.strictObject({
  title: z.string().trim().min(1).max(32),
  minutes: z.number().int().positive().max(30),
  action: z.string().trim().min(1).max(200),
  prompt: z.string().trim().min(1).max(160),
  backup: z.string().trim().min(1).max(160),
});

const planOutputSchema = z.strictObject({
  steps: z.array(stepSchema).length(4),
});

const envelopeSchema = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string(),
        message: z.object({ content: z.string().nullable() }),
      }),
    )
    .min(1),
});

export function templateLessonPlan(input: {
  theme: string;
  gradeBand: GradeBand;
  groupSize: number;
  minutes: PlanDuration;
}): LessonPlanResponse {
  const gradeLabel =
    GRADE_BAND_OPTIONS.find((item) => item.value === input.gradeBand)?.label ?? input.gradeBand;
  const durations = stepMinutes[input.minutes];
  const hints: Record<GradeBand, string> = {
    '1-2': '指着图说一个词或跟着拍手读短句',
    '3-4': '轮流读出 1–2 个短句并找出对应词卡',
    '5-6': '尝试用自己的话复述并改写其中一句',
  };
  const steps: LessonPlanStep[] = [
    {
      title: stepTitles[0],
      minutes: durations[0],
      action: `${gradeLabel}（${input.groupSize} 人小组）：用「${input.theme}」热身，先做轻松的开场破冰。`,
      prompt: `提到「${input.theme}」，你最先想到什么画面或声音？`,
      backup: '如果孩子害羞，先由志愿者分享一件自己觉得有趣的小事。',
    },
    {
      title: stepTitles[1],
      minutes: durations[1],
      action: `让孩子轮流说 1–2 句中文故事，或选一张示例图一起编故事，用本页生成 3–5 句英文和 5 张词卡。`,
      prompt: `今天的主角是谁？它在「${input.theme}」里遇到了什么？`,
      backup: '也可以直接打开内置经典示范故事，不卡在构思上。',
    },
    {
      title: stepTitles[2],
      minutes: durations[2],
      action: `逐句点击播放朗读（可慢速重听），带着大家${hints[input.gradeBand]}。不用纠音打分，多鼓励开口。`,
      prompt: '哪一句听起来最有意思？我们一起慢速读两遍吧。',
      backup: '如果网络不便或无声，由志愿者慢速领读并用纸卡核对。',
    },
    {
      title: stepTitles[3],
      minutes: durations[3],
      action:
        '一起完成 3 个小游戏（中译英选择、词义配对、句子填空），最后保存「我的小绘本」并做 1 分钟课后登记。',
      prompt: '今天你最想记住哪一个英文词？想把这张小绘本给谁看？',
      backup: '时间紧张时跳过填空题，直接展示小绘本并留影庆祝。',
    },
  ];
  return {
    theme: input.theme,
    gradeBand: input.gradeBand,
    groupSize: input.groupSize,
    minutes: input.minutes,
    source: 'template',
    steps,
  };
}

export async function generateLessonPlan(
  apiKey: string | undefined,
  input: LessonPlanRequest,
  signal?: AbortSignal,
): Promise<LessonPlanResponse> {
  if (!input.useAI || !apiKey) return templateLessonPlan(input);
  const durations = stepMinutes[input.minutes];
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      redirect: 'manual',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.any([AbortSignal.timeout(12_000), ...(signal ? [signal] : [])]),
      body: JSON.stringify({
        model: productPolicy.lessonModel,
        thinking: { type: 'disabled' },
        response_format: { type: 'json_object' },
        max_tokens: 1200,
        temperature: 0.6,
        stream: false,
        messages: [
          {
            role: 'system',
            content:
              '你是公益英语志愿者的备课助手。请用温和、朴素、可执行的中文，生成 4 个环节的英语故事课大纲：1) 热身开场 2) 讲故事与词卡 3) 逐句听读 4) 小游戏与小绘本。严格只返回 JSON：{"steps":[{"title":string,"minutes":number,"action":string,"prompt":string,"backup":string}]}，共 4 项，不要包含孩子个人隐私信息或商业化话术。',
          },
          {
            role: 'user',
            content: JSON.stringify({
              theme: input.theme,
              gradeBand: input.gradeBand,
              groupSize: input.groupSize,
              totalMinutes: input.minutes,
              stepTitles,
              stepMinutes: durations,
            }),
          },
        ],
      }),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return templateLessonPlan(input);
    }
    const envelope = envelopeSchema.parse(await response.json());
    const choice = envelope.choices[0]!;
    if (choice.finish_reason !== 'stop' || !choice.message.content)
      return templateLessonPlan(input);
    const parsed = planOutputSchema.parse(JSON.parse(choice.message.content));
    const steps: LessonPlanStep[] = parsed.steps.map((step, index) => ({
      title: stepTitles[index]!,
      minutes: durations[index]!,
      action: step.action,
      prompt: step.prompt,
      backup: step.backup,
    }));
    return {
      theme: input.theme,
      gradeBand: input.gradeBand,
      groupSize: input.groupSize,
      minutes: input.minutes,
      source: 'ai',
      steps,
    };
  } catch {
    return templateLessonPlan(input);
  }
}
