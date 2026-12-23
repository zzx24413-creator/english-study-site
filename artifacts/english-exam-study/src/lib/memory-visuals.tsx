import React, { useEffect, useState } from 'react';

export type MemoryVisualItem = {
  term: string;
  meaningZh: string;
  imageCategory?: string;
  category?: 'word' | 'phrase';
  memoryImage?: string;
};

type Visual = { emoji: string; label: string; scene: string };

const wordRules: Array<[RegExp, Visual]> = [
  [/\bapple\b|苹果/, { emoji: '🍎', label: '水果', scene: 'fruit' }],
  [/\borange\b|橙子|橘子/, { emoji: '🍊', label: '水果', scene: 'fruit' }],
  [/\bbanana\b|香蕉/, { emoji: '🍌', label: '水果', scene: 'fruit' }],
  [/\bdog\b|puppy|狗/, { emoji: '🐕', label: '动物', scene: 'animal' }],
  [/\bcat\b|猫/, { emoji: '🐈', label: '动物', scene: 'animal' }],
  [/\bbird\b|鸟/, { emoji: '🐦', label: '动物', scene: 'animal' }],
  [/\bfossil\b|化石/, { emoji: '🦴', label: '化石', scene: 'science' }],
  [/\bcomputer\b|计算机|电脑/, { emoji: '💻', label: '科技', scene: 'tech' }],
  [/\binternet\b|网络|互联网/, { emoji: '🌐', label: '网络', scene: 'tech' }],
  [/\bbook\b|书籍|书本/, { emoji: '📚', label: '书籍', scene: 'study' }],
  [/\bschool\b|学校/, { emoji: '🏫', label: '学校', scene: 'study' }],
  [/\bteacher\b|教师|老师/, { emoji: '🧑‍🏫', label: '教师', scene: 'people' }],
  [/\bstudent\b|学生/, { emoji: '🎒', label: '学生', scene: 'study' }],
  [/\bdoctor\b|医生/, { emoji: '🧑‍⚕️', label: '医疗', scene: 'health' }],
  [/\bmedicine\b|药物|药品/, { emoji: '💊', label: '医疗', scene: 'health' }],
  [/\bheart\b|心脏/, { emoji: '❤️', label: '身体', scene: 'health' }],
  [/\bwater\b|水|河流/, { emoji: '💧', label: '水资源', scene: 'water' }],
  [/\briver\b|河/, { emoji: '🏞️', label: '河流', scene: 'water' }],
  [/\bmountain\b|山脉|山峰/, { emoji: '⛰️', label: '地形', scene: 'nature' }],
  [/\bflower\b|花朵|鲜花/, { emoji: '🌷', label: '植物', scene: 'nature' }],
  [/\btree\b|树木/, { emoji: '🌳', label: '植物', scene: 'nature' }],
  [/\bplant\b|植物/, { emoji: '🪴', label: '植物', scene: 'nature' }],
  [/\bcar\b|汽车/, { emoji: '🚗', label: '交通', scene: 'transport' }],
  [/\btrain\b|火车/, { emoji: '🚆', label: '交通', scene: 'transport' }],
  [/\bairplane\b|飞机/, { emoji: '✈️', label: '交通', scene: 'transport' }],
  [/\bhouse\b|房屋|房子/, { emoji: '🏠', label: '家居', scene: 'home' }],
  [/\bchair\b|椅子/, { emoji: '🪑', label: '家具', scene: 'home' }],
  [/\bclock\b|时钟/, { emoji: '🕰️', label: '时间', scene: 'time' }],
  [/\btime\b|时间|时期/, { emoji: '⏳', label: '时间', scene: 'time' }],
  [/\bmoney\b|金钱|货币/, { emoji: '💰', label: '金融', scene: 'business' }],
  [/\bbank\b|银行/, { emoji: '🏦', label: '金融', scene: 'business' }],
  [/\benergy\b|能源|电力/, { emoji: '⚡', label: '能源', scene: 'science' }],
  [/\bfire\b|火焰|燃烧/, { emoji: '🔥', label: '火与热', scene: 'weather' }],
  [/\brain\b|雨水|下雨/, { emoji: '🌧️', label: '天气', scene: 'weather' }],
  [/\bsun\b|太阳|阳光/, { emoji: '☀️', label: '天气', scene: 'weather' }],
  [/\bmusic\b|音乐/, { emoji: '🎵', label: '音乐', scene: 'art' }],
  [/\bpaint\b|绘画|油画/, { emoji: '🎨', label: '艺术', scene: 'art' }],
  [/\bfootball\b|足球/, { emoji: '⚽', label: '运动', scene: 'sport' }],
  [/\bbasketball\b|篮球/, { emoji: '🏀', label: '运动', scene: 'sport' }],
  [/\btravel\b|旅行|旅游/, { emoji: '🧳', label: '旅行', scene: 'travel' }],
  [/\bfood\b|食物|食品/, { emoji: '🍽️', label: '饮食', scene: 'food' }],
  [/\bbread\b|面包/, { emoji: '🍞', label: '饮食', scene: 'food' }],
  [/\bcoffee\b|咖啡/, { emoji: '☕', label: '饮食', scene: 'food' }],
  [/\bsmile\b|微笑/, { emoji: '😊', label: '情绪', scene: 'emotion' }],
  [/\banger\b|愤怒|生气/, { emoji: '😠', label: '情绪', scene: 'emotion' }],
  [/\bidea\b|想法|主意/, { emoji: '💡', label: '思考', scene: 'mind' }],
  [/\bbrain\b|大脑|认知/, { emoji: '🧠', label: '思考', scene: 'mind' }],
  [/\bquestion\b|问题|疑问/, { emoji: '❓', label: '提问', scene: 'mind' }],
  [/\bkey\b|钥匙/, { emoji: '🔑', label: '物品', scene: 'object' }],
  [/\btool\b|工具/, { emoji: '🛠️', label: '工具', scene: 'object' }],
];

