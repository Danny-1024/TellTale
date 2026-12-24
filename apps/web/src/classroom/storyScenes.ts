import type { LessonData, LessonSentence } from '@telltale/contracts';

export function line(en: string, zh: string): LessonSentence {
  return { en, zh };
}
export interface Adventure {
  pivot: number;
  question: string;
  clues: [LessonSentence, LessonSentence];
  response: LessonSentence;
  reflection: LessonSentence;
  endings: [LessonSentence, LessonSentence];
}

// Each optional scene follows the indicated original line. The storybook keeps its original ending.
const adventures: Record<string, Adventure> = {
  'red-ball': {
    pivot: 2,
    question: '红球滚走了。我们先去哪里找？',
    clues: [
      line('Is it behind the tree?', '它在树后面吗？'),
      line('Is it behind the bench near the tree?', '它在树旁的长椅后面吗？'),
    ],
    response: line('I see something red!', '我看到了红色的东西！'),
    reflection: line(
      'A hat is red too, so we need another clue.',
      '帽子也是红的，我们还需要另一条线索。',
    ),
    endings: [
      line('Now the ball is behind the tree!', '这回球藏在树后面！'),
      line('A puppy brings the ball back.', '小狗把球叼回来了。'),
    ],
  },
  'hare-tortoise': {
    pivot: 2,
    question: '赛道上传来什么声音？请模仿给大家听。',
    clues: [
      line('The crowd cheers for the hare.', '大家都在为野兔加油。'),
      line('Tiny steps tap on the path.', '小路上响起了轻轻的脚步声。'),
    ],
    response: line('“I have plenty of time,” thinks the hare.', '野兔心想：“我还有好多时间。”'),
    reflection: line('When he opens his eyes, the race is over.', '它睁开眼时，比赛已经结束了。'),
    endings: [
      line('They run together the next day.', '第二天，它们一起跑步。'),
      line('The hare asks for a walking lesson.', '野兔请乌龟教它走路。'),
    ],
  },
  'lion-mouse': {
    pivot: 3,
    question: '什么线索能让小老鼠发现被困的狮子？',
    clues: [
      line('A loud roar shakes the leaves.', '一声吼叫震动了树叶。'),
      line('A long tail sticks out.', '一条长尾巴露在外面。'),
    ],
    response: line('“My teeth are small but sharp!”', '“我的牙齿很小，但很锋利！”'),
    reflection: line(
      '“I never knew a tiny friend could help so much!”',
      '“我没想到小小的朋友能帮这么大的忙！”',
    ),
    endings: [
      line('The lion gives the mouse a ride.', '狮子驮着老鼠走了一程。'),
      line('Together they remove the broken net.', '它们一起把破网收走了。'),
    ],
  },
  'crow-pitcher': {
    pivot: 2,
    question: '乌鸦是怎样想到用小石子的？',
    clues: [
      line('A pebble rolls across the sand.', '一颗小石子滚过沙地。'),
      line('A bird drops a stone nearby.', '一只鸟在旁边丢下一颗石头。'),
    ],
    response: line('“What if I fill the bottom?”', '“如果我把底部填起来呢？”'),
    reflection: line(
      'Now the crow knows why each little stone matters.',
      '乌鸦终于知道为什么每一颗小石子都重要。',
    ),
    endings: [
      line('The crow shares water with a sparrow.', '乌鸦和麻雀分享了水。'),
      line('The crow teaches a friend this trick.', '乌鸦把办法教给了朋友。'),
    ],
  },
  'fox-grapes': {
    pivot: 1,
    question: '什么让狐狸特别想尝尝葡萄？',
    clues: [
      line('One purple grape shines in the sun.', '一颗紫葡萄在阳光下闪闪发亮。'),
      line('A sweet smell fills the air.', '空气里飘着一股甜味。'),
    ],
    response: line('“Can I get just one?”', '“我能摘到一颗吗？”'),
    reflection: line(
      'How can he know the taste without trying one?',
      '一颗也没尝，它怎么知道是什么味道呢？',
    ),
    endings: [
      line('A bird drops a grape for him.', '小鸟丢给它一颗葡萄。'),
      line('He returns with a tall friend.', '它带着一个高个子朋友回来了。'),
    ],
  },
  'park-morning': {
    pivot: 3,
    question: '球滚到哪里去了？',
    clues: [
      line('The ball rolls under a bench.', '球滚到了长椅下面。'),
      line('The ball lands beside a tree.', '球落在一棵树旁。'),
    ],
    response: line('“Can you see it, Mom?”', '“妈妈，你看得见它吗？”'),
    reflection: line('Ming knows the dog wants to play again.', '小明知道小狗还想再玩一次。'),
    endings: [
      line('Ming rolls it back to the dog.', '小明把球滚回小狗身边。'),
      line('Mom joins the game too.', '妈妈也加入了游戏。'),
    ],
  },
  'family-dinner': {
    pivot: 2,
    question: '晚饭前，厨房里还缺什么？',
    clues: [
      line('One bowl is missing.', '少了一个碗。'),
      line('We need one more spoon.', '我们还需要一把勺子。'),
    ],
    response: line('“Try the top shelf,” says Mom.', '妈妈说：“到最上层的架子找找。”'),
    reflection: line(
      'Everyone helped, so dinner tastes even better.',
      '大家都帮了忙，这顿晚饭就更香了。',
    ),
    endings: [
      line('Ana tells her own story next.', '接下来安娜讲了自己的故事。'),
      line('They save some rice for tomorrow.', '他们留了些米饭明天吃。'),
    ],
  },
  'school-day': {
    pivot: 2,
    question: '哪一页让莉莉的朋友想画一幅画？',
    clues: [
      line('A furry tail fills the page.', '一条毛茸茸的尾巴占满了书页。'),
      line('Two green eyes look up.', '一双绿眼睛抬头看。'),
    ],
    response: line('“Whose eyes are on the next page?”', '“下一页是谁的眼睛呢？”'),
    reflection: line(
      'They wonder how to turn a picture into a story.',
      '她们在想怎样把一幅画变成故事。',
    ),
    endings: [
      line('They make a picture book together.', '她们一起做了一本绘本。'),
      line('Lily acts like the little cat.', '莉莉模仿起了小猫。'),
    ],
  },
  'small-pet': {
    pivot: 2,
    question: '是谁在发出声音？',
    clues: [
      line('A bubble pops in the fish tank.', '鱼缸里一个泡泡破了。'),
      line('The fish splashes its tail.', '小鱼用尾巴拍出水花。'),
    ],
    response: line('“Someone else is hungry too!”', '“还有谁也饿了！”'),
    reflection: line(
      'Ben listens until all he can hear is a purr.',
      '本静静地听，直到只听得见呼噜声。',
    ),
    endings: [
      line('Ben draws both pets together.', '本把两只宠物画在一起。'),
      line('Ben sings a quiet bedtime song.', '本轻声唱了一首摇篮曲。'),
    ],
  },
  'after-rain': {
    pivot: 2,
    question: '雨伞前出现了什么，让安娜停下脚步？',
    clues: [
      line('A little frog hops across the path.', '小青蛙跳过小路。'),
      line('A paper boat floats by.', '一只纸船漂了过来。'),
    ],
    response: line('“How can I keep my shoes dry?”', '“怎样才能不弄湿鞋呢？”'),
    reflection: line(
      'The wet road shines with all the colors of the sky.',
      '湿漉漉的路面映出了天空的各种颜色。',
    ),
    endings: [
      line('Ana paints the rainbow at home.', '安娜回家画下了彩虹。'),
      line('Ana counts the colors with a friend.', '安娜和朋友一起数彩虹的颜色。'),
    ],
  },
  'happy-weekend': {
    pivot: 1,
    question: '奶奶给利奥准备了什么惊喜？',
    clues: [
      line('Grandma has a basket of apples.', '奶奶有一篮苹果。'),
      line('Leo smells warm chocolate.', '利奥闻到了热巧克力的香味。'),
    ],
    response: line('“What can we bake today?”', '“我们今天可以烤点什么呢？”'),
    reflection: line(
      'The picture shows everything they did together that day.',
      '画上有他们那天一起做的所有事情。',
    ),
    endings: [
      line('Grandma puts it on the wall.', '奶奶把画贴在墙上。'),
      line('They send the picture to Grandpa.', '他们把画寄给了爷爷。'),
    ],
  },
};

export function adventure(lesson: LessonData): Adventure {
  if (lesson.sampleId && Object.hasOwn(adventures, lesson.sampleId))
    return adventures[lesson.sampleId]!;
  const [a, b] = lesson.words;
  return {
    pivot: 1,
    question: '邀请一位小小探险家走进故事。先找到哪个词？',
    clues: [
      line('“' + a!.word + '!” A voice whispers.', '有人轻声说：“' + a!.meaning + '！”'),
      line('“' + b!.word + '!” A voice calls.', '有人大声喊：“' + b!.meaning + '！”'),
    ],
    response: line('“Let’s follow that clue!”', '“我们跟着这条线索走吧！”'),
    reflection: line(
      'We find the clue again as we tell our story.',
      '我们重讲故事时又发现了这条线索。',
    ),
    endings: [
      line('We draw a map of our adventure.', '我们画出了这场冒险的地图。'),
      line('We invite a new friend to join.', '我们邀请了一位新朋友加入。'),
    ],
  };
}
