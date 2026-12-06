/**
 * IPIP-50 Big Five (public domain)
 * Source: https://ipip.ori.org/New_IPIP-50-item-scale.htm
 * Keying: https://ipip.ori.org/newBigFive5broadKey.htm
 * Chinese text: product translation (not official NEO).
 *
 * Factors: E Extraversion, A Agreeableness, C Conscientiousness,
 * ES Emotional Stability, O Intellect/Imagination (shown as 开放性)
 * keyed: '+' forward 1–5, '-' reverse 5–1
 */

export const LIKERT = [
  { value: 1, label: '非常不准确' },
  { value: 2, label: '比较不准确' },
  { value: 3, label: '不确定' },
  { value: 4, label: '比较准确' },
  { value: 5, label: '非常准确' },
];

export const FACTORS = [
  { id: 'E', name: '外向性', en: 'Extraversion' },
  { id: 'A', name: '宜人性', en: 'Agreeableness' },
  { id: 'C', name: '尽责性', en: 'Conscientiousness' },
  { id: 'ES', name: '情绪稳定', en: 'Emotional Stability' },
  { id: 'O', name: '开放性', en: 'Intellect/Imagination' },
];

/** Official questionnaire order (1–50) */
export const ipipItems = [
  { id: 1, en: 'Am the life of the party.', zh: '我是聚会里最活跃、最带动气氛的那个人。', factor: 'E', keyed: '+' },
  { id: 2, en: 'Feel little concern for others.', zh: '我对别人的事不太关心。', factor: 'A', keyed: '-' },
  { id: 3, en: 'Am always prepared.', zh: '我总是准备充分。', factor: 'C', keyed: '+' },
  { id: 4, en: 'Get stressed out easily.', zh: '我很容易感到压力很大。', factor: 'ES', keyed: '-' },
  { id: 5, en: 'Have a rich vocabulary.', zh: '我词汇量丰富。', factor: 'O', keyed: '+' },
  { id: 6, en: "Don't talk a lot.", zh: '我话不多。', factor: 'E', keyed: '-' },
  { id: 7, en: 'Am interested in people.', zh: '我对人感兴趣。', factor: 'A', keyed: '+' },
  { id: 8, en: 'Leave my belongings around.', zh: '我常把东西随手乱放。', factor: 'C', keyed: '-' },
  { id: 9, en: 'Am relaxed most of the time.', zh: '大多数时候我都很放松。', factor: 'ES', keyed: '+' },
  { id: 10, en: 'Have difficulty understanding abstract ideas.', zh: '我理解抽象概念有困难。', factor: 'O', keyed: '-' },
  { id: 11, en: 'Feel comfortable around people.', zh: '和人在一起时我感到自在。', factor: 'E', keyed: '+' },
  { id: 12, en: 'Insult people.', zh: '我会当面冒犯或挖苦别人。', factor: 'A', keyed: '-' },
  { id: 13, en: 'Pay attention to details.', zh: '我注重细节。', factor: 'C', keyed: '+' },
  { id: 14, en: 'Worry about things.', zh: '我常为各种事情担心。', factor: 'ES', keyed: '-' },
  { id: 15, en: 'Have a vivid imagination.', zh: '我想象力很丰富。', factor: 'O', keyed: '+' },
  { id: 16, en: 'Keep in the background.', zh: '我习惯待在不显眼的地方。', factor: 'E', keyed: '-' },
  { id: 17, en: "Sympathize with others' feelings.", zh: '我能同情他人的感受。', factor: 'A', keyed: '+' },
  { id: 18, en: 'Make a mess of things.', zh: '我做事常常弄得一团糟。', factor: 'C', keyed: '-' },
  { id: 19, en: 'Seldom feel blue.', zh: '我很少情绪低落。', factor: 'ES', keyed: '+' },
  { id: 20, en: 'Am not interested in abstract ideas.', zh: '我对抽象想法不感兴趣。', factor: 'O', keyed: '-' },
  { id: 21, en: 'Start conversations.', zh: '我会主动开启对话。', factor: 'E', keyed: '+' },
  { id: 22, en: "Am not interested in other people's problems.", zh: '我对别人的烦恼不感兴趣。', factor: 'A', keyed: '-' },
  { id: 23, en: 'Get chores done right away.', zh: '杂事我会马上做完。', factor: 'C', keyed: '+' },
  { id: 24, en: 'Am easily disturbed.', zh: '我很容易被打扰、心里不宁。', factor: 'ES', keyed: '-' },
  { id: 25, en: 'Have excellent ideas.', zh: '我常有很好的想法。', factor: 'O', keyed: '+' },
  { id: 26, en: 'Have little to say.', zh: '我没什么话可说。', factor: 'E', keyed: '-' },
  { id: 27, en: 'Have a soft heart.', zh: '我心肠软。', factor: 'A', keyed: '+' },
  { id: 28, en: 'Often forget to put things back in their proper place.', zh: '我常忘记把东西放回原处。', factor: 'C', keyed: '-' },
  { id: 29, en: 'Get upset easily.', zh: '我很容易心烦意乱。', factor: 'ES', keyed: '-' },
  { id: 30, en: 'Do not have a good imagination.', zh: '我想象力不怎么样。', factor: 'O', keyed: '-' },
  { id: 31, en: 'Talk to a lot of different people at parties.', zh: '在聚会上我会和很多人聊天。', factor: 'E', keyed: '+' },
  { id: 32, en: 'Am not really interested in others.', zh: '我对别人其实不太感兴趣。', factor: 'A', keyed: '-' },
  { id: 33, en: 'Like order.', zh: '我喜欢井井有条。', factor: 'C', keyed: '+' },
  { id: 34, en: 'Change my mood a lot.', zh: '我情绪变化很大。', factor: 'ES', keyed: '-' },
  { id: 35, en: 'Am quick to understand things.', zh: '我理解事物很快。', factor: 'O', keyed: '+' },
  { id: 36, en: "Don't like to draw attention to myself.", zh: '我不喜欢把自己变成众人焦点。', factor: 'E', keyed: '-' },
  { id: 37, en: 'Take time out for others.', zh: '我会专门抽出时间帮别人。', factor: 'A', keyed: '+' },
  { id: 38, en: 'Shirk my duties.', zh: '我会推卸自己该做的事。', factor: 'C', keyed: '-' },
  { id: 39, en: 'Have frequent mood swings.', zh: '我情绪起伏频繁。', factor: 'ES', keyed: '-' },
  { id: 40, en: 'Use difficult words.', zh: '我常用比较难的词。', factor: 'O', keyed: '+' },
  { id: 41, en: "Don't mind being the center of attention.", zh: '我不介意成为众人目光的中心。', factor: 'E', keyed: '+' },
  { id: 42, en: "Feel others' emotions.", zh: '我能体会到别人的情绪。', factor: 'A', keyed: '+' },
  { id: 43, en: 'Follow a schedule.', zh: '我按日程安排做事。', factor: 'C', keyed: '+' },
  { id: 44, en: 'Get irritated easily.', zh: '我很容易被惹恼。', factor: 'ES', keyed: '-' },
  { id: 45, en: 'Spend time reflecting on things.', zh: '我会花时间反思事情。', factor: 'O', keyed: '+' },
  { id: 46, en: 'Am quiet around strangers.', zh: '在陌生人面前我很安静。', factor: 'E', keyed: '-' },
  { id: 47, en: 'Make people feel at ease.', zh: '我能让人感到放松自在。', factor: 'A', keyed: '+' },
  { id: 48, en: 'Am exacting in my work.', zh: '我对工作要求严格、精益求精。', factor: 'C', keyed: '+' },
  { id: 49, en: 'Often feel blue.', zh: '我经常情绪低落。', factor: 'ES', keyed: '-' },
  { id: 50, en: 'Am full of ideas.', zh: '我满脑子都是想法。', factor: 'O', keyed: '+' },
];

export const FACTOR_ITEM_IDS = {
  E: [1, 6, 11, 16, 21, 26, 31, 36, 41, 46],
  A: [2, 7, 12, 17, 22, 27, 32, 37, 42, 47],
  C: [3, 8, 13, 18, 23, 28, 33, 38, 43, 48],
  ES: [4, 9, 14, 19, 24, 29, 34, 39, 44, 49],
  O: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
};
