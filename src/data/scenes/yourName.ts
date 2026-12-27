import type { Appearance } from '../types';

/**
 * 《你的名字。》的场景。
 * 名古屋站复用《名侦探柯南》已有的 locationId；其余为这部作品新增的地点。
 */
export const YOUR_NAME_APPEARANCES: Appearance[] = [
  {
    locationId: 'itomori',
    workId: 'your-name',
    sceneTitle: '三叶的故乡与那场彗星',
    synopsis:
      '三叶和妹妹四叶、祖母一叶生活在架空的山城糸守町，家里经营宫水神社。她厌倦被小镇注视，许愿下辈子成为东京的帅哥；与此同时，每隔千年造访的彗星正在接近，町民祭与一场即将降临的灾难交织在一起。',
    chapters: ['电影 · 飞驒的山间小镇'],
    characters: ['宫水三叶', '宫水四叶', '宫水一叶', '敕使河原克彦', '名取早耶香'],
    realityCheck:
      '糸守町、宫水神社与带陨石坑的糸守湖都是虚构设定，由飞驒古川、长野诹访湖等现实风景拼合而来；片中 2013 年彗星灾难并非真实事件。',
  },
  {
    locationId: 'shinjuku-station',
    workId: 'your-name',
    sceneTitle: '人潮里的终点站',
    synopsis:
      '新宿站拥挤的换乘人潮，是泷每天生活的背景。三叶第一次进入他的身体，在陌生的东京、陌生的同学与工作里跌跌撞撞，也从这座巨大的车站开始认识他的世界。',
    chapters: ['电影 · 醒来成为另一个人'],
    characters: ['宫水三叶', '立花泷'],
    realityCheck: '新宿站及周边人流是东京日常的现实取景，片中具体的身体互换与日期错位是幻想设定。',
  },
  {
    locationId: 'busta-shinjuku',
    workId: 'your-name',
    sceneTitle: '东京日常与去远方的入口',
    synopsis:
      '新南口上方的高速巴士总站，是泷穿梭东京的日常舞台之一。为了寻找梦里反复出现的小镇，他带着速写本里的湖山和一个模糊地名，和奥寺前辈、藤井司一起踏上前往飞驒的旅程。',
    chapters: ['电影 · 寻找糸守'],
    characters: ['立花泷', '奥寺美纪', '藤井司'],
    realityCheck: 'Busta 新宿与站内人流是真实的东京日常地标；电影中具体的会合地点与镜头经过美术调度。',
  },
  {
    locationId: 'sendagaya-station',
    workId: 'your-name',
    sceneTitle: '泷的上学路',
    synopsis:
      '千驮谷站与国立竞技场一带，是泷每日通学路的一部分。醒来后，他常在熟悉的车站、天桥与山手线人潮中确认自己是谁；那些原本乏味的街景，因为另一颗心的闯入而变得清晰。',
    chapters: ['电影 · 泷的东京日常'],
    characters: ['立花泷', '宫水三叶'],
    realityCheck: '千驮谷站及周边天桥是真实街景，电影将通学路线与身体互换后的日常编排在一起。',
  },
  {
    locationId: 'jingu-gaien',
    workId: 'your-name',
    sceneTitle: '银杏并木下的东京',
    synopsis:
      '神宫外苑的银杏并木与明治神宫周边的街道，被画进泷来往学校与四谷的东京日常。秋季的金色树冠与整齐的大道，也构成三叶在“东京的泷”身体里所见到的、和山里完全不同的城市尺度。',
    chapters: ['电影 · 东京街景'],
    characters: ['立花泷', '宫水三叶'],
    realityCheck: '银杏大道是真实存在的东京地标；影片以它为通勤街景的一部分，并非某一个唯一对话场景的固定机位。',
  },
  {
    locationId: 'national-art-center',
    workId: 'your-name',
    sceneTitle: '美术馆的约会与飞驒的照片',
    synopsis:
      '在泷的身体里，三叶替他和奥寺前辈约好了见面；泷与奥寺在国立新美术馆的倒圆锥建筑与空中咖啡座里约会。约会明明顺利，他却在展览的作品里看见似曾相识的山间小镇，梦中的风景突然有了现实的名字。',
    chapters: ['电影 · 咖啡座的约会'],
    characters: ['立花泷', '奥寺美纪', '宫水三叶'],
    realityCheck: '国立新美术馆与 Salon de Thé ROND 咖啡座真实存在；具体展览、菜单、人物的约会与发现照片的情节属于电影设定。',
  },
  {
    locationId: 'yotsuya-station',
    workId: 'your-name',
    sceneTitle: '四谷的会合与走向须贺町',
    synopsis:
      '四谷站与周边坡道是泷与奥寺前辈会合、前往美术馆的起点，也是他后来反复寻找三叶的街区。电影结尾，长大的两人从新宿与千驮谷方向一路走来，在四谷须贺町一带错身。',
    chapters: ['电影 · 四谷约会', '电影终幕 · 东京重逢'],
    characters: ['立花泷', '奥寺美纪', '宫水三叶'],
    realityCheck: '四谷站与周边坡道、天桥是真实的东京街景；现实中并不存在官方标出的唯一“重逢路线”。',
  },
  {
    locationId: 'yotsuya-motomachi-footbridge',
    workId: 'your-name',
    sceneTitle: '记忆里的天桥',
    synopsis:
      '糸守的记忆像一场醒来就迅速褪色的梦。泷沿着四谷、信浓町一带熟悉的天桥与坡道反复寻找，他记得自己一直在找一个名字，却连为何要找也说不清；只有东京的楼群与栏杆，仍与梦里的风景重叠。',
    chapters: ['电影 · 消失的记忆'],
    characters: ['立花泷'],
    realityCheck: '南元町天桥是真实的人行天桥，影迷根据片中街景将其列入取景线索；它的具体镜头对应属于粉丝整理。',
  },
  {
    locationId: 'shibuya-station-west',
    workId: 'your-name',
    sceneTitle: '涩谷西口的城市切面',
    synopsis:
      '在东京寻找三叶时，泷的足迹也延伸至涩谷站西口天桥。巴士圆环、人行横道与高楼下的人群，构成他熟悉的城市切面；他在喧嚣里追着一个可能根本不存在的名字，也在人海里感到前所未有的孤独。',
    chapters: ['电影 · 寻找记忆'],
    characters: ['立花泷'],
    realityCheck: '涩谷站西口天桥与街景真实存在，是东京多处日常镜头的取景原型之一；电影中的天气与人群为动画美术表现。',
  },
  {
    locationId: 'tokyo-station',
    workId: 'your-name',
    sceneTitle: '不知道名字的小镇，从东京站出发',
    synopsis:
      '为了寻找只在梦里出现的小镇，泷从东京站搭上新干线，和奥寺前辈、藤井司一起向名古屋、飞驒方向出发。他在车上画下记忆中的湖与山，越走越远，也越接近一个早已发生的事实。',
    chapters: ['电影 · 寻找糸守'],
    characters: ['立花泷', '奥寺美纪', '藤井司'],
    realityCheck: '东京站是真实的新干线枢纽；片中车次、座位与天气为剧情服务，旅行前请以铁路运营信息为准。',
  },
  {
    locationId: 'suga-shrine',
    workId: 'your-name',
    sceneTitle: '终幕 · 须贺神社的回头',
    synopsis:
      '多年后，已经工作的泷在东京电车上瞥见似曾相识的少女。两人在四谷须贺神社前的男坂阶梯上错身而过，终于同时回头，问出那句“你的名字是？”——被彗星与时间切断的结，在东京的坡道上重新系紧。',
    chapters: ['电影终幕 · 东京重逢'],
    characters: ['立花泷', '宫水三叶'],
    realityCheck: '须贺神社与男坂阶梯真实存在，是电影结尾的取景地；两人的重逢与台词属于电影剧情，现实没有指定的“重逢分级”。',
  },
  {
    locationId: 'nagoya-station',
    workId: 'your-name',
    sceneTitle: '从新干线到高山本线的转乘',
    synopsis:
      '离开东京站后，泷一行乘新干线抵达名古屋，再转乘 JR 高山本线前往飞驒古川。巨大的换乘人潮与站台广播成为通往山中小镇的中间节点；电影用这条铁路换乘，把东京的日常一路拉向飞驒的山色。',
    chapters: ['电影 · 寻找糸守'],
    characters: ['立花泷', '奥寺美纪', '藤井司'],
    realityCheck: '名古屋站、新干线与高山本线真实存在，这条经由名古屋前往飞驒古川的铁路路线在现实中可行；具体车次与站台以最新时刻表为准。',
  },
  {
    locationId: 'hida-furukawa-station',
    workId: 'your-name',
    sceneTitle: '在飞驒古川，寻找不存在的糸守',
    synopsis:
      '泷、奥寺与藤井司抵达飛騨古川駅，沿着站台、跨线天桥和站前街道向当地人打听糸守町。车站明明陌生，却与记忆中的画面渐渐重合；直到图书馆的旧档案把答案揭开，他们才知道要寻找的并不只是地图上的一个名字。',
    chapters: ['电影 · 飞驒之行'],
    characters: ['立花泷', '奥寺美纪', '藤井司'],
    realityCheck: '飞驒古川站的站房、站台与跨线桥被画进片中，是电影的主要现实取景地之一；站牌与町名并未改成虚构的糸守。',
  },
  {
    locationId: 'setogawa',
    workId: 'your-name',
    sceneTitle: '白墙与鲤鱼：糸守的街景原型',
    synopsis:
      '古川町的濑户川里鲤鱼成群，白墙土藏与町屋沿水而立。泷四处询问时走过的街道，正与梦中的糸守共享相似的屋檐、河渠与山色；现实不等于糸守，却替他留住了那份既视感。',
    chapters: ['电影 · 飞驒之行'],
    characters: ['立花泷', '奥寺美纪', '藤井司'],
    realityCheck: '飞驒古川町的濑户川、白壁土藏与鲤鱼是片中虚构小镇街景的重要灵感来源；电影对街巷做了合并与夸张，不能逐户对应。',
  },
  {
    locationId: 'keta-wakamiya',
    workId: 'your-name',
    sceneTitle: '宫水神社的石阶与山间神社',
    synopsis:
      '三叶与妹妹四叶走过长长的石阶，在宫水神社举行制作口嚼酒、奉纳神乐的古老仪式。粉丝普遍把飞驒古川的山间神社视为石阶与神社氛围的原型候选之一；片中的神社名、御神体与祭祀体系则属于创作设定。',
    chapters: ['电影 · 宫水家的神社'],
    characters: ['宫水三叶', '宫水四叶', '宫水一叶'],
    realityCheck: '气多若宫神社被广泛讨论为宫水神社石阶的原型候选之一，但并非官方唯一认定；神社的原有祭神与片中“产灵”设定不是同一套。',
  },
  {
    locationId: 'hida-library',
    workId: 'your-name',
    sceneTitle: '在旧报纸里找到糸守',
    synopsis:
      '泷与奥寺在飞驒市图书馆翻阅过期刊物与地方资料，终于找到关于糸守町的记录：三年前，彗星碎片坠落，小镇近乎毁灭。阅览室的灯光、书架与安静空气，被细致地画进这场把幻想拽回现实的调查。',
    chapters: ['电影 · 三年前的真相'],
    characters: ['立花泷', '奥寺美纪'],
    realityCheck: '飞驒市图书馆是真实的公共图书馆，其阅览室是泷查阅资料场景的现实原型；片中报纸、地图与灾害记录为虚构道具。',
  },
  {
    locationId: 'suwa-lake',
    workId: 'your-name',
    sceneTitle: '糸守湖的广阔水面',
    synopsis:
      '糸守町围绕陨石湖而建，湖面映着群山的晨昏。现实中，长野县的诹访湖被广泛视为这片湖的主要参考原型之一；电影又为它加上陨石坠落后的环形地形与虚构位置，使糸守湖既是三叶的乡愁，也是灾难的中心。',
    chapters: ['电影 · 糸守湖'],
    characters: ['宫水三叶', '宫水四叶'],
    realityCheck: '诹访湖被普遍视为糸守湖的主要原型之一，最初灵感还包含新海诚故乡附近的其他湖泊；片中糸守湖的陨石坑形状与现实湖形不同。',
  },
  {
    locationId: 'tateishi-park',
    workId: 'your-name',
    sceneTitle: '立石公园俯瞰的湖与小镇',
    synopsis:
      '网络影迷把立石公园俯瞰诹访湖的构图，与电影中从山上望向糸守町和湖面的画面联系在一起。公园本身是真实存在的展望地，湖水、城市轮廓与远山构成与片中相似的层次；但这是粉丝整理的原型联想，制作方未公开逐镜认定。',
    chapters: ['电影 · 从山上看见的糸守'],
    realityCheck: '立石公园与诹访湖展望真实存在；它作为“泷与奥寺俯瞰糸守”的原型属于粉丝推测，并非官方确认的取景地。',
  },
  {
    locationId: 'maedaminami-station',
    workId: 'your-name',
    sceneTitle: '无人站台与糸守站的想象',
    synopsis:
      '前田南站是秋田内陆纵贯铁道上的无人小站，弯曲铁轨、木质候车室和山间背景，与电影中的糸守站形成强烈既视感，因而在粉丝间成为热门原型候选。制作方并未正式认定，去探访时也请把它当作一座仍在使用的乡村车站。',
    chapters: ['电影 · 糸守站', '现实中的原型候选'],
    realityCheck: '前田南站是真实车站，但“糸守站原型”只是粉丝推测，未获官方确认；片中的糸守站属于虚构的糸守町。',
  },
];