const categoryRules: Array<[RegExp, Visual]> = [
  [/生物|动物|植物|农业|畜牧/, { emoji: '🌿', label: '自然与生命', scene: 'nature' }],
  [/人体|生理|健康|疾病|医疗/, { emoji: '🫀', label: '人体与健康', scene: 'health' }],
  [/思考|推理|智慧|心智|记忆|注意|哲学/, { emoji: '🧠', label: '思考与认知', scene: 'mind' }],
  [/土地|地形|自然资源|环境|生态/, { emoji: '🌎', label: '自然环境', scene: 'nature' }],
  [/工具|器械|设备|制造|工业|工厂/, { emoji: '🛠️', label: '工具与制造', scene: 'object' }],
  [/贸易|市场|买卖|商业|公司|经济|金融|银行|价格|财富/, { emoji: '💹', label: '经济与商业', scene: 'business' }],
  [/情绪|情感|心理态度|欲望|性格/, { emoji: '💗', label: '情绪与心理', scene: 'emotion' }],
  [/学科|学术|教育|教学|学习|考试|成绩|书籍|文献|图书馆/, { emoji: '🎓', label: '学习与知识', scene: 'study' }],
  [/交通|运输|车辆|道路|路线|方向|移动/, { emoji: '🚦', label: '交通与出行', scene: 'transport' }],
  [/艺术|音乐|美术|文学|戏剧|影视|娱乐/, { emoji: '🎭', label: '艺术与娱乐', scene: 'art' }],
  [/时间|日期|时期|顺序|频率/, { emoji: '🕰️', label: '时间与顺序', scene: 'time' }],
  [/家庭|亲属|房间|家具|家居|建筑|房屋|住所/, { emoji: '🏡', label: '家庭与建筑', scene: 'home' }],
  [/食物|饮料|饮食|烹饪|厨房/, { emoji: '🥗', label: '食物与烹饪', scene: 'food' }],
  [/水|海洋|河流/, { emoji: '🌊', label: '水域与海洋', scene: 'water' }],
  [/火|光|热|天气|气候|自然现象/, { emoji: '🌤️', label: '天气与自然', scene: 'weather' }],
  [/科学|技术|发明|计算机|软件|互联网|物理|化学|实验/, { emoji: '🔬', label: '科学与技术', scene: 'science' }],
  [/职业|职位|工作|就业|职场|管理/, { emoji: '💼', label: '工作与职业', scene: 'business' }],
  [/国家|民族|地区|城市|乡村|社区|社会|群体|公共事务|外交|国际关系/, { emoji: '🌏', label: '社会与世界', scene: 'world' }],
  [/语言|文字|符号|写|读|出版|媒体|通讯|交流|讨论|协商|说|讲/, { emoji: '💬', label: '语言与交流', scene: 'language' }],
  [/运动|体育|竞赛|比赛/, { emoji: '🏅', label: '运动与竞赛', scene: 'sport' }],
  [/旅行|旅游|行程|空间|位置|距离/, { emoji: '🧭', label: '旅行与空间', scene: 'travel' }],
  [/法律|法规|司法|犯罪|惩罚|监狱|政治|政府|制度|领导|权力/, { emoji: '⚖️', label: '法律与制度', scene: 'civic' }],
  [/数量|数学|计算|度量|形状|尺寸/, { emoji: '📐', label: '数学与度量', scene: 'math' }],
  [/材料|原料|物质|整体|部分|组成/, { emoji: '🧱', label: '材料与结构', scene: 'object' }],
  [/安全|危险|风险|冲突|竞争|斗争|战争|军事/, { emoji: '🛡️', label: '安全与风险', scene: 'safety' }],
  [/宗教|信仰|仪式|信念|观点/, { emoji: '🕊️', label: '信念与文化', scene: 'culture' }],
  [/能源|燃料|电力/, { emoji: '⚡', label: '能源与电力', scene: 'science' }],
  [/成功|失败|结果|变化|发展|趋势|开始|结束|持续/, { emoji: '📈', label: '变化与发展', scene: 'growth' }],
];

