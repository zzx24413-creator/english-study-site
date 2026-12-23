import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { BarChart3, BookOpen, Bookmark, Download, GraduationCap, Home, ListChecks, NotebookPen, Settings, Upload } from 'lucide-react';
import type { PhotoVocabularyDraft } from '@/components/PhotoVocabularyImport';
import cetData from '@/data/cet-vocabulary.json';
import { blobToDataUrl, dataUrlToBlob, getMemoryImage, putMemoryImage, removeMemoryImage } from '@/lib/image-storage';
import {
  EmptyState, ExamPage, HomePage, MistakesPage, PracticePage, StatsPage, StudyPage,
  VocabularyModal, VocabularyPage, CETVocabularyPage,
} from '@/pages/StudyPages';

type VocabularyItem = {
  id: string; term: string; meaningZh: string; partOfSpeech: string;
  example: string; exampleZh: string; isCustom: boolean; category: 'word' | 'phrase'; memoryImage?:string; imageCategory?:string;
};
type MistakeRecord = { itemId: string; wrongCount: number; correctStreak: number; priority: number; nextReviewAt: string; lastWrongAt: string };
type StudyLog = { date: string; reviewed: number; correct: number; seconds: number };
type ExamResult = { date: string; score: number; total: number; seconds: number; fullPaper?:boolean; subjectiveSubmitted?:number; subjectiveTotal?:number };
type SavedData = { vocabulary: VocabularyItem[]; mistakes: MistakeRecord[]; logs: StudyLog[]; exams: ExamResult[]; deletedSeedIds?: string[] };
type Exercise = { section: string; prompt: string; answer: string; options: string[]; explanation: string; itemId?: string; kind?:'listening'|'reading'|'writing'|'translation'; passage?:string; audioText?:string; points?:number; subjective?:boolean };
type UserAnswer = { prompt: string; selected: string; answer: string; explanation: string };
type CETWord = { term:string; meaning:string; phonetic:string; six:boolean; frequency:number; cefr:string; category:string; spelling:string };
const cetCategoryByTerm = new Map((cetData.words as CETWord[]).map(word => [word.term.toLowerCase(), word.category]));

const seedRows: Array<[string, string, string, string, string]> = [
  ['plague','瘟疫；困扰','noun / verb','The town was hit by a terrible plague.','小镇遭遇了一场可怕的瘟疫。'],
  ['clumsy','笨拙的','adjective','I felt clumsy carrying all the bags.','我提着所有袋子，感觉很笨拙。'],
  ['charity','慈善；慈善机构','noun','The students raised money for a local charity.','学生们为当地一家慈善机构筹款。'],
  ['band','乐队；带子','noun','A small band played in the park.','一支小乐队在公园里演奏。'],
  ['curl','卷曲；卷发','verb / noun','Her hair began to curl in the warm air.','她的头发在温暖的空气中开始卷曲。'],
  ['curler','卷发器','noun','She used a curler before the party.','她在聚会前用了卷发器。'],
  ['strain','拉伤；压力','noun / verb','He felt a strain in his shoulder after lifting the box.','搬起箱子后，他觉得肩膀拉伤了。'],
  ['haul','拖；拉；运送','verb','They had to haul the heavy boat onto the beach.','他们不得不把沉重的小船拖上海滩。'],
  ['donation','捐赠；捐款','noun','Every donation helps the animal shelter.','每一笔捐款都能帮助动物收容所。'],
  ['curb','控制；路缘','verb / noun','The school started a plan to curb food waste.','学校开始制定计划来减少食物浪费。'],
  ['sore','疼痛的；酸痛的','adjective','My feet were sore after the long walk.','长途步行后我的脚很酸痛。'],
  ['ridiculous','荒谬的；可笑的','adjective','It is ridiculous to blame the weather for everything.','把所有事情都怪到天气头上很荒谬。'],
  ['toss','扔；抛','verb','Please toss the empty bottle into the recycling bin.','请把空瓶扔进回收箱。'],
  ['strip','脱去；条；带','verb / noun','He stripped the old paper from the wall.','他把墙上的旧壁纸撕了下来。'],
  ['craft','手艺；精心制作','noun / verb','The children made a paper craft for the fair.','孩子们为集市做了一件纸艺品。'],
  ['clip','夹子；剪短','noun / verb','Use a clip to keep these papers together.','用夹子把这些纸夹在一起。'],
  ['emotional','情绪激动的；情感的','adjective','The song brought back an emotional memory.','这首歌唤起了一段令人动情的回忆。'],
  ['bug','小虫；使烦恼','noun / verb','A tiny bug landed on the open book.','一只小虫落在摊开的书上。'],
  ['reverse','相反；倒车；逆转','verb / adjective','The decision had the reverse effect.','这个决定产生了相反的效果。'],
  ['token','代币；象征','noun','He gave her a small token of thanks.','他送给她一个小小的谢意礼物。'],
  ['await','等待','verb','A warm welcome awaited us at the station.','车站里有热情的欢迎在等着我们。'],
  ['efficiency','效率','noun','Good planning can improve efficiency.','良好的计划可以提高效率。'],
  ['dump','倾倒；丢弃','verb','Never dump rubbish beside the river.','千万不要把垃圾倒在河边。'],
  ['polish','擦亮；润色','verb / noun','She polished her shoes before the interview.','面试前她擦亮了鞋子。'],
  ['stuff','东西；塞满','noun / verb','I put my stuff in the locker.','我把东西放进了储物柜。'],
  ['historical','历史的','adjective','We visited a historical building downtown.','我们参观了市中心的一座历史建筑。'],
  ['embarrassment','尴尬；难堪','noun','He laughed to hide his embarrassment.','他笑了笑以掩饰自己的尴尬。'],
];
const phraseRows: Array<[string, string, string, string]> = [
  ['free of/from','免于；没有','The lake is free of pollution.','这个湖没有污染。'],
  ['catch oneself doing sth.','发觉自己正在做某事','I caught myself checking the time again.','我发现自己又在看时间了。'],
  ['throw away','扔掉；浪费','Do not throw away useful paper.','不要把有用的纸扔掉。'],
  ['deal with','处理；应对','She knows how to deal with difficult questions.','她知道如何应对难题。'],
  ['at a time','每次；一次','Take one card at a time.','每次拿一张卡片。'],
  ['after all','毕竟；终究','We should try again; after all, we have time.','我们应该再试一次，毕竟我们还有时间。'],
  ['reverse oneself','改变主意；推翻自己的决定','After hearing the facts, he reversed himself.','听到事实后，他改变了自己的决定。'],
  ['straighten up','整理；挺直身体','Please straighten up your desk before class.','请在上课前整理好桌子。'],
  ['keep back','隐瞒；阻止靠近','She decided not to keep back any important details.','她决定不隐瞒任何重要细节。'],
  ['with open arms','热烈地；张开双臂地','The family welcomed their son home with open arms.','家人热烈地欢迎儿子回家。'],
];
const seedVocabulary: VocabularyItem[] = [
  ...seedRows.map(([term, meaningZh, partOfSpeech, example, exampleZh]) => ({ id: `seed-${term}`, term, meaningZh, partOfSpeech, example, exampleZh, isCustom: false, category: 'word' as const })),
  ...phraseRows.map(([term, meaningZh, example, exampleZh]) => ({ id: `seed-${term}`, term, meaningZh, partOfSpeech: 'phrase', example, exampleZh, isCustom: false, category: 'phrase' as const })),
];
const exerciseBank: Exercise[] = [
  { section:'Words in Use', prompt:'The volunteers collected a small ___ from each family to support the local shelter.', answer:'donation', options:['donation','curler','embarrassment','efficiency'], explanation:'A donation is money or something given to help a person or organization. “Collected … from each family” points to a contribution.' },
  { section:'Words in Use', prompt:'After the long hike, my legs felt ___ and I needed to sit down.', answer:'sore', options:['historical','sore','ridiculous','clumsy'], explanation:'Sore means painful, especially after exercise. The sentence describes tired, aching legs.' },
  { section:'Words in Use', prompt:'The town added more recycling bins to ___ the amount of rubbish sent to the dump.', answer:'curb', options:['await','curl','curb','polish'], explanation:'To curb something is to control or reduce it. More recycling bins help reduce rubbish.' },
  { section:'Words in Use', prompt:'The children used paper, scissors, and glue to make a small ___ for the school fair.', answer:'craft', options:['strain','craft','token','band'], explanation:'A craft is an object made by hand, often as an activity.' },
  { section:'Expressions in Use', prompt:'Please take one worksheet ___; there are enough for everyone.', answer:'at a time', options:['with open arms','at a time','free of/from','after all'], explanation:'“One … at a time” means one by one, not all together.' },
  { section:'Expressions in Use', prompt:'The new student was welcomed ___ by her classmates.', answer:'with open arms', options:['keep back','throw away','with open arms','reverse oneself'], explanation:'To welcome someone with open arms is to greet them warmly and happily.' },
  { section:'Expressions in Use', prompt:'I ___, and realized I had read the same paragraph three times.', answer:'caught myself rereading', options:['dealt with rereading','caught myself rereading','straightened up rereading','kept back rereading'], explanation:'“Catch oneself doing something” means suddenly notice that you are doing it. In this sentence, the natural past form is “caught myself rereading.”' },
  { section:'Banked Cloze', prompt:'The old building is an important ___ site, so visitors should help protect it.', answer:'historical', options:['clumsy','historical','emotional','sore'], explanation:'Historical describes something connected with history. A site can be historically important.' },
  { section:'Banked Cloze', prompt:'When the facts became clear, the manager had to ___ and change his decision.', answer:'reverse himself', options:['throw away','reverse himself','straighten up','keep back'], explanation:'To reverse oneself is to change or undo one’s earlier decision.' },
  { section:'Banked Cloze', prompt:'The team planned carefully to improve the ___ of its work.', answer:'efficiency', options:['efficiency','embarrassment','donation','plague'], explanation:'Efficiency means doing work well without wasting time or effort.' },
  { section:'Banked Cloze', prompt:'She tried to ___ the old paint from the wooden chair before repainting it.', answer:'strip', options:['await','strip','toss','bug'], explanation:'As a verb, strip means to remove a covering or layer.' },
  { section:'Words in Use', prompt:'Please ___ the empty wrapper in the bin instead of leaving it on the table.', answer:'toss', options:['toss','curl','await','clip'], explanation:'Toss means to throw something lightly. Here it means putting the wrapper in the bin.' },
];

