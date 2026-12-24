import type { LessonData, LessonSentence } from '@telltale/contracts';
import type { SampleId } from '../course/sampleCatalog';
export function line(en: string, zh: string): LessonSentence {
  return { en, zh };
}

interface Guide {
  // One optional new page in each gap between the five recorded pages.
  bridges: [LessonSentence, LessonSentence, LessonSentence, LessonSentence];
  cues: [string, string, string];
  objective: string;
}
const guides: Record<Exclude<SampleId, 'red-ball'>, Guide> = {
  'hare-tortoise': {
    bridges: [
      line('“Will you race me?” asks the tortoise.', '乌龟问：“你愿意和我赛跑吗？”'),
      line('The hare runs far ahead.', '野兔跑到了很远的前面。'),
      line('The tortoise keeps moving, one small step at a time.', '乌龟一步一步，继续往前走。'),
      line('The hare wakes up and runs as fast as he can.', '野兔醒来，拼命往前跑。'),
    ],
    cues: [
      '用两根手指分别演野兔和乌龟的脚步。谁走得慢？',
      '野兔打盹的时候，乌龟该停下来吗？猜猜谁能先到终点。',
      '乌龟走得慢，怎么反而先到了？找一句话证明你的想法。',
    ],
    objective: '比较野兔和乌龟的动作，解释比赛结果。',
  },
  'lion-mouse': {
    bridges: [
      line('“Please let me go!” cries the mouse.', '小老鼠喊道：“请放我走吧！”'),
      line('“One day I will help you,” promises the mouse.', '小老鼠保证：“总有一天我会帮你的。”'),
      line(
        'Hearing the lion roar, the little mouse runs back.',
        '小老鼠听到狮子的吼声，赶了回来。',
      ),
      line('A hole opens in the net.', '网上露出一个洞。'),
    ],
    cues: [
      '一位同伴假装睡着，另一位轻轻吱一声。谁醒了？',
      '狮子的力气这么大，怎么还被网困住了？小老鼠有什么办法？',
      '狮子和老鼠各帮了谁一次？用手比一比它们的大小。',
    ],
    objective: '说出狮子放走老鼠和老鼠回救狮子的前后联系。',
  },
  'crow-pitcher': {
    bridges: [
      line('The crow looks down through the narrow opening.', '乌鸦从窄窄的罐口往下看。'),
      line('Small stones lie beside the pitcher.', '水罐旁有几颗小石子。'),
      line('The stones sink to the bottom, one by one.', '石子一颗颗沉到罐底。'),
      line('Soon the water is near the top.', '很快，水就快到罐口了。'),
    ],
    cues: [
      '做出乌鸦口渴的动作。哪一个词告诉你它很想喝水？',
      '想象手里拿着一颗石子。放进水罐后，用手势猜猜水面会怎样变。',
      '乌鸦没有把头伸得更长，为什么最后能喝到水？',
    ],
    objective: '用动作和英语短句解释石子落下和水面上升。',
  },
  'fox-grapes': {
    bridges: [
      line('“Those grapes look delicious!” thinks the fox.', '狐狸心想：“葡萄看起来真好吃！”'),
      line('The grapes are still too high.', '葡萄还是太高了。'),
      line('He looks up at the grapes once more.', '它又抬头看了一眼葡萄。'),
      line('Not one grape has touched his tongue.', '它的舌头还没碰到一颗葡萄。'),
    ],
    cues: [
      '用手指向高处。狐狸想吃的东西挂在哪里？',
      '试着用手比出狐狸跳的高度。够不到葡萄时，它会怎么说？',
      '狐狸尝过葡萄吗？它说“酸”时是在描述味道，还是在安慰自己？',
    ],
    objective: '对照狐狸做过的事和说过的话，区分事实和猜想。',
  },
  'park-morning': {
    bridges: [
      line('Ming hears a bark near the path.', '小明听见小路边传来狗叫声。'),
      line('A ball rolls past its paws.', '一个球从小狗爪子旁滚过。'),
      line('It stops right at Ming’s feet.', '球正好停在小明脚边。'),
      line('“Do you want this?” Ming asks the dog.', '小明问小狗：“你想要这个吗？”'),
    ],
    cues: [
      '小明和谁一起出门？指一指他们去了哪里。',
      '球滚到了哪里？谁会把它捡起来？',
      '小狗不会说话。哪个动作让你知道它想接着玩？',
    ],
    objective: '表演追球和捡球，读懂小狗的动作。',
  },
  'family-dinner': {
    bridges: [
      line('Ana watches little clouds of steam rise from the pot.', '安娜看见锅里升起一团团热气。'),
      line('“Can I help?” asks Dad.', '爸爸问：“我能帮忙吗？”'),
      line('Grandma takes a seat beside Ana.', '奶奶坐到安娜身旁。'),
      line('Ana laughs at the funny ending.', '安娜听到有趣的结局，笑了。'),
    ],
    cues: [
      '谁在做饭？请两个人一起演一演。',
      '吃饭前还需要谁帮忙？看看桌上缺了什么。',
      '每个人做了一件什么事？你最想帮谁的忙？',
    ],
    objective: '介绍家人分工，讲清楚一顿晚饭的准备过程。',
  },
  'school-day': {
    bridges: [
      line('Her friend is waiting by the classroom door.', '她的朋友正在教室门口等她。'),
      line('“Look at these little paws!” says Lily.', '莉莉说：“看这些小爪子！”'),
      line('Lily holds up the drawing for everyone to see.', '莉莉举起画给大家看。'),
      line('The bell rings for a break.', '下课铃响了。'),
    ],
    cues: [
      '学一学莉莉去学校的动作。她在走还是跑？',
      '如果你也有一张纸，你会画什么来陪伴小猫？',
      '老师夸奖了谁？用故事里的话夸一夸同伴。',
    ],
    objective: '用英语讲读书、画画、玩耍的顺序。',
  },
  'small-pet': {
    bridges: [
      line('It rubs its head against his hand.', '小猫用头蹭了蹭他的手。'),
      line('Ben looks into the fish tank.', '本往鱼缸里看。'),
      line('The fish swims up to catch its food.', '小鱼游上来吃东西。'),
      line('Ben walks quietly over to the bed.', '本轻轻走到床前。'),
    ],
    cues: [
      '不用说话，让同伴猜你演的是哪种宠物。',
      '小猫和小鱼吃的一样吗？轮流演一次照顾它们的动作。',
      '小猫睡着时，说话应该用什么音量？把末句读给它听。',
    ],
    objective: '比较两种宠物，描述本怎样照顾它们。',
  },
  'after-rain': {
    bridges: [
      line('Ana listens to the raindrops tapping on the window.', '安娜听见雨点敲打着窗户。'),
      line('She spots a puddle ahead.', '她看见前面有一个水坑。'),
      line('The rain slows down and finally stops.', '雨慢慢变小，终于停了。'),
      line('Ana looks up at the sky.', '安娜抬头望着天空。'),
    ],
    cues: [
      '用指尖敲出小雨的声音。安娜出门时会带什么？',
      '安娜怎样越过水坑？请只用手势演出来。',
      '彩虹出现以前，天气发生了哪些变化？',
    ],
    objective: '按顺序讲清下雨、出太阳和出现彩虹的过程。',
  },
  'happy-weekend': {
    bridges: [
      line('“Let’s bake something together!” says Grandma.', '奶奶说：“我们一起烤点心吧！”'),
      line('The cake needs time to cool.', '蛋糕需要放凉一会儿。'),
      line(
        'Grandma remembers a tune that goes with the story.',
        '奶奶想起一段和这个故事很配的旋律。',
      ),
      line('Leo picks up his crayons.', '利奥拿起了蜡笔。'),
    ],
    cues: [
      '利奥周末去见谁？和同伴打个招呼。',
      '利奥和奶奶会用哪两种声音讲故事？',
      '如果画出这一天，你会把哪件事画在最中间？',
    ],
    objective: '讲述利奥和奶奶共度周末的三件事。',
  },
};
export function guideFor(lesson: LessonData) {
  const id = lesson.sampleId;
  return lesson.source === 'sample' && id && Object.hasOwn(guides, id)
    ? guides[id as keyof typeof guides]
    : undefined;
}