const fallbackVisuals: Visual[] = [
  { emoji: '🧩', label: '概念联想', scene: 'mind' },
  { emoji: '🎯', label: '重点概念', scene: 'study' },
  { emoji: '🪄', label: '抽象概念', scene: 'art' },
  { emoji: '🧭', label: '方向与选择', scene: 'travel' },
  { emoji: '🔗', label: '关系与联系', scene: 'language' },
  { emoji: '📦', label: '事物与对象', scene: 'object' },
];


type MemoryPhoto = { url: string; sourceUrl: string; author: string; license: string; alt: string; kind?: 'photo' | 'illustration' | 'user'; senseLabel?: string };

// 首批真实照片：仅收录已核验为 CC0 的 Wikimedia Commons 图片。
// 没有匹配照片的词条继续使用下方语义插画，不会拿一张照片冒充多个词。
const memoryPhotos: Record<string, MemoryPhoto> = {
  apple: {
    url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Apples%20fruit.jpg?width=960',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Apples_fruit.jpg',
    author: 'saf aritravelplus'.replace(' ', ''),
    license: 'CC0',
    alt: '一组真实的红苹果和青苹果',
  },
  dog: {
    url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dog%20IMG%201057.jpg?width=960',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dog_IMG_1057.jpg',
    author: 'JasonAstros123',
    license: 'CC0',
    alt: '真实狗狗照片',
  },
  cat: {
    url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cat%20on%20home.jpg?width=960',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cat_on_home.jpg',
    author: 'FahimHP',
    license: 'CC0',
    alt: '真实猫咪照片',
  },
};

// Every vocabulary item gets an on-demand Commons lookup. Results are cached per session.

type MemoryAsset = MemoryPhoto;