const storageKey = 'daily-english-study-v1';
const todayKey = (date = new Date()) => { const y=date.getFullYear(); const m=String(date.getMonth()+1).padStart(2,'0'); const d=String(date.getDate()).padStart(2,'0'); return `${y}-${m}-${d}`; };
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const isVocabularyRecord = (item: unknown): item is VocabularyItem => isRecord(item)
  && typeof item.id === 'string' && item.id.length > 0
  && typeof item.term === 'string' && typeof item.meaningZh === 'string'
  && typeof item.partOfSpeech === 'string' && typeof item.example === 'string'
  && typeof item.exampleZh === 'string' && typeof item.isCustom === 'boolean'
  && (item.category === 'word' || item.category === 'phrase')
  && (item.memoryImage === undefined || typeof item.memoryImage === 'string');
const isMistakeRecord = (item: unknown): item is MistakeRecord => isRecord(item)
  && typeof item.itemId === 'string' && Number.isFinite(item.wrongCount)
  && Number.isFinite(item.correctStreak) && Number.isFinite(item.priority)
  && typeof item.nextReviewAt === 'string' && typeof item.lastWrongAt === 'string';
const isStudyLog = (item: unknown): item is StudyLog => isRecord(item)
  && typeof item.date === 'string' && Number.isFinite(item.reviewed)
  && Number.isFinite(item.correct) && Number.isFinite(item.seconds);
const isExamResult = (item: unknown): item is ExamResult => isRecord(item)
  && typeof item.date === 'string' && Number.isFinite(item.score)
  && Number.isFinite(item.total) && Number.isFinite(item.seconds);
const isSavedDataShape = (value: unknown): value is SavedData => isRecord(value)
  && Array.isArray(value.vocabulary) && value.vocabulary.every(isVocabularyRecord)
  && Array.isArray(value.mistakes) && value.mistakes.every(isMistakeRecord)
  && Array.isArray(value.logs) && value.logs.every(isStudyLog)
  && Array.isArray(value.exams) && value.exams.every(isExamResult)
  && (value.deletedSeedIds === undefined || (Array.isArray(value.deletedSeedIds) && value.deletedSeedIds.every(id => typeof id === 'string')));
const readSaved = (): SavedData => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { vocabulary: seedVocabulary, mistakes: [], logs: [], exams: [], deletedSeedIds: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!isSavedDataShape(parsed)) throw new Error('Saved data schema is invalid');
    const deletedSeedIds = parsed.deletedSeedIds ?? [];
    const savedById = new Map(parsed.vocabulary.map(item => [item.id, item]));
    const vocabulary = [
      ...seedVocabulary.filter(item => !deletedSeedIds.includes(item.id)).map(item => savedById.get(item.id) ?? item),
      ...parsed.vocabulary.filter(item => item.isCustom && !seedVocabulary.some(seed => seed.id === item.id)),
    ];
    return { vocabulary, mistakes:parsed.mistakes, logs:parsed.logs, exams:parsed.exams, deletedSeedIds };
  } catch {
    // Preserve malformed storage untouched. The app must not overwrite data it could not read.
    return { vocabulary: seedVocabulary, mistakes: [], logs: [], exams: [], deletedSeedIds: [] };
  }
};
const canPersistSavedData = (): boolean => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return true;
    return isSavedDataShape(JSON.parse(raw));
  } catch { return false; }
};
const backupVersion = 1;
const parseBackup = (input: unknown): SavedData => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('备份文件格式不正确');
  const wrapper = input as { app?: unknown; version?: unknown; data?: unknown };
  if (wrapper.app !== 'english-study-site' || wrapper.version !== backupVersion || !wrapper.data || typeof wrapper.data !== 'object' || Array.isArray(wrapper.data)) throw new Error('备份文件版本不受支持');
  const raw = wrapper.data;
  if (!isSavedDataShape(raw)) throw new Error('备份数据结构不完整或已损坏，已取消导入');
  const deletedSeedIds = raw.deletedSeedIds ?? [];
  const ids = raw.vocabulary.map(item => item.id);
  if (new Set(ids).size !== ids.length) throw new Error('备份中存在重复词条编号，已取消导入');
  for (const item of raw.vocabulary) {
    if (item.memoryImage && item.memoryImage.startsWith('data:')) {
      if (!/^data:image\/(png|jpeg|webp|gif|avif);base64,/i.test(item.memoryImage)) throw new Error('备份中包含不支持的图片格式，已取消导入');
      if (item.memoryImage.length > 18_000_000) throw new Error('备份图片过大，请先缩小图片后重新备份');
    }
  }
  const savedById = new Map(raw.vocabulary.map(item => [item.id, item]));
  return { vocabulary: [...seedVocabulary.filter(item => !deletedSeedIds.includes(item.id)).map(item => savedById.get(item.id) ?? item), ...raw.vocabulary.filter(item => item.isCustom && !seedVocabulary.some(seed => seed.id === item.id))], mistakes:raw.mistakes, logs:raw.logs, exams:raw.exams, deletedSeedIds };
};
const pageMeta: Record<string, { label: string; icon: typeof Home }> = {
  '/': { label:'今日', icon:Home }, '/study': { label:'单词学习', icon:BookOpen },
  '/practice': { label:'练习巩固', icon:ListChecks }, '/mistakes': { label:'错题复习', icon:Bookmark },
  '/mock-exam': { label:'模拟考试', icon:GraduationCap }, '/stats': { label:'学习统计', icon:BarChart3 },
  '/vocabulary': { label:'我的词库', icon:NotebookPen }, '/cet-vocabulary': { label:'四级 / 六级', icon:GraduationCap }, '/settings': { label:'设置', icon:Settings },
};

