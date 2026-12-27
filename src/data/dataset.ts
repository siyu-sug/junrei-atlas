import type { Appearance, Location, Work } from './types';
import { WORKS } from './works';
import { LOCATIONS } from './locations';
import { CONAN_LOCATIONS } from './conanLocations';
import { PLACE_IMAGES } from './placeImages';
import { YOUR_NAME_LOCATIONS } from './yourNameLocations';
import { DRAGON_RAJA_APPEARANCES } from './scenes/dragonRaja';
import { CONAN_APPEARANCES } from './scenes/conan';
import { YOUR_NAME_APPEARANCES } from './scenes/yourName';

export interface Dataset {
  works: Work[];
  locations: Location[];
  appearances: Appearance[];
}

/**
 * 全站唯一的数据入口。
 * 新地点在 locations.ts / *Locations.ts 中登记一次，场景只引用 locationId。
 */
export const DATASET: Dataset = {
  works: WORKS,
  locations: [...LOCATIONS, ...CONAN_LOCATIONS, ...YOUR_NAME_LOCATIONS].map((location) => ({
    ...location,
    image: location.image ?? PLACE_IMAGES[location.id] ?? null,
  })),
  appearances: [...DRAGON_RAJA_APPEARANCES, ...CONAN_APPEARANCES, ...YOUR_NAME_APPEARANCES],
};

export const SOURCE_NOTES = [
  {
    label: '文本依据',
    detail: '江南《龙族Ⅲ：黑月之潮》上、中、下三册；情节概述与章节名为考据整理，少数短引已标注说话人与章节。',
  },
  {
    label: '《龙族》作者资料',
    detail: '江南《龙族旅游地图——日本篇》（2017-04-26，搜狐）确认了侯布雄、海萤人工岛、G-Cans 等现实关联。',
    links: [
      { label: '搜狐原文', url: 'https://m.sohu.com/a/136619459_661700/' },
    ],
  },
  {
    label: '《龙族》考据参考',
    detail: '社区项目 eoncyrus-lab/longzu-map 的逐章核对表与「书里 × 现实」辨析；本站在此基础上重新整理、精简并重写文案。',
    links: [
      { label: 'GitHub 项目', url: 'https://github.com/eoncyrus-lab/longzu-map' },
    ],
  },
  {
    label: '《柯南》作品资料',
    detail: '青山刚昌《名侦探柯南》原作漫画、读卖电视台 / TMS 的 TV 动画与东宝发行的剧场版。场景按 TV 集数或剧场版标题整理，情节为原创概述；播出集数与译名可能因版本不同。',
    links: [
      { label: '读卖电视台官方作品页', url: 'https://www.ytv.co.jp/conan/' },
    ],
  },
  {
    label: '《柯南》圣地参考',
    detail: 'にじめん《アニメ『名探偵コナン』に登場した全国の観光地まとめ》（2025-08-20 更新）、Anime!Anime!《劇場版『名探偵コナン』聖地巡礼スポットまとめ》（2025-08-02）与长野县观光机构的柯南取景地专题；具体地点与开放信息以各设施官网为准。',
    links: [
      { label: 'にじめん', url: 'https://nijimen.kusuguru.co.jp/topics/429461' },
      { label: 'Anime!Anime!', url: 'https://www.animatetimes.com/news/details.php?id=1753835695' },
      { label: 'Go!长野', url: 'https://www.go-nagano.net/zh-hans/trip-idea/conan' },
    ],
  },
  {
    label: '《你的名字。》资料',
    detail: '新海诚《你的名字。》（2016）电影本身的场景与设定；取景地参考 Screen Pilgrimage 的《你的名字。》条目与日本取景地整理，并区分现实取景地、粉丝整理的原型候选和虚构的糸守町。',
    links: [
      { label: 'Screen Pilgrimage', url: 'https://screenpilgrimage.com/zh-Hans/title/your-name/' },
      { label: '维基百科', url: 'https://zh.wikipedia.org/wiki/%E4%BD%A0%E7%9A%84%E5%90%8D%E5%AD%97%E3%80%82' },
    ],
  },
  {
    label: '行政边界',
    detail: '国土交通省「国土数値情報（行政区域データ）」N03（2026-01-01）：都道府县边界使用 Maderaojen Geodata Catalog 的高精度版；市区町村边界使用 iHideck/geojson 的 medium 版（保留拓扑、约 200m 简化）。两者均为 CC BY 4.0，本站仅作展示与视野裁剪。',
    links: [
      { label: '高精度都道府县', url: 'https://geo.maderaojen.me/en/' },
      { label: '市区町村边界', url: 'https://github.com/iHideck/geojson' },
      { label: '国土交通省', url: 'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html' },
    ],
  },
  {
    label: '街道底图',
    detail: '放大到街道尺度后按需加载国土地理院淡色地图（pale）瓦片，叠加道路、铁路、建筑轮廓、地形起伏与日文注记；瓦片加载失败或离线时自动回退到本地矢量底图。',
    links: [
      { label: '地理院地图', url: 'https://maps.gsi.go.jp/' },
      { label: '利用规约', url: 'https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html' },
    ],
  },
  {
    label: '场景插画',
    detail: '100 张地点主图由 gpt-image-2.6-flare 依据各地点特征生成，统一为水彩 / 水粉气质的文学旅行插画。它们是 AI 艺术演绎，不是实景照片，也不应当作建筑、地形或路线的精确参考；虚构地点的画面纯属想象。',
  },
];