// 词光插画清单：每张图绑定一个明确的中文义项，避免多义词错配。
// 资源来自 Word Atlas，按 CC BY 4.0 使用；页面展示署名、许可和原始文件链接。
const curatedAtlasSenses: Array<[string, string]> = [
  ['library', '图书馆'], ['clothes', '衣服'], ['body', '身体'], ['born', '出生'],
  ['juice', '果汁'], ['river', '河流'], ['horse', '马'], ['lunch', '午饭'],
  ['elephant', '大象'], ['town', '城镇'], ['picture', '图片'], ['child', '孩子'],
  ['hat', '帽子'], ['hotel', '酒店'], ['nose', '鼻子'], ['postcard', '明信片'],
  ['pet', '宠物'], ['fire', '火'], ['doctor', '医生'], ['pizza', '比萨饼'],
  ['student', '学生'], ['gym', '健身房'], ['guitar', '吉他'], ['sun', '太阳'],
  ['banana', '香蕉'], ['camera', '照相机'], ['menu', '菜单'], ['door', '门'],
  ['smile', '笑'], ['room', '房间'], ['newspaper', '报纸'], ['boat', '船'],
  ['hospital', '医院'], ['city', '城市'], ['pig', '猪'], ['football', '足球'],
  ['station', '车站'], ['plane', '飞机'], ['supermarket', '超级市场'],
  ['kitchen', '厨房'], ['music', '音乐'], ['question', '问题'], ['coffee', '咖啡'],
  ['teacher', '教师'], ['flower', '花朵'], ['house', '房子'], ['water', '水'],
  ['bread', '面包'], ['idea', '想法'], ['tree', '树'], ['clock', '时钟'],
  ['chair', '椅子'], ['train', '列车'], ['car', '车'], ['key', '钥匙'],
  ['bank', '银行'], ['computer', '计算机'], ['money', '钱'], ['bird', '鸟'],
  ['mountain', '山'], ['book', '书籍'], ['rain', '雨'], ['tool', '工具'],
  ['brain', '大脑'], ['anger', '愤怒'],
  ['time', '时间'], ['year', '年'], ['world', '世界'], ['job', '工作'],
  ['author', '作者'], ['food', '食物'], ['hour', '小时'], ['market', '市场'],
  ['animal', '动物'], ['hand', '手'], ['art', '艺术'], ['sleep', '睡眠'],
  ['professor', '教授'], ['community', '社区'], ['store', '商店'], ['list', '清单'],
  ['plant', '植物'], ['career', '职业'], ['decade', '十年'], ['earth', '地球'],
  ['night', '夜晚'], ['air', '空气'], ['period', '一段时间'], ['television', '电视'],
  ['disease', '疾病'], ['street', '街道'], ['sport', '体育运动'], ['message', '消息'],
  ['president', '总统'], ['heart', '心'], ['climate', '气候'], ['drink', '喝'],
  ['trade', '交易'], ['exercise', '锻炼'], ['drug', '药'], ['bill', '账单'],
  ['moment', '时刻'], ['weather', '天气'], ['morning', '早晨'], ['summer', '夏天'],
  ['passenger', '乘客'], ['forest', '森林'], ['mail', '邮件'], ['pain', '痛苦'],
  ['cell', '细胞'], ['dinner', '正餐'], ['radio', '收音机'], ['diet', '饮食'],
  ['sugar', '糖'], ['ocean', '海洋'], ['vehicle', '交通工具'], ['park', '公园'],
  ['nurse', '护士'], ['dog', '狗'], ['seat', '座位'], ['signal', '信号'],
  ['bus', '公车'], ['table', '桌子'], ['airport', '机场'], ['planet', '行星'],
  ['blood', '血'], ['engineer', '工程师'], ['secretary', '秘书'], ['switch', '开关'],
  ['cure', '治愈'], ['lawyer', '律师'], ['shoe', '鞋子'], ['fish', '鱼'],
  ['afternoon', '下午'], ['meat', '肉类'], ['star', '星'], ['loan', '贷款'],
  ['breakfast', '早饭'], ['evening', '傍晚'], ['cash', '现金'], ['gene', '基因'],
  ['athlete', '运动员'], ['email', '电子邮件'], ['salary', '薪水'],
  ['satellite', '卫星'], ['telephone', '电话'], ['earthquake', '地震'],
  ['actor', '演员'], ['egg', '蛋'], ['winter', '冬季'], ['weekend', '周末'],
  ['bed', '床'], ['plastic', '塑料'], ['symptom', '症状'], ['protein', '蛋白质'],
  ['continent', '大陆'], ['highway', '公路'], ['document', '文档'],
  ['apartment', '公寓'], ['plate', '盘子'], ['coach', '教练'], ['skin', '皮'],
  ['wind', '风'],
];

const wordAtlasIllustrations: Record<string, MemoryAsset> = Object.fromEntries(
  curatedAtlasSenses.map(([id, senseLabel]) => [
    id,
    {
      kind: 'illustration' as const,
      senseLabel,
      url: `https://0xlei.tech/words/atlas/img/${id}.webp`,
      sourceUrl: `https://github.com/designfuchen/word-atlas/blob/main/public/atlas/img/${id}.webp`,
      author: 'Word Atlas contributors',
      license: 'CC BY 4.0',
      alt: `Word Atlas 英文单词 ${id} 的记忆插画，对应词义：${senseLabel}`,
    },
  ]),
);