type Language = 'zh-CN' | 'en' | 'ja';
type InstallPromptEvent = Event & { prompt:()=>Promise<void>; userChoice:Promise<{outcome:'accepted'|'dismissed';platform:string}> };
type ThemeMode = 'light' | 'dark' | 'system';
const languageKey = 'english-study-language';
const themeKey = 'english-study-theme';
const shellCopy: Record<Language, Record<string, string>> = {
  'zh-CN': { today:'今日', study:'单词学习', practice:'练习巩固', mistakes:'错题复习', exam:'模拟考试', stats:'学习统计', vocabulary:'我的词库', cet:'四六级词汇', space:'学习空间', tagline:'每天进步一点点', top:'你的每日英语学习伙伴', settings:'设置', themeLight:'浅色', themeDark:'深色', themeSystem:'跟随系统', themeMode:'主题模式', themeHint:'切换后整个学习空间都会立即更新。', language:'界面语言', languageHint:'选择你希望使用的界面语言。选择会自动保存。', appearance:'外观', appearanceHint:'清爽蓝白配色，减少视觉干扰。', chinese:'简体中文', english:'English', japanese:'日本語', back:'返回首页', saved:'语言偏好已保存。', footerTitle:'每天进步一点点。', footerText:'今天认真学习几分钟，让考试时更加从容。', navLabel:'主导航', homeShort:'首页', studyShort:'学习', practiceShort:'练习', mistakesShort:'错题', examShort:'考试', statsShort:'统计', cetShort:'四六级', brand:'一点一点学英语', storageError:'暂时无法在此设备保存，请检查浏览器存储空间。', required:'请填写英文词条和中文释义。', updated:'词条已更新。', added:'已添加到我的词库。', noneAdded:'没有添加新词条。请确认已选词条填写了释义，且没有重复。', importedPrefix:'已将 ', importedSuffix:' 个新词条添加到我的词库。', confirmDelete:'确定从词库中删除“', confirmDeleteEnd:'”吗？', deleted:'已从词库中删除。', pageMissing:'页面暂时走丢了', pageMissingText:'你访问的页面不在学习空间中。', backHome:'返回首页' },
  en: { today:'Today', study:'Word study', practice:'Practice', mistakes:'Mistakes', exam:'Mock exam', stats:'Statistics', vocabulary:'Vocabulary', cet:'CET Vocabulary', space:'Study space', tagline:'A little progress every day', top:'Your daily English study partner', settings:'Settings', themeLight:'Light', themeDark:'Dark', themeSystem:'System', themeMode:'Theme', themeHint:'The entire study space updates as soon as you choose.', language:'Interface language', languageHint:'Choose your preferred interface language. Your choice is saved automatically.', appearance:'Appearance', appearanceHint:'A calm blue-and-white palette with less visual noise.', chinese:'简体中文', english:'English', japanese:'日本語', back:'Back to home', saved:'Language preference saved.', footerTitle:'Small steps every day.', footerText:'A few focused minutes today can build confidence for your exams.', navLabel:'Main navigation', homeShort:'Home', studyShort:'Study', practiceShort:'Practice', mistakesShort:'Review', examShort:'Exam', statsShort:'Stats', cetShort:'CET', brand:'Little by Little English', storageError:'This device could not save your data. Please check available browser storage.', required:'Please enter an English word or phrase and its Chinese meaning.', updated:'Entry updated.', added:'Added to your vocabulary.', noneAdded:'No new entries were added. Check that selected entries have meanings and are not duplicates.', importedPrefix:'Added ', importedSuffix:' new entries to your vocabulary.', confirmDelete:'Delete “', confirmDeleteEnd:'” from your vocabulary?', deleted:'Entry deleted.', pageMissing:'Page not found', pageMissingText:'This page is not part of your study space.', backHome:'Back to home' },
  ja: { today:'今日', study:'単語学習', practice:'練習', mistakes:'間違い復習', exam:'模擬試験', stats:'学習統計', vocabulary:'単語帳', cet:'四・六級単語', space:'学習スペース', tagline:'毎日少しずつ前進', top:'毎日の英語学習パートナー', settings:'設定', themeLight:'ライト', themeDark:'ダーク', themeSystem:'システム設定', themeMode:'テーマ', themeHint:'選択すると学習スペース全体にすぐ反映されます。', language:'表示言語', languageHint:'使用する表示言語を選択してください。選択は自動保存されます。', appearance:'外観', appearanceHint:'目に優しい、すっきりしたブルーとホワイトの配色です。', chinese:'简体中文', english:'English', japanese:'日本語', back:'ホームに戻る', saved:'言語設定を保存しました。', footerTitle:'毎日少しずつ前進。', footerText:'今日の数分の学習が、試験への自信につながります。', navLabel:'メインナビゲーション', homeShort:'ホーム', studyShort:'学習', practiceShort:'練習', mistakesShort:'復習', examShort:'試験', statsShort:'統計', cetShort:'四・六級', brand:'少しずつ英語学習', storageError:'この端末にデータを保存できません。ブラウザーの空き容量を確認してください。', required:'英単語またはフレーズと中国語の意味を入力してください。', updated:'項目を更新しました。', added:'単語帳に追加しました。', noneAdded:'新しい項目は追加されませんでした。意味が入力されているか、重複していないか確認してください。', importedPrefix:'単語帳に新しい項目を ', importedSuffix:' 件追加しました。', confirmDelete:'単語帳から「', confirmDeleteEnd:'」を削除しますか？', deleted:'項目を削除しました。', pageMissing:'ページが見つかりません', pageMissingText:'アクセスしたページは学習スペースにありません。', backHome:'ホームに戻る' },
};
function SettingsPage({ language, onLanguageChange, theme, onThemeChange, installAvailable, installed, onInstall, onExport, onImport, storageWritable }: { language: Language; onLanguageChange: (value: Language) => void; theme: ThemeMode; onThemeChange:(value:ThemeMode)=>void; installAvailable:boolean; installed:boolean; onInstall:()=>void; onExport:()=>void; onImport:(file:File)=>void; storageWritable:boolean }) {
  const copy = shellCopy[language];
  const themeOptions:[ThemeMode,string,string][]=[['light',copy.themeLight,'☀'],['dark',copy.themeDark,'☾'],['system',copy.themeSystem,'◐']];
  return <section className="settings-page fade-in">
    <div className="settings-heading"><span className="settings-kicker">{copy.space.toUpperCase()}</span><h1>{copy.settings}</h1><p>{copy.languageHint}</p></div>
    <div className="settings-panel"><div className="settings-panel-icon"><Settings size={21}/></div><div className="settings-panel-copy"><h2>{copy.language}</h2><p>{copy.languageHint}</p></div><div className="language-options" role="group" aria-label={copy.language}>{([{value:'zh-CN',label:copy.chinese,mark:'中'},{value:'en',label:copy.english,mark:'EN'},{value:'ja',label:copy.japanese,mark:'あ'}] as const).map(option=><button type="button" key={option.value} className={`language-option ${language===option.value?'selected':''}`} onClick={()=>onLanguageChange(option.value)} aria-pressed={language===option.value}><span className="language-mark">{option.mark}</span><span>{option.label}</span><span className="language-check">{language===option.value?'✓':''}</span></button>)}</div></div>
    <div className="settings-panel settings-theme-panel"><div className="settings-panel-icon"><span className="palette-dot"/></div><div className="settings-panel-copy"><h2>{copy.themeMode}</h2><p>{copy.themeHint}</p></div><div className="theme-options" role="group" aria-label={copy.themeMode}>{themeOptions.map(([value,label,mark])=><button type="button" key={value} className={`theme-option ${theme===value?'selected':''}`} onClick={()=>onThemeChange(value)} aria-pressed={theme===value}><span className={`theme-preview theme-preview-${value}`}>{mark}</span><strong>{label}</strong><span className="theme-check">{theme===value?'✓':''}</span></button>)}</div></div>
    <div className="settings-panel data-backup-panel"><div className="settings-panel-icon"><Download size={21}/></div><div className="settings-panel-copy"><h2>{language==='zh-CN'?'学习数据备份':language==='ja'?'学習データのバックアップ':'Study data backup'}</h2><p>{language==='zh-CN'?'导出词库、错题、学习统计和考试记录为 JSON 文件。导入会替换当前学习数据，请先备份。':language==='ja'?'単語帳、間違い、学習統計、試験記録を JSON ファイルに保存します。インポートすると現在のデータが置き換わります。':'Export vocabulary, mistakes, study statistics and exam records as a JSON file. Import replaces current study data; export a backup first.'}</p>{!storageWritable && <p className="backup-storage-note">{language==='zh-CN'?'当前存储状态异常，请导入有效备份以恢复保存。':'Storage is unavailable. Import a valid backup to restore saving.'}</p>}</div><div className="install-settings-action backup-actions"><button type="button" className="button" onClick={onExport} disabled={!storageWritable}><Download size={16}/>{language==='zh-CN'?'导出备份':language==='ja'?'バックアップをエクスポート':'Export backup'}</button><label className="button button-secondary backup-import-button"><Upload size={16}/>{language==='zh-CN'?'导入恢复':language==='ja'?'バックアップをインポート':'Import backup'}<input type="file" accept="application/json,.json" aria-label={language==='zh-CN'?'选择备份文件':'Choose backup file'} onChange={event=>{const file=event.currentTarget.files?.[0];if(file)onImport(file);event.currentTarget.value='';}} /></label></div></div>
    <div className="settings-panel install-settings-panel"><div className="settings-panel-icon"><BookOpen size={21}/></div><div className="settings-panel-copy"><h2>{language==='zh-CN'?'安装为桌面应用':language==='ja'?'デスクトップアプリとしてインストール':'Install as an app'}</h2><p>{language==='zh-CN'?'安装后可从桌面或开始菜单独立打开，也可固定到任务栏。':language==='ja'?'インストールすると、デスクトップやスタートメニューから単独で起動できます。':'Install it to launch independently from your desktop or Start menu.'}</p></div><div className="install-settings-action">{installed?<span className="install-status">✓ {language==='zh-CN'?'已安装':language==='ja'?'インストール済み':'Installed'}</span>:installAvailable?<button type="button" className="button" onClick={onInstall}>{language==='zh-CN'?'立即安装':language==='ja'?'今すぐインストール':'Install now'}</button>:<p>{language==='zh-CN'?'电脑：在 Edge 地址栏右侧点击安装图标，或打开「…」→「应用」→「将此站点安装为应用」。手机：在浏览器菜单中选择「安装应用」或「添加到主屏幕」。':language==='ja'?'ブラウザーのメニューから「アプリをインストール」または「ホーム画面に追加」を選択してください。':'Use your browser menu: choose “Install this site as an app” or “Add to Home Screen”.'}</p>}</div></div>
    <a className="settings-back" href={import.meta.env.BASE_URL}>{copy.back} →</a></section>;
}
const speak = (text: string, notify: (value: string) => void) => {
  if (!('speechSynthesis' in window)) { const language=localStorage.getItem('english-study-language'); notify(language==='zh-CN'?'当前浏览器不支持语音朗读。':language==='ja'?'このブラウザーでは音声読み上げを利用できません。':'Pronunciation is not available in this browser.'); return; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.onerror = () => { const language=localStorage.getItem('english-study-language'); notify(language==='zh-CN'?'发音播放失败，请重试。':language==='ja'?'発音を再生できませんでした。もう一度お試しください。':'Could not play pronunciation. Please try again.'); };
  window.speechSynthesis.speak(utterance);
};
const dailyLog = (logs: StudyLog[], reviewed: number, correct: number, seconds: number) => {
  const day = todayKey();
  const old = logs.find(row => row.date === day);
  return old
    ? logs.map(row => row.date === day ? { ...row, reviewed: row.reviewed + reviewed, correct: row.correct + correct, seconds: row.seconds + seconds } : row)
    : [{ date: day, reviewed, correct, seconds }, ...logs];
};

function StudyApp() {
  const [location, setLocation] = useLocation();
  const [data, setData] = useState<SavedData>(readSaved);
  const [storageWritable, setStorageWritable] = useState<boolean>(canPersistSavedData);
  const [memoryImageUrls, setMemoryImageUrls] = useState<Record<string,string>>({});
  const [imageMigrationReady, setImageMigrationReady] = useState(false);
  const [language, setLanguage] = useState<Language>(() => { try { const saved = localStorage.getItem(languageKey); return saved === 'en' || saved === 'ja' ? saved : 'zh-CN'; } catch { return 'zh-CN'; } });
  const copy = shellCopy[language];
  const [theme,setTheme] = useState<ThemeMode>(()=>{ try { const saved=localStorage.getItem(themeKey); return saved==='dark'||saved==='system'?saved:'light'; } catch { return 'light'; } });
  const changeTheme=(value:ThemeMode)=>{ try { localStorage.setItem(themeKey,value); } catch { /* storage unavailable */ } setTheme(value); };
  useEffect(()=>{ document.documentElement.dataset.theme=theme; document.documentElement.style.colorScheme=theme==='dark'?'dark':theme==='system'?'light dark':'light'; },[theme]);
  const changeLanguage = (value: Language) => { try { localStorage.setItem(languageKey, value); } catch { /* local storage may be unavailable */ } setLanguage(value); };
  useEffect(() => { try { document.documentElement.lang = language; document.documentElement.dataset.language = language; } catch { /* document metadata may be unavailable */ } }, [language]);
  const [installPrompt,setInstallPrompt]=useState<InstallPromptEvent|null>(null);
  const [appInstalled,setAppInstalled]=useState(()=>window.matchMedia?.('(display-mode: standalone)').matches??false);
  useEffect(()=>{
    const onPrompt=(event:Event)=>{event.preventDefault();setInstallPrompt(event as InstallPromptEvent);};
    const onInstalled=()=>{setAppInstalled(true);setInstallPrompt(null);};
    window.addEventListener('beforeinstallprompt',onPrompt);
    window.addEventListener('appinstalled',onInstalled);
    return ()=>{window.removeEventListener('beforeinstallprompt',onPrompt);window.removeEventListener('appinstalled',onInstalled);};
  },[]);
  const installApp=async()=>{
    if(!installPrompt)return;
    await installPrompt.prompt();
    const choice=await installPrompt.userChoice;
    if(choice.outcome==='accepted'){setAppInstalled(true);setInstallPrompt(null);}
  };
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [practiceSection, setPracticeSection] = useState('Words in Use');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<VocabularyItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ term:'', meaningZh:'', partOfSpeech:'noun', example:'', exampleZh:'', category:'word' as 'word' | 'phrase' });
  const [examActive, setExamActive] = useState(false);
  const [examSeconds, setExamSeconds] = useState(600);
  const [examDuration, setExamDuration] = useState(600);
  const [examMode, setExamMode] = useState<'course'|'cet4'|'cet6'>('course');
  const [examPaperType, setExamPaperType] = useState<'vocabulary'|'full'>('vocabulary');
  const [examQuestions, setExamQuestions] = useState<Exercise[]>([]);
  const [examAnswers, setExamAnswers] = useState<(string | null)[]>([]);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [examReview, setExamReview] = useState<UserAnswer[]>([]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];
    const migrateAndLoadImages = async () => {
      const urls: Record<string,string> = {};
      const migrated = new Map<string,string>();
      for (const item of data.vocabulary) {
        if (!item.memoryImage) continue;
        if (item.memoryImage.startsWith('data:image/')) {
          try {
            await putMemoryImage(item.id, await dataUrlToBlob(item.memoryImage));
            urls[item.id] = item.memoryImage;
            migrated.set(item.id, 'idb:' + item.id);
          } catch {
            // Keep the original data URL if IndexedDB is unavailable; this avoids losing the user's image.
            urls[item.id] = item.memoryImage;
          }
        } else if (item.memoryImage.startsWith('idb:')) {
          try {
            const blob = await getMemoryImage(item.memoryImage.slice(4));
            if (blob) { const objectUrl = URL.createObjectURL(blob); objectUrls.push(objectUrl); urls[item.id] = objectUrl; }
          } catch { /* image stays unavailable, vocabulary data remains intact */ }
        } else {
          urls[item.id] = item.memoryImage;
        }
      }
      if (cancelled) {
        Object.values(urls).filter(url => url.startsWith('blob:')).forEach(URL.revokeObjectURL);
        return;
      }
      if (migrated.size) setData(prev => ({ ...prev, vocabulary:prev.vocabulary.map(item => migrated.has(item.id) ? { ...item, memoryImage:migrated.get(item.id) } : item) }));
      setMemoryImageUrls(urls);
      setImageMigrationReady(true);
    };
    void migrateAndLoadImages().catch(() => setImageMigrationReady(true));
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { if (!imageMigrationReady || !storageWritable) return; try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch { setStorageWritable(false); setToast(copy.storageError); } }, [data, storageWritable, imageMigrationReady]);
  useEffect(() => { if (!storageWritable) setToast(copy.storageError); }, [storageWritable, copy.storageError]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 3100); return () => window.clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (!examActive) return;
    if (examSeconds <= 0) { finishExam(); return; }
    const timer = window.setTimeout(() => setExamSeconds(s => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [examActive, examSeconds]);

  const vocab = useMemo(() => data.vocabulary.map(item => ({ ...item, memoryImage:item.memoryImage?.startsWith('idb:') ? memoryImageUrls[item.id] : item.memoryImage, imageCategory:item.imageCategory ?? cetCategoryByTerm.get(item.term.toLowerCase()) })), [data.vocabulary, memoryImageUrls]);
  const dueMistakes = data.mistakes.filter(m => new Date(m.nextReviewAt).getTime() <= Date.now());
  const dueIds = new Set(dueMistakes.map(m => m.itemId));
  // Put due review items at the front of the study queue without duplicating vocabulary.
  const words = [...vocab.filter(item => dueIds.has(item.id)), ...vocab.filter(item => !dueIds.has(item.id))];
  const todayLog = data.logs.find(log => log.date === todayKey());
  const filteredVocab = useMemo(() => vocab.filter(item => {
    const termMatches = `${item.term} ${item.meaningZh} ${item.example}`.toLowerCase().includes(search.toLowerCase());
    return termMatches && (filter === 'all' || (filter === 'custom' ? item.isCustom : item.category === filter));
  }), [vocab, search, filter]);
  const currentCard = words[cardIndex % Math.max(1, words.length)];
  const currentCardDue = Boolean(currentCard && dueIds.has(currentCard.id));
  const customExercises: Exercise[] = vocab.filter(item => item.isCustom && item.meaningZh.trim()).map(item => {
    const distractors = [...new Set(vocab
      .filter(other => other.id !== item.id && other.meaningZh.trim() && other.meaningZh.trim() !== item.meaningZh.trim())
      .map(other => other.meaningZh.trim()))].slice(0, 3);
    return {
      section: item.category === 'phrase' ? 'Expressions in Use' : 'Words in Use',
      prompt: `What does “${item.term}” mean?`,
      answer: item.meaningZh.trim(),
      options: [item.meaningZh.trim(), ...distractors],
      explanation: `“${item.term}” means ${item.meaningZh.trim()}.`,
      itemId: item.id,
    };
  });
  const selectedExercises = [...exerciseBank, ...customExercises].filter(item => item.section === practiceSection);
  const currentExercise = selectedExercises[questionIndex % selectedExercises.length];
  const allLogs = [...data.logs].sort((a,b) => b.date.localeCompare(a.date));

  function markMistake(itemId: string, correct: boolean) {
    setData(prev => {
      const existing = prev.mistakes.find(m => m.itemId === itemId);
      let mistakes: MistakeRecord[];
      if (correct) {
        // Correct answers to words that were never missed should not create mistake records.
        if (!existing) {
          mistakes = prev.mistakes;
        } else {
          const streak = existing.correctStreak + 1;
          // Three consecutive correct reviews clear the item from the mistake queue.
          if (streak >= 3) {
            mistakes = prev.mistakes.filter(m => m.itemId !== itemId);
          } else {
            const intervalDays = streak === 1 ? 1 : 3;
            mistakes = prev.mistakes.map(m => m.itemId === itemId
              ? { ...m, correctStreak:streak, priority:Math.max(1,m.priority-1), nextReviewAt:new Date(Date.now()+intervalDays*86400000).toISOString() }
              : m);
          }
        }
      } else {
        const now = new Date().toISOString();
        mistakes = existing
          ? prev.mistakes.map(m => m.itemId === itemId ? { ...m, wrongCount: m.wrongCount + 1, correctStreak: 0, priority: Math.min(5, m.priority + 1), lastWrongAt: now, nextReviewAt: new Date(Date.now() + 4 * 3600000).toISOString() } : m)
          : [...prev.mistakes, { itemId, wrongCount:1, correctStreak:0, priority:2, lastWrongAt:now, nextReviewAt:new Date(Date.now() + 4 * 3600000).toISOString() }];
      }
      return { ...prev, mistakes, logs: dailyLog(prev.logs, 1, correct ? 1 : 0, 25) };
    });
  }
  async function saveMemoryImage(itemId:string,dataUrl:string) {
    try {
      await putMemoryImage(itemId, await dataUrlToBlob(dataUrl));
      setMemoryImageUrls(prev => ({ ...prev, [itemId]:dataUrl }));
      setData(prev=>({...prev,vocabulary:prev.vocabulary.map(item=>item.id===itemId?{...item,memoryImage:'idb:'+itemId}:item)}));
      setToast(language==='zh-CN'?'图片已保存到本地图片库。':'Image saved to local image storage.');
    } catch {
      setToast(language==='zh-CN'?'图片保存失败，原有学习记录未受影响。请检查浏览器存储空间。':'Could not save the image. Existing study data was not changed.');
    }
  }
  function previousStudy() {
    setCardIndex(i => (i - 1 + Math.max(1, words.length)) % Math.max(1, words.length));
    setFlipped(false);
  }
  function nextStudy() {
    setCardIndex(i => (i + 1) % Math.max(1, words.length));
    setFlipped(false);
  }
  function randomStudy() {
    if (words.length < 2) return;
    setCardIndex(current => {
      const offset = 1 + Math.floor(Math.random() * (words.length - 1));
      return (current + offset) % words.length;
    });
    setFlipped(false);
  }
  function advanceStudy(remembered: boolean) {
    if (!currentCard) return;
    markMistake(currentCard.id, remembered);
    // A due item moves out of the due-first section after its answer; keep the index
    // so the next due item slides into the same position instead of being skipped.
    if (currentCardDue) setCardIndex(i => i % Math.max(1, words.length));
    else nextStudy();
    setFlipped(false);
  }
  function answerPractice(option: string) {
    if (!currentExercise || answer) return;
    const correct = option === currentExercise.answer;
    setAnswer(option);
    const normalizedAnswer = currentExercise.answer === 'reverse himself' ? 'reverse oneself' : currentExercise.answer.startsWith('caught myself') ? 'catch oneself doing sth.' : currentExercise.answer;
    const item = currentExercise.itemId
      ? vocab.find(v => v.id === currentExercise.itemId)
      : vocab.find(v => v.term === normalizedAnswer || v.term === normalizedAnswer.replace(' yourself',' oneself'));
    if (item) markMistake(item.id, correct);
    else setData(prev => ({ ...prev, logs: dailyLog(prev.logs, 1, correct ? 1 : 0, 45) }));
  }
  function nextPractice() { setQuestionIndex(i => i + 1); setAnswer(null); }
  function openAdd(item?: VocabularyItem) {
    setEditItem(item || null);
    setModalOpen(true);
    setForm(item ? { term:item.term, meaningZh:item.meaningZh, partOfSpeech:item.partOfSpeech, example:item.example, exampleZh:item.exampleZh, category:item.category } : { term:'', meaningZh:'', partOfSpeech:'noun', example:'', exampleZh:'', category:'word' });
  }
  function saveVocabulary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = form.term.trim();
    if (!term || !form.meaningZh.trim()) { setToast(copy.required); return; }
    if (editItem) {
      setData(prev => ({ ...prev, vocabulary:prev.vocabulary.map(item => item.id === editItem.id ? { ...item, ...form, term, meaningZh:form.meaningZh.trim() } : item) }));
      setToast(copy.updated);
    } else {
      const item: VocabularyItem = { ...form, term, meaningZh:form.meaningZh.trim(), id:`custom-${Date.now()}`, isCustom:true };
      setData(prev => ({ ...prev, vocabulary:[...prev.vocabulary, item] })); setToast(copy.added);
    }
    setEditItem(null); setModalOpen(false);
  }
  function savePhotoVocabulary(items: PhotoVocabularyDraft[]) {
    const existingTerms = new Set(data.vocabulary.map(item => item.term.trim().toLocaleLowerCase()));
    const newItems: VocabularyItem[] = [];
    items.forEach((item, index) => {
      const term = item.term.trim();
      const meaningZh = item.meaningZh.trim();
      const normalizedTerm = term.toLocaleLowerCase();
      if (!term || !meaningZh || existingTerms.has(normalizedTerm)) return;
      existingTerms.add(normalizedTerm);
      newItems.push({
        ...item,
        term,
        meaningZh,
        partOfSpeech: item.partOfSpeech.trim() || (item.category === 'phrase' ? 'phrase' : 'word'),
        example: item.example.trim(),
        exampleZh: item.exampleZh.trim(),
        id: `custom-photo-${Date.now()}-${index}`,
        isCustom: true,
      });
    });
    if (!newItems.length) {
      setToast(copy.noneAdded);
      return;
    }
    setData(prev => ({ ...prev, vocabulary: [...prev.vocabulary, ...newItems] }));
    setToast(`${copy.importedPrefix}${newItems.length}${copy.importedSuffix}`);
  }
  function deleteVocabulary(item: VocabularyItem) {
    if (!window.confirm(`${copy.confirmDelete}${item.term}${copy.confirmDeleteEnd}`)) return;
    if (item.memoryImage?.startsWith('idb:')) void removeMemoryImage(item.memoryImage.slice(4)).catch(() => undefined);
    if (item.memoryImage) setMemoryImageUrls(prev => { const next={...prev}; const old=next[item.id]; if(old?.startsWith('blob:')) URL.revokeObjectURL(old); delete next[item.id]; return next; });
    setData(prev => ({ ...prev, vocabulary:prev.vocabulary.filter(v => v.id !== item.id), mistakes:prev.mistakes.filter(m => m.itemId !== item.id), deletedSeedIds: !item.isCustom && item.id.startsWith('seed-') ? [...new Set([...(prev.deletedSeedIds ?? []), item.id])] : prev.deletedSeedIds }));
    setToast(copy.deleted);
  }
  function importCETWords(wordsToImport:CETWord[]) {
    const existing=new Set(data.vocabulary.map(item=>item.term.trim().toLowerCase()));
    const fresh=wordsToImport.filter(word=>word.term.trim()&&word.meaning.trim()&&!existing.has(word.term.trim().toLowerCase()));
    if(!fresh.length){setToast('所选词汇已全部在我的词库中，无需重复导入。');return;}
    setData(prev=>{const terms=new Set(prev.vocabulary.map(item=>item.term.trim().toLowerCase()));const additions=fresh.filter(word=>!terms.has(word.term.trim().toLowerCase())).map(word=>({id:`cet-${word.term.toLowerCase()}`,term:word.term,meaningZh:word.meaning,partOfSpeech:'word',example:'',exampleZh:'',isCustom:true,category:'word' as const,imageCategory:word.category}));return additions.length?{...prev,vocabulary:[...prev.vocabulary,...additions]}:prev;});
    setToast(`已导入 ${fresh.length} 个新词条，重复词汇已自动跳过。`);
  }
  function startExam(level:'course'|'cet4'|'cet6'='course') {
    let pool: Exercise[];
    const duration = level === 'course' ? 600 : 1200;
    if (level === 'course') {
      pool = [...exerciseBank].sort(() => Math.random() - .5).slice(0, 10);
    } else {
      const source = (cetData.words as CETWord[]).filter(word => level === 'cet6' ? word.six : !word.six);
      pool = [...source].sort(() => Math.random() - .5).slice(0, 20).map(word => {
        const distractors = [...new Set(source.filter(other => other.term !== word.term && other.meaning !== word.meaning).map(other => other.meaning))].sort(() => Math.random() - .5).slice(0, 3);
        const options = [word.meaning, ...distractors].sort(() => Math.random() - .5);
        return { section: level === 'cet4' ? 'CET-4' : 'CET-6', prompt: `Choose the correct Chinese meaning of “${word.term}”.`, answer: word.meaning, options, explanation: `${word.term}${word.phonetic ? ` ${word.phonetic}` : ''}：${word.meaning}`, itemId: `cet-${word.term}` };
      });
    }
    setExamMode(level); setExamPaperType('vocabulary'); setExamDuration(duration); setExamQuestions(pool); setExamAnswers(Array(pool.length).fill(null)); setExamSeconds(duration); setExamResult(null); setExamReview([]); setExamActive(true);
  }
  function startFullExam(level:'cet4'|'cet6') {
    const six=level==='cet6';
    const audioA=six?'Man: The research team has completed its first field study. Woman: The results are promising, but we should be cautious. The sample was relatively small, and the next stage needs participants from different regions.':'Man: Have you joined the campus cycling program? Woman: Yes. It is convenient, and the university has added secure bicycle parking near the library. I hope more students will use it instead of driving short distances.';
    const audioB=six?'A speaker explains that public trust in science depends not only on accurate findings but also on transparent methods. Researchers should communicate uncertainty clearly and make their data available when possible.':'A notice from the student center says that the career workshop will take place next Wednesday. Students should register online before Monday. The workshop will include a short talk and individual advice on preparing a résumé.';
    const passageA=six?'Remote work is often presented as a simple choice between home and office. In practice, its success depends on how teams share information, build trust and coordinate complex tasks. Employees may gain flexibility, but informal learning can become harder when colleagues rarely meet. Organizations therefore need deliberate ways to support mentoring and collaboration.':'Learning a new skill takes time, but regular practice is more useful than occasional effort. Students can set a small goal, practise for a short period and review their progress each week. Keeping a record of mistakes also helps them decide what to practise next.';
    const passageB=six?'Cities are experimenting with ways to make public transport more accessible. Better connections between buses, trains and walking routes can reduce the need for private cars. Yet infrastructure alone is not enough: reliable schedules, clear information and affordable fares are equally important.':'Public libraries are changing with the needs of their communities. In addition to lending books, many provide study spaces, digital resources and free workshops. These services make learning opportunities available to people who may not have access to them elsewhere.';
    const listening:Exercise[]=[
      {section:'听力理解 · 对话',kind:'listening',audioText:audioA,prompt:six?'Why does the woman advise caution about the research results?':'What does the woman like about the cycling program?',answer:six?'The sample was relatively small':'Secure bicycle parking near the library',options:six?['The equipment was damaged','The sample was relatively small','The study was cancelled','The results were not recorded']:['The bicycles are free to buy','Secure bicycle parking near the library','The program offers driving lessons','The library is open all night'],explanation:six?'样本规模较小，后续研究还需扩大范围。':'她提到图书馆附近新增了安全的自行车停车位。',points:9},
      {section:'听力理解 · 篇章',kind:'listening',audioText:audioB,prompt:six?'What helps the public understand scientific conclusions?':'When should students register for the career workshop?',answer:six?'Transparent methods and clear communication of uncertainty':'Before Monday',options:six?['Keeping all data secret','Transparent methods and clear communication of uncertainty','Avoiding discussion with experts','Publishing without evidence']:['On Wednesday morning','After the workshop','Before Monday','At the end of the semester'],explanation:six?'透明的方法和清楚说明不确定性有助于公众理解。':'学生应在周一之前在线报名。',points:9},
      {section:'听力理解 · 对话',kind:'listening',audioText:'Woman: I thought the assignment was due tomorrow. Man: The professor extended the deadline to Friday, but we still need to submit the outline today.',prompt:'What must the students submit today?',answer:'The outline',options:['The final report','The outline','A list of references','A presentation video'],explanation:'今天仍需提交提纲。',points:9},
      {section:'听力理解 · 短文',kind:'listening',audioText:'Researchers studying sleep have found that a regular schedule can support concentration. Staying up late to study may seem productive, but lack of sleep can make it harder to remember information the next day.',prompt:'What is the main message of the talk?',answer:'A regular sleep schedule supports concentration',options:['Studying late always improves memory','A regular sleep schedule supports concentration','Sleep has no effect on learning','Students should avoid all evening study'],explanation:'规律作息有助于保持专注和记忆。',points:8}
    ];
    const reading:Exercise[]=[
      {section:'阅读理解 · 仔细阅读',kind:'reading',passage:passageA,prompt:six?'What challenge of remote work is mentioned?':'What does the passage recommend for skill development?',answer:six?'Informal learning may become harder':'Regular short practice',options:six?['Employees cannot gain flexibility','Informal learning may become harder','Teams never share information','Office work becomes impossible']:['Practising only before an examination','Regular short practice','Avoiding weekly reviews','Setting no clear goals'],explanation:six?'远程工作可能使非正式学习和自然交流变得困难。':'文章建议规律、短时练习并定期回顾。',points:9},
      {section:'阅读理解 · 仔细阅读',kind:'reading',passage:passageA,prompt:six?'What should organizations do to support remote teams?':'How can a record of mistakes help learners?',answer:six?'Support mentoring and collaboration deliberately':'Help decide what to practise next',options:six?['Stop all team communication','Support mentoring and collaboration deliberately','Require longer working hours','Remove flexible schedules']:['Make learning effortless','Help decide what to practise next','Replace all practice','Prevent review'],explanation:six?'组织需要有意识地支持指导与协作。':'记录错误能帮助学习者判断下一步练习内容。',points:9},
      {section:'阅读理解 · 仔细阅读',kind:'reading',passage:passageB,prompt:six?'Which factors matter in addition to transport infrastructure?':'What services do modern public libraries often provide?',answer:six?'Reliable schedules, clear information and affordable fares':'Study spaces, digital resources and workshops',options:six?['Larger private parking areas','Reliable schedules, clear information and affordable fares','Fewer routes','More expensive tickets']:['Only printed newspapers','Study spaces, digital resources and workshops','Private offices only','Commercial entertainment'],explanation:six?'班次可靠、信息清楚和票价合理同样重要。':'现代图书馆还提供学习空间、数字资源和免费讲座。',points:9},
      {section:'阅读理解 · 仔细阅读',kind:'reading',passage:passageB,prompt:'What is the main idea of the passage?',answer:six?'Accessible transport depends on infrastructure and service quality':'Libraries broaden access to learning',options:six?['Private cars are the only option','Accessible transport depends on infrastructure and service quality','Schedules are unimportant','Walking routes should be removed']:['Libraries should stop lending books','Libraries broaden access to learning','Digital resources are useless','Workshops are only for experts'],explanation:six?'公共交通可及性既取决于基础设施，也取决于服务质量。':'图书馆通过多样化服务扩大社区成员的学习机会。',points:8}
    ];
    const writing:Exercise={section:'写作',kind:'writing',subjective:true,points:15,prompt:six?'Directions: You have 30 minutes to write an essay on how universities can prepare students for a rapidly changing world. Write at least 150 words.':'Directions: You have 30 minutes to write an essay on the importance of independent learning skills at university. Write at least 120 words.',answer:'主观题（15分）：按内容切题、结构连贯、语言准确、词汇句式多样性自评。',options:[],explanation:'评分参考：内容与观点4分、结构与衔接3分、语法准确4分、词汇表达3分、字数格式1分。'};
    const translation:Exercise={section:'翻译',kind:'translation',subjective:true,points:15,prompt:six?'将下面这段中文翻译成英文：近年来，许多城市开始建设更加完善的公共文化设施。博物馆、图书馆和艺术中心不仅丰富了市民的日常生活，也为年轻人提供了了解历史、接触科学和欣赏艺术的机会。':'将下面这段中文翻译成英文：随着移动互联网的发展，越来越多的大学生使用在线平台学习课程、查找资料和交流想法。合理利用这些工具能够提高学习效率，但学生也应该注意保护个人信息。',answer:'主观题（15分）：按信息完整、语法准确、词汇恰当、表达自然自评。',options:[],explanation:'评分参考：信息完整5分、语法结构4分、词汇搭配3分、表达自然3分。'};
    const questions=[writing,...listening,...reading,translation],duration=(six?130:125)*60;
    setExamMode(level);setExamPaperType('full');setExamDuration(duration);setExamQuestions(questions);setExamAnswers(Array(questions.length).fill(null));setExamSeconds(duration);setExamResult(null);setExamReview([]);setExamActive(true);
  }
  function finishExam() {
    if (!examActive) return;
    setExamActive(false);
    const objective=examQuestions.filter(q=>!q.subjective);
    const objectiveCorrect=objective.filter(q=>examAnswers[examQuestions.indexOf(q)]===q.answer).length;
    const score=objective.reduce((sum,q)=>sum+(examAnswers[examQuestions.indexOf(q)]===q.answer?(q.points??1):0),0);
    const total=objective.reduce((sum,q)=>sum+(q.points??1),0);
    const subjective=examQuestions.filter(q=>q.subjective);
    const subjectiveSubmitted=subjective.filter(q=>Boolean(examAnswers[examQuestions.indexOf(q)]?.trim())).length;
    const elapsed=examDuration-examSeconds;
    const result={date:new Date().toISOString(),score,total,seconds:elapsed,fullPaper:examPaperType==='full',subjectiveSubmitted,subjectiveTotal:subjective.length};
    setExamResult(result);
    setExamReview(examQuestions.map((q,i)=>({prompt:q.prompt,selected:examAnswers[i]||'未作答',answer:q.answer,explanation:q.explanation})));
    setData(prev => {
      let mistakes = [...prev.mistakes];
      examQuestions.forEach((question, index) => {
        const target = question.answer === 'reverse himself' ? 'reverse oneself' : question.answer.startsWith('caught myself') ? 'catch oneself doing sth.' : question.answer;
        const item = prev.vocabulary.find(v => v.term === target);
        if (!item) return;
        const found = mistakes.find(m => m.itemId === item.id);
        if (examAnswers[index] === question.answer) {
          if (found) {
            const streak = found.correctStreak + 1;
            mistakes = streak >= 3 ? mistakes.filter(m => m.itemId !== item.id) : mistakes.map(m => m.itemId === item.id ? { ...m, correctStreak:streak, priority:Math.max(1,m.priority-1), nextReviewAt:new Date(Date.now() + (streak === 1 ? 86400000 : 3*86400000)).toISOString() } : m);
          }
        } else {
          const now = new Date().toISOString();
          mistakes = found
            ? mistakes.map(m => m.itemId === item.id ? { ...m, wrongCount:m.wrongCount+1, correctStreak:0, priority:Math.min(5,m.priority+1), lastWrongAt:now, nextReviewAt:new Date(Date.now()+4*3600000).toISOString() } : m)
            : [...mistakes, { itemId:item.id, wrongCount:1, correctStreak:0, priority:2, lastWrongAt:now, nextReviewAt:new Date(Date.now()+4*3600000).toISOString() }];
        }
      });
      return { ...prev, mistakes, exams:[result, ...prev.exams], logs:dailyLog(prev.logs, objective.length, objectiveCorrect, elapsed) };
    });
  }

  async function exportBackup() {
    if (!storageWritable || !imageMigrationReady) { setToast(copy.storageError); return; }
    try {
      const backupVocabulary = await Promise.all(data.vocabulary.map(async item => {
        if (!item.memoryImage?.startsWith('idb:')) return item;
        const blob = await getMemoryImage(item.memoryImage.slice(4));
        if (!blob) throw new Error('有图片未能读取，已取消导出以避免备份不完整。');
        return { ...item, memoryImage:await blobToDataUrl(blob) };
      }));
      const backupData = { ...data, vocabulary:backupVocabulary };
      const payload = { app: 'english-study-site', version: backupVersion, exportedAt: new Date().toISOString(), data:backupData };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'english-study-backup-' + todayKey() + '.json';
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
      setToast(language==='zh-CN'?'备份文件（含图片）已生成，请妥善保存。':'Backup including images created. Keep it somewhere safe.');
    } catch (error) { setToast(error instanceof Error ? error.message : (language==='zh-CN'?'导出失败，请重试。':'Could not export backup. Please try again.')); }
  }

  async function importBackup(file: File) {
    const createdImageKeys: string[] = [];
    try {
      const restored = parseBackup(JSON.parse(await file.text()));
      const confirmed = window.confirm(language==='zh-CN'?'导入将替换当前词库、错题、学习统计和考试记录。建议先导出当前备份。确定继续吗？':language==='ja'?'インポートすると現在の学習データが置き換わります。先にバックアップしてください。続行しますか？':'Importing replaces your current study data. Export a backup first. Continue?');
      if (!confirmed) return;
      const importedUrls: Record<string,string> = {};
      const restoredVocabulary = await Promise.all(restored.vocabulary.map(async item => {
        if (!item.memoryImage?.startsWith('data:image/')) return item;
        const imageKey = 'restore-' + crypto.randomUUID() + '-' + item.id;
        createdImageKeys.push(imageKey);
        await putMemoryImage(imageKey, await dataUrlToBlob(item.memoryImage));
        importedUrls[item.id] = item.memoryImage;
        return { ...item, memoryImage:'idb:'+imageKey };
      }));
      const oldImageKeys = data.vocabulary.filter(item => item.memoryImage?.startsWith('idb:')).map(item => item.memoryImage!.slice(4));
      setMemoryImageUrls(importedUrls);
      setStorageWritable(true); setData({ ...restored, vocabulary:restoredVocabulary }); setCardIndex(0); setFlipped(false);
      void Promise.all(oldImageKeys.map(key => removeMemoryImage(key).catch(() => undefined)));
      setToast(language==='zh-CN'?'备份已导入，正在保存。请稍后刷新确认。':language==='ja'?'バックアップを読み込みました。保存中です。':'Backup imported and is being saved. Refresh after a moment to verify.');
    } catch (error) {
      await Promise.all(createdImageKeys.map(key => removeMemoryImage(key).catch(() => undefined)));
      setToast(error instanceof Error ? error.message : (language==='zh-CN'?'导入失败，请检查文件。':'Import failed. Check the backup file.'));
    }
  }

  const nav = Object.entries(pageMeta);
  const pageContent = (() => {
    if (location === '/') return <HomePage data={data} todayLog={todayLog} due={dueMistakes.length} vocabularyCount={vocab.length} />;
    if (location === '/study') return <StudyPage card={currentCard} vocabulary={words} index={cardIndex} total={words.length} flipped={flipped} setFlipped={setFlipped} advance={advanceStudy} previous={previousStudy} next={nextStudy} random={randomStudy} notify={setToast} reviewingDue={currentCardDue} onSaveImage={saveMemoryImage} />;
    if (location === '/practice') return <PracticePage section={practiceSection} setSection={v => { setPracticeSection(v); setQuestionIndex(0); setAnswer(null); }} question={currentExercise} answer={answer} choose={answerPractice} next={nextPractice} index={questionIndex} />;
    if (location === '/mistakes') return <MistakesPage mistakes={data.mistakes} vocabulary={vocab} onRetry={item => { const i = words.findIndex(w => w.id === item.id); setCardIndex(Math.max(0,i)); setFlipped(false); setLocation('/study'); }} />;
    if (location === '/mock-exam') return <ExamPage active={examActive} seconds={examSeconds} duration={examDuration} mode={examMode} paperType={examPaperType} questions={examQuestions} answers={examAnswers} setAnswers={setExamAnswers} start={startExam} startFull={startFullExam} finish={finishExam} result={examResult} review={examReview} />;
    if (location === '/stats') return <StatsPage data={data} />;
    if (location === '/cet-vocabulary') return <CETVocabularyPage words={cetData.words as CETWord[]} onAdd={word => importCETWords([word])} onImportLevel={level=>importCETWords((cetData.words as CETWord[]).filter(word=>level==='cet6'?word.six:!word.six))} existingTerms={vocab.map(item=>item.term.toLowerCase())} onStartExam={level => { startExam(level); setLocation('/mock-exam'); }} />;
    if (location === '/vocabulary') return <VocabularyPage items={filteredVocab} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} add={() => openAdd()} edit={openAdd} remove={deleteVocabulary} notify={setToast} onPhotoImport={savePhotoVocabulary} />;
    if (location === '/settings') return <SettingsPage language={language} onLanguageChange={changeLanguage} theme={theme} onThemeChange={changeTheme} installAvailable={Boolean(installPrompt)} installed={appInstalled} onInstall={installApp} onExport={exportBackup} onImport={importBackup} storageWritable={storageWritable} />;
    return <EmptyState title={copy.pageMissing} text={copy.pageMissingText} href="/" action={copy.backHome} />;
  })();

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar">
        <Link href="/" className="brand" data-testid="link-home-brand"><span className="brand-mark">字</span><span><span className="brand-name">{copy.brand}</span><span className="brand-caption">{copy.tagline}</span></span></Link>
        <div className="nav-label">{copy.space}</div>
        <nav className="nav-list" aria-label={copy.navLabel}>{nav.map(([href, meta]) => { const Icon = meta.icon; return <Link href={href} className={`nav-link ${location === href ? 'active' : ''}`} key={href} data-testid={`link-nav-${href.slice(1) || 'today'}`} aria-current={location === href ? 'page' : undefined}><Icon /><span>{({ '/':copy.today, '/study':copy.study, '/practice':copy.practice, '/mistakes':copy.mistakes, '/mock-exam':copy.exam, '/stats':copy.stats, '/vocabulary':copy.vocabulary, '/cet-vocabulary':copy.cet, '/settings':copy.settings } as Record<string,string>)[href]}</span></Link>; })}</nav>
        <div className="sidebar-foot"><strong>{copy.footerTitle}</strong>{copy.footerText}</div>
      </aside>
      <div className="main-area">
        <header className="topbar"><span className="topbar-kicker">{copy.top}</span><div className="topbar-actions"><span className="topbar-date">{new Intl.DateTimeFormat(language, { weekday:'short', month:'long', day:'numeric' }).format(new Date())}</span></div></header>
        <main className="page-wrap fade-in" key={location}>{pageContent}</main>
      </div>
      <nav className="mobile-nav" aria-label={copy.navLabel}>{nav.filter(([href])=>['/','/study','/practice','/mistakes','/stats','/cet-vocabulary'].includes(href)).map(([href, meta]) => { const Icon = meta.icon; const shortLabel = ({ '/':copy.homeShort, '/study':copy.studyShort, '/practice':copy.practiceShort, '/mistakes':copy.mistakesShort, '/stats':copy.statsShort, '/cet-vocabulary':copy.cetShort } as Record<string,string>)[href]; return <Link key={href} href={href} className={location === href ? 'active' : ''} data-testid={`mobile-nav-${href.slice(1) || 'today'}`}><Icon /><span>{shortLabel}</span></Link>; })}</nav>
      {toast && <div role="status" className="toast-message" data-testid="status-toast">{toast}</div>}
      {modalOpen ? <VocabularyModal editItem={editItem} form={form} setForm={setForm} close={() => { setEditItem(null); setModalOpen(false); }} save={saveVocabulary} /> : null}
    </div>
  );
}

function App() {
  return <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Switch>
    <Route path="/" component={StudyApp} />
    <Route path="/study" component={StudyApp} />
    <Route path="/practice" component={StudyApp} />
    <Route path="/mistakes" component={StudyApp} />
    <Route path="/mock-exam" component={StudyApp} />
    <Route path="/stats" component={StudyApp} />
    <Route path="/vocabulary" component={StudyApp} />
    <Route path="/cet-vocabulary" component={StudyApp} />
    <Route path="/settings" component={StudyApp} />
    <Route component={StudyApp} />
  </Switch></WouterRouter>;
}
export default App;
