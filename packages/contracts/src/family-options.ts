// 此模块只包含界面选项，不引入服务端家庭校验器或私人资料。
export const FAMILY_POLICY_VERSION = 'family-2026-12-10';
export const FAMILY_AVATARS = [
  { id: 'cat', label: '小猫', icon: '🐱' },
  { id: 'dog', label: '小狗', icon: '🐶' },
  { id: 'rabbit', label: '兔子', icon: '🐰' },
  { id: 'bear', label: '小熊', icon: '🐻' },
  { id: 'fox', label: '狐狸', icon: '🦊' },
  { id: 'owl', label: '猫头鹰', icon: '🦉' },
] as const;
export const FAMILY_CONSENTS = [
  {
    kind: 'learningRecords',
    title: '学习记录',
    purpose: '保存儿童昵称、学习设置及后续课程记录，用于查看进步和安排复习。',
    service: '由 TellTale 在 OpenGust 部署的家庭存储中保存。',
    withdrawal: '撤回后删除本家庭全部儿童档案，停止长期记录；仍可使用临时课堂。',
  },
  {
    kind: 'adultVoice',
    title: '成人语音录入',
    purpose: '由成人主动录音，确认发送后用于故事文字录入。',
    service: '录音先在本页试听。成人再次确认后，音频由 OpenAI 转为文字，TellTale 不保存录音文件。',
    withdrawal: '撤回后禁止家庭语音处理；仍可输入文字。',
  },
  {
    kind: 'artworkSharing',
    title: '作品分享',
    purpose: '由成人选择作品及接收人，再确认分享范围和有效期。',
    service:
      '请分开转交链接和一次性接收码。系统验证持有码的浏览器，无法核实接收人的真实身份。开启授权不会自动分享。',
    withdrawal: '撤回后禁止家庭作品分享；仍可学习和下载自己的课堂作品。',
  },
] as const;