function normalizeMeaning(value: string): string {
  return value.replace(/[，,、；;：:\s]/g, '').toLowerCase();
}

function matchesIllustrationSense(meaningZh: string, senseLabel?: string): boolean {
  if (!senseLabel) return false;
  const meaning = normalizeMeaning(meaningZh);
  const sense = normalizeMeaning(senseLabel);
  return Boolean(meaning && sense && meaning.includes(sense));
}

const commonsPhotoCache = new Map<string, Promise<MemoryPhoto | undefined>>();

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();
}

function normalizePhotoText(value: string): string[] {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/[ \t\r\n]+/).filter(Boolean);
}

function findCommonsPhoto(term: string): Promise<MemoryPhoto | undefined> {
  const normalizedTerm = term.trim().toLowerCase();
  const cached = commonsPhotoCache.get(normalizedTerm);
  if (cached) return cached;

  const lookup = (async (): Promise<MemoryPhoto | undefined> => {
    // Search only ordinary English words/phrases. Avoid sending malformed or empty terms.
    if (!/^[a-z][a-z -]{0,79}$/i.test(normalizedTerm)) return undefined;
    const wantedTokens = normalizePhotoText(normalizedTerm);
    if (!wantedTokens.length) return undefined;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 7000);
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: `filemime:bitmap "${normalizedTerm}"`,
        gsrnamespace: '6',
        gsrlimit: '12',
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: '960',
        format: 'json',
        origin: '*',
      });
      const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!response.ok) return undefined;
      const data = await response.json();
      const pages = Object.values(data?.query?.pages || []) as Array<any>;
      for (const page of pages) {
        const info = page.imageinfo?.[0];
        const metadata = info?.extmetadata || {};
        const title = String(page.title || '').replace(/^File:/i, '').replace(/_/g, ' ');
        const searchable = [
          title,
          stripHtml(String(metadata.ObjectName?.value || '')),
          stripHtml(String(metadata.ImageDescription?.value || '')),
        ].join(' ');
        const searchableTokens = normalizePhotoText(searchable);
        // Every meaningful token must occur in the title or descriptive metadata.
        if (!wantedTokens.every((token) => searchableTokens.includes(token))) continue;

        const license = stripHtml(String(metadata.LicenseShortName?.value || ''));
        if (!/^(CC0|CC BY(?:-SA)?(?:[ \t]|$)|Public domain)/i.test(license)) continue;
        const url = info.thumburl || info.url;
        if (!url || !info.descriptionurl) continue;
        const author = stripHtml(String(metadata.Artist?.value || metadata.Credit?.value || 'Wikimedia Commons contributor'));
        return {
          url,
          sourceUrl: info.descriptionurl,
          author: author || 'Wikimedia Commons contributor',
          license,
          alt: stripHtml(String(metadata.ObjectName?.value || title)),
        };
      }
    } catch {
      // Network, timeout, CORS, or API failures fall back to the semantic illustration.
    } finally {
      window.clearTimeout(timeout);
    }
    return undefined;
  })();

  commonsPhotoCache.set(normalizedTerm, lookup);
  return lookup;
}

function getMemoryPhoto(item: MemoryVisualItem): MemoryPhoto | undefined {
  const term = item.term.trim().toLowerCase();
  return memoryPhotos[term];
}

export function getMemoryVisual(item: MemoryVisualItem): Visual {
  const source = `${item.term} ${item.meaningZh}`.toLowerCase();
  const specific = wordRules.find(([pattern]) => pattern.test(source));
  if (specific) return specific[1];
  const category = item.imageCategory || '';
  const categoryMatch = categoryRules.find(([pattern]) => pattern.test(category));
  if (categoryMatch) return categoryMatch[1];
  const key = (category || item.term).split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return fallbackVisuals[key % fallbackVisuals.length];
}

const sceneClass = (scene: string) => `memory-visual-scene-${scene}`;

