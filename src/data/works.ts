import type { Work } from './types';

/**
 * 新作品接入步骤
 * 1. 在这里追加一个 Work（id 必须唯一）。
 * 2. 在 data/scenes 中新建该作品的 Appearance[]，关联已有 locationId。
 *    —— 同一现实地点会复用同一枚图钉，多部作品只在详情里增加一段出处。
 * 3. 把新作品与场景加入 dataset.ts。筛选器、地图标记、统计会自动生效。
 */
export const WORKS: Work[] = [
  {
    id: 'dragon-raja',
    title: '龙族',
    originalTitle: '龍族',
    subtitle: 'Ⅲ 黑月之潮',
    creator: '江南',
    period: '日本篇 · 2011',
    color: '#b33a30',
    tint: '#f4ddd6',
    mark: '龙',
    descriptor: '卡塞尔学院三人组的日本行动，与一场迎着阳光的逃亡。',
  },
  {
    id: 'conan',
    title: '名侦探柯南',
    originalTitle: '名探偵コナン',
    subtitle: '剧场版 × TV 动画',
    creator: '青山刚昌',
    period: '1994—',
    color: '#275d8a',
    tint: '#dce8f2',
    mark: '柯',
    descriptor: '从剧场版到动画原创旅行篇，跟着推理足迹走遍日本。',
  },
  {
    id: 'your-name',
    title: '你的名字。',
    originalTitle: '君の名は。',
    subtitle: '剧场动画',
    creator: '新海诚',
    period: '2016',
    color: '#6b4c9a',
    tint: '#e8def3',
    mark: '名',
    descriptor: '一颗彗星、一根结绳，把飞驒的山间小镇与东京的少年连在一起。',
  },
];
