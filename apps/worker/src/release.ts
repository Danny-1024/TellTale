// 模型、提示词和数据兼容性版本同时用于实际调用和交付核对。升级需要保留历史审核记录。
export const productPolicy = {
  schemaVersion: 'family-sqlite-2026-12-21',
  promptVersion: 'lesson-2026-12-21',
  safetyPolicy: 'reading-2026-12-21',
  lessonModel: 'deepseek-flash',
  safetyModel: 'deepseek-flash',
  asrModel: 'gpt-transcribe',
  ttsModel: 'gpt-realtime-2.1-mini',
  defaultVoice: 'coral',
} as const;