export function MemoryVisual({ item, compact = false, allowPhotoLookup = true }: { item: MemoryVisualItem; compact?: boolean; allowPhotoLookup?: boolean }) {
  const visual = getMemoryVisual(item);
  const term = item.term.trim().toLowerCase();
  const curatedPhoto = getMemoryPhoto(item);
  const uploadedPhoto: MemoryPhoto | undefined = item.memoryImage ? { url: item.memoryImage, sourceUrl: '', author: '', license: '本地图片', alt: `${item.term} 的专属记忆图片`, kind: 'user' } : undefined;
  const [failedUserImageUrl, setFailedUserImageUrl] = useState<string | undefined>();
  const activeUploadedPhoto = uploadedPhoto && uploadedPhoto.url !== failedUserImageUrl ? uploadedPhoto : undefined;
  const atlasIllustration = wordAtlasIllustrations[term];
  const matchingAtlasIllustration = atlasIllustration && matchesIllustrationSense(item.meaningZh, atlasIllustration.senseLabel) ? atlasIllustration : undefined;
  const curatedAsset = curatedPhoto || matchingAtlasIllustration;
  const [commonsPhoto, setCommonsPhoto] = useState<MemoryAsset | undefined>();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [failedAtlasUrl, setFailedAtlasUrl] = useState<string | undefined>();
  const atlasPhotoFailed = Boolean(matchingAtlasIllustration && matchingAtlasIllustration.url === failedAtlasUrl);
  const [lookupFinished, setLookupFinished] = useState(Boolean(curatedAsset) || !allowPhotoLookup);
  useEffect(() => {
    let active = true;
    setPhotoFailed(false);
    setCommonsPhoto(undefined);
    const hasWorkingCuratedAsset = Boolean(activeUploadedPhoto || curatedPhoto || (matchingAtlasIllustration && !atlasPhotoFailed));
    setLookupFinished(hasWorkingCuratedAsset || !allowPhotoLookup);
    if (allowPhotoLookup && !activeUploadedPhoto && !curatedPhoto && (!matchingAtlasIllustration || atlasPhotoFailed) && term) {
      findCommonsPhoto(term).then((result) => {
        if (active) {
          setCommonsPhoto(result);
          setLookupFinished(true);
        }
      });
    }
    return () => { active = false; };
  }, [term, item.meaningZh, activeUploadedPhoto?.url, curatedPhoto?.url, matchingAtlasIllustration?.url, atlasPhotoFailed, allowPhotoLookup]);

  const photo = activeUploadedPhoto || curatedPhoto || (matchingAtlasIllustration && !atlasPhotoFailed ? matchingAtlasIllustration : commonsPhoto);

  if (photo && !photoFailed) {
    return (
      <div className={`memory-photo-visual ${compact ? 'is-compact' : ''}`} role="group" aria-label={`${item.term}${photo.kind === 'illustration' ? '记忆插画' : photo.kind === 'user' ? '专属图片' : '真实图片'}`}>
        <img src={photo.url} alt={photo.alt} loading="lazy" onError={() => { if (photo.kind === 'illustration') setFailedAtlasUrl(photo.url); else if (photo.kind === 'user') setFailedUserImageUrl(photo.url); else setPhotoFailed(true); }} />
        <div className="memory-photo-caption">
          <span><strong>{item.term}</strong><small>{photo.kind === 'user' ? '我的专属图片 · 本地保存' : photo.kind === 'illustration' ? <>词光记忆插画 · 对应词义：{photo.senseLabel} · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · Word Atlas contributors</> : <>真实照片 · {photo.license} · {photo.author}</>}</small></span>
          {photo.sourceUrl && <a href={photo.sourceUrl} target="_blank" rel="noreferrer" aria-label="查看图片来源与授权">图片来源 ↗</a>}
        </div>
      </div>
    );
  }

  return (
    <div className={`memory-visual ${sceneClass(visual.scene)} ${compact ? 'is-compact' : ''}`} role="img" aria-label={`${item.term}：${lookupFinished ? '暂未找到合适的真实照片，显示语义插画' : '正在寻找真实照片'}`}>
      <span className="memory-visual-orbit memory-visual-orbit-one" />
      <span className="memory-visual-orbit memory-visual-orbit-two" />
      <span className="memory-visual-spark memory-visual-spark-one">✦</span>
      <span className="memory-visual-spark memory-visual-spark-two">✧</span>
      <span className="memory-visual-emoji" aria-hidden="true">{visual.emoji}</span>
      <span className="memory-visual-label">{lookupFinished ? `暂未找到合适实拍图 · ${visual.label}` : `正在寻找“${item.term}”的真实照片…`}</span>
    </div>
  );
}
