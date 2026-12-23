import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { BarChart3, BookOpen, Bookmark, GraduationCap, Home, ListChecks, NotebookPen } from 'lucide-react';
import type { PhotoVocabularyDraft } from '@/components/PhotoVocabularyImport';
import {
  EmptyState, ExamPage, HomePage, MistakesPage, PracticePage, StatsPage, StudyPage,
  VocabularyModal, VocabularyPage,
} from '@/pages/StudyPages';

type VocabularyItem = {
  id: string; term: string; meaningZh: string; partOfSpeech: string;
  example: string; exampleZh: string; isCustom: boolean; category: 'word' | 'phrase';
};
type MistakeRecord = { itemId: string; wrongCount: number; correctStreak: number; priority: number; nextReviewAt: string; lastWrongAt: string };
type StudyLog = { date: string; reviewed: number; correct: number; seconds: number };
type ExamResult = { date: string; score: number; total: number; seconds: number };
type SavedData = { vocabulary: VocabularyItem[]; mistakes: MistakeRecord[]; logs: StudyLog[]; exams: ExamResult[] };
type Exercise = { section: string; prompt: string; answer: string; options: string[]; explanation: string; itemId?: string };
type UserAnswer = { prompt: string; selected: string; answer: string; explanation: string };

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
const todayKey = () => new Date().toISOString().slice(0, 10);
const readSaved = (): SavedData => {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}') as Partial<SavedData>;
    return {
      vocabulary: Array.isArray(parsed.vocabulary) ? [...seedVocabulary, ...parsed.vocabulary.filter(v => v.isCustom)] : seedVocabulary,
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
    };
  } catch { return { vocabulary: seedVocabulary, mistakes: [], logs: [], exams: [] }; }
};
const pageMeta: Record<string, { label: string; icon: typeof Home }> = {
  '/': { label:'Today', icon:Home }, '/study': { label:'Flashcards', icon:BookOpen },
  '/practice': { label:'Practice', icon:ListChecks }, '/mistakes': { label:'Review list', icon:Bookmark },
  '/mock-exam': { label:'Mock exam', icon:GraduationCap }, '/stats': { label:'My progress', icon:BarChart3 },
  '/vocabulary': { label:'Word bank', icon:NotebookPen },
};
const speak = (text: string, notify: (value: string) => void) => {
  if (!('speechSynthesis' in window)) { notify('Pronunciation is not available in this browser.'); return; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.onerror = () => notify('Could not play pronunciation. Please try again.');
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
  const [examQuestions, setExamQuestions] = useState<Exercise[]>([]);
  const [examAnswers, setExamAnswers] = useState<(string | null)[]>([]);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [examReview, setExamReview] = useState<UserAnswer[]>([]);

  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch { setToast('Could not save changes on this device.'); } }, [data]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 3100); return () => window.clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (!examActive) return;
    if (examSeconds <= 0) { finishExam(); return; }
    const timer = window.setTimeout(() => setExamSeconds(s => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [examActive, examSeconds]);

  const vocab = data.vocabulary;
  const words = vocab;
  const dueMistakes = data.mistakes.filter(m => new Date(m.nextReviewAt).getTime() <= Date.now());
  const todayLog = data.logs.find(log => log.date === todayKey());
  const filteredVocab = useMemo(() => vocab.filter(item => {
    const termMatches = `${item.term} ${item.meaningZh} ${item.example}`.toLowerCase().includes(search.toLowerCase());
    return termMatches && (filter === 'all' || (filter === 'custom' ? item.isCustom : item.category === filter));
  }), [vocab, search, filter]);
  const currentCard = words[cardIndex % Math.max(1, words.length)];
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
        if (!existing) return { ...prev, logs: dailyLog(prev.logs, 1, 1, 25) };
        const streak = existing.correctStreak + 1;
        mistakes = streak >= 3 ? prev.mistakes.filter(m => m.itemId !== itemId) : prev.mistakes.map(m => m.itemId === itemId ? { ...m, correctStreak: streak, priority: Math.max(1, m.priority - 1), nextReviewAt: new Date(Date.now() + (streak === 1 ? 86400000 : 3 * 86400000)).toISOString() } : m);
      } else {
        const now = new Date().toISOString();
        mistakes = existing
          ? prev.mistakes.map(m => m.itemId === itemId ? { ...m, wrongCount: m.wrongCount + 1, correctStreak: 0, priority: Math.min(5, m.priority + 1), lastWrongAt: now, nextReviewAt: new Date(Date.now() + 4 * 3600000).toISOString() } : m)
          : [...prev.mistakes, { itemId, wrongCount:1, correctStreak:0, priority:2, lastWrongAt:now, nextReviewAt:new Date(Date.now() + 4 * 3600000).toISOString() }];
      }
      return { ...prev, mistakes, logs: dailyLog(prev.logs, 1, correct ? 1 : 0, 25) };
    });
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
    nextStudy();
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
    if (!term || !form.meaningZh.trim()) { setToast('Please add an English item and its Chinese meaning.'); return; }
    if (editItem) {
      setData(prev => ({ ...prev, vocabulary:prev.vocabulary.map(item => item.id === editItem.id ? { ...item, ...form, term, meaningZh:form.meaningZh.trim() } : item) }));
      setToast('Your word has been updated.');
    } else {
      const item: VocabularyItem = { ...form, term, meaningZh:form.meaningZh.trim(), id:`custom-${Date.now()}`, isCustom:true };
      setData(prev => ({ ...prev, vocabulary:[...prev.vocabulary, item] })); setToast('Added to your word bank.');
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
      setToast('No new words were added. Check that selected items have a meaning and are not duplicates.');
      return;
    }
    setData(prev => ({ ...prev, vocabulary: [...prev.vocabulary, ...newItems] }));
    setToast(`${newItems.length} ${newItems.length === 1 ? 'item' : 'items'} added to your word bank.`);
  }
  function deleteVocabulary(item: VocabularyItem) {
    if (!window.confirm(`Delete “${item.term}” from your word bank?`)) return;
    setData(prev => ({ ...prev, vocabulary:prev.vocabulary.filter(v => v.id !== item.id), mistakes:prev.mistakes.filter(m => m.itemId !== item.id) }));
    setToast('Word removed from your bank.');
  }
  function startExam() {
    const pool = [...exerciseBank].sort(() => Math.random() - .5).slice(0, 10);
    setExamQuestions(pool); setExamAnswers(Array(10).fill(null)); setExamSeconds(600); setExamResult(null); setExamReview([]); setExamActive(true);
  }
  function finishExam() {
    if (!examActive) return;
    setExamActive(false);
    const score = examQuestions.reduce((sum, q, i) => sum + (examAnswers[i] === q.answer ? 1 : 0), 0);
    const elapsed = 600 - examSeconds;
    const result = { date:new Date().toISOString(), score, total:examQuestions.length, seconds:elapsed };
    setExamResult(result);
    setExamReview(examQuestions.map((q,i) => ({ prompt:q.prompt, selected:examAnswers[i] || 'No answer', answer:q.answer, explanation:q.explanation })));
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
      return { ...prev, mistakes, exams:[result, ...prev.exams], logs:dailyLog(prev.logs, examQuestions.length, score, elapsed) };
    });
  }

  const nav = Object.entries(pageMeta);
  const pageContent = (() => {
    if (location === '/') return <HomePage data={data} todayLog={todayLog} due={dueMistakes.length} vocabularyCount={vocab.length} />;
    if (location === '/study') return <StudyPage card={currentCard} index={cardIndex} total={words.length} flipped={flipped} setFlipped={setFlipped} advance={advanceStudy} previous={previousStudy} next={nextStudy} random={randomStudy} notify={setToast} />;
    if (location === '/practice') return <PracticePage section={practiceSection} setSection={v => { setPracticeSection(v); setQuestionIndex(0); setAnswer(null); }} question={currentExercise} answer={answer} choose={answerPractice} next={nextPractice} index={questionIndex} />;
    if (location === '/mistakes') return <MistakesPage mistakes={data.mistakes} vocabulary={vocab} onRetry={item => { const i = words.findIndex(w => w.id === item.id); setCardIndex(Math.max(0,i)); setFlipped(false); setLocation('/study'); }} />;
    if (location === '/mock-exam') return <ExamPage active={examActive} seconds={examSeconds} questions={examQuestions} answers={examAnswers} setAnswers={setExamAnswers} start={startExam} finish={finishExam} result={examResult} review={examReview} />;
    if (location === '/stats') return <StatsPage data={data} />;
    if (location === '/vocabulary') return <VocabularyPage items={filteredVocab} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} add={() => openAdd()} edit={openAdd} remove={deleteVocabulary} notify={setToast} onPhotoImport={savePhotoVocabulary} />;
    return <EmptyState title="This page wandered off" text="The page you are looking for is not in your study notebook." href="/" action="Back to today" />;
  })();

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar">
        <Link href="/" className="brand" data-testid="link-home-brand"><span className="brand-mark">字</span><span><span className="brand-name">Little by little</span><span className="brand-caption">English, every day</span></span></Link>
        <div className="nav-label">Your study space</div>
        <nav className="nav-list" aria-label="Main navigation">{nav.map(([href, meta]) => { const Icon = meta.icon; return <Link href={href} className={`nav-link ${location === href ? 'active' : ''}`} key={href} data-testid={`link-nav-${href.slice(1) || 'today'}`} aria-current={location === href ? 'page' : undefined}><Icon /><span>{meta.label}</span></Link>; })}</nav>
        <div className="sidebar-foot"><strong>Small steps count.</strong> A few thoughtful minutes today can make exam day feel familiar.</div>
      </aside>
      <div className="main-area">
        <header className="topbar"><span className="topbar-kicker">YOUR DAILY STUDY COMPANION</span><span className="topbar-date">{new Intl.DateTimeFormat('en', { weekday:'short', month:'short', day:'numeric' }).format(new Date())}</span></header>
        <main className="page-wrap fade-in" key={location}>{pageContent}</main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">{nav.map(([href, meta]) => { const Icon = meta.icon; return <Link key={href} href={href} className={location === href ? 'active' : ''} data-testid={`mobile-nav-${href.slice(1) || 'today'}`}><Icon /><span>{href === '/' ? 'Today' : href === '/study' ? 'Study' : href === '/practice' ? 'Practice' : href === '/mistakes' ? 'Review' : href === '/mock-exam' ? 'Exam' : href === '/vocabulary' ? 'Words' : 'Stats'}</span></Link>; })}</nav>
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
    <Route component={StudyApp} />
  </Switch></WouterRouter>;
}
export default App;
