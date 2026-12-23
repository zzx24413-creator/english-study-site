import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Check, CircleHelp, Clock3, GraduationCap, NotebookPen, Plus, RotateCcw, Search, Shuffle, Sparkles, Target, Trash2, Volume2, X, Pencil, Camera } from 'lucide-react';
import { PhotoVocabularyImport, type PhotoVocabularyDraft } from '../components/PhotoVocabularyImport';
import { MemoryVisual, getMemoryVisual } from '../lib/memory-visuals';

export type VocabularyItem = { id:string; term:string; meaningZh:string; partOfSpeech:string; example:string; exampleZh:string; isCustom:boolean; category:'word'|'phrase'; memoryImage?:string; imageCategory?:string };
export type MistakeRecord = { itemId:string; wrongCount:number; correctStreak:number; priority:number; nextReviewAt:string; lastWrongAt:string };
export type StudyLog = { date:string; reviewed:number; correct:number; seconds:number };
export type ExamResult = { date:string; score:number; total:number; seconds:number; fullPaper?:boolean; subjectiveSubmitted?:number; subjectiveTotal?:number };
export type SavedData = { vocabulary:VocabularyItem[]; mistakes:MistakeRecord[]; logs:StudyLog[]; exams:ExamResult[] };
export type Exercise = { section:string; prompt:string; answer:string; options:string[]; explanation:string; kind?:'listening'|'reading'|'writing'|'translation'; passage?:string; audioText?:string; points?:number; subjective?:boolean };
export type UserAnswer = { prompt:string; selected:string; answer:string; explanation:string };

type UiLanguage = 'zh-CN' | 'en' | 'ja';
const uiLanguage = (): UiLanguage => { try { const value = localStorage.getItem('english-study-language'); return value === 'en' || value === 'ja' ? value : 'zh-CN'; } catch { return 'zh-CN'; } };
const uiText: Record<string, { en: string; ja: string }> = {
  "每天进步一点点": {
    "en": "Small steps every day",
    "ja": "毎日少しずつ前進"
  },
  "从今天开始，稳稳提升考试信心。": {
    "en": "Build your confidence, one day at a time.",
    "ja": "毎日少しずつ、試験への自信をつけましょう。"
  },
  "每天记住一个实用单词，积累一点小小的进步。": {
    "en": "Learn a useful word each day and let small gains add up.",
    "ja": "毎日使える単語を一つ覚えて、小さな成長を積み重ねましょう。"
  },
  "开始今天的学习": {
    "en": "Start today's study",
    "ja": "今日の学習を始める"
  },
  "词汇": {
    "en": "Vocabulary",
    "ja": "単語帳"
  },
  "记忆": {
    "en": "Memory",
    "ja": "記憶"
  },
  "你的学习节奏": {
    "en": "YOUR LEARNING RHYTHM",
    "ja": "学習のリズム"
  },
  "每天花几分钟，坚持就有收获": {
    "en": "A few minutes a day make a difference",
    "ja": "毎日数分の積み重ねが力になります"
  },
  "查看学习统计": {
    "en": "View statistics",
    "ja": "学習統計を見る"
  },
  "不必追求完美连续打卡，随时回来继续学习就好。": {
    "en": "No need for a perfect streak. Just come back whenever you're ready.",
    "ja": "毎日続けられなくても大丈夫。いつでも戻ってきてください。"
  },
  "今日学习目标": {
    "en": "Today's goal",
    "ja": "今日の目標"
  },
  "“千里之行，始于足下。”": {
    "en": "“A journey of a thousand miles begins with a single step.”",
    "ja": "「千里の道も一歩から。」"
  },
  "— 送给今天的自己": {
    "en": "— A note to your future self",
    "ja": "— 未来の自分へのメッセージ"
  },
  "从这里继续": {
    "en": "KEEP GOING",
    "ja": "この調子で続けよう"
  },
  "接下来可以做什么": {
    "en": "What would you like to do next?",
    "ja": "次は何をしますか？"
  },
  "学习进度": {
    "en": "Study progress",
    "ja": "学習の進捗"
  },
  "想一想：这个单词是什么意思？": {
    "en": "Think: what does this word mean?",
    "ja": "この単語の意味を考えてみましょう。"
  },
  "✦ 每天进步一点点": {
    "en": "✦ A little progress every day",
    "ja": "✦ 毎日少しずつ前進"
  },
  "上一个": {
    "en": "Previous",
    "ja": "前へ"
  },
  "随机抽一个": {
    "en": "Random",
    "ja": "ランダム"
  },
  "下一个": {
    "en": "Next",
    "ja": "次へ"
  },
  "听发音": {
    "en": "Listen",
    "ja": "発音を聞く"
  },
  "也可以点击卡片翻转查看释义": {
    "en": "Tap the card to reveal its meaning",
    "ja": "カードをタップして意味を確認"
  },
  "记忆自测": {
    "en": "QUICK SELF-CHECK",
    "ja": "記憶チェック"
  },
  "这次记住了吗？": {
    "en": "Did you remember it?",
    "ja": "覚えましたか？"
  },
  "如实选择，系统会帮你安排复习。": {
    "en": "Be honest — your review plan will adapt to your answer.",
    "ja": "正直に選んでください。復習計画に反映します。"
  },
  "记住了": {
    "en": "Got it",
    "ja": "覚えた"
  },
  "还不熟悉": {
    "en": "Need practice",
    "ja": "もう少し練習"
  },
  "单词应用": {
    "en": "Word use",
    "ja": "単語の使い方"
  },
  "短语应用": {
    "en": "Phrase use",
    "ja": "フレーズの使い方"
  },
  "选词填空": {
    "en": "Banked cloze",
    "ja": "語句補充"
  },
  "提交试卷": {
    "en": "Submit exam",
    "ja": "試験を提出"
  },
  "待复习错题": {
    "en": "Mistakes to review",
    "ja": "復習する間違い"
  },
  "优先复习最需要巩固的词条": {
    "en": "Prioritize the words that need more practice",
    "ja": "復習が必要な単語を優先しましょう"
  },
  "再练一次": {
    "en": "Try again",
    "ja": "もう一度"
  },
  "答错的词条会在几小时后、一天后和几天后再次出现。连续答对三次后，将从错题本中移除。": {
    "en": "Mistakes return for review after a few hours, then a day, then a few days. Three correct answers in a row remove a word from this list.",
    "ja": "間違えた単語は数時間後、翌日、その数日後に再び出題されます。3回連続で正解すると、このリストから削除されます。"
  },
  "考试进行中": {
    "en": "EXAM IN PROGRESS",
    "ja": "試験中"
  },
  "提交前可以随时修改答案。": {
    "en": "You can change your answers before submitting.",
    "ja": "提出前に回答を変更できます。"
  },
  "本次成绩": {
    "en": "Result",
    "ja": "今回の結果"
  },
  "成绩不错！你的努力正在积累。": {
    "en": "Great work! Your effort is adding up.",
    "ja": "よくできました！努力が実を結んでいます。"
  },
  "这次检测很有价值，看看解析，继续进步。": {
    "en": "This attempt is useful too. Review the explanations and keep improving.",
    "ja": "今回の結果も大切な一歩です。解説を確認して次に進みましょう。"
  },
  "再测一次": {
    "en": "Try again",
    "ja": "もう一度"
  },
  "收起答案解析": {
    "en": "Hide answers",
    "ja": "解説を閉じる"
  },
  "查看答案解析": {
    "en": "Review answers",
    "ja": "解答と解説を見る"
  },
  "练习，是安心试错的地方。": {
    "en": "Practice is a safe place to make mistakes.",
    "ja": "練習では安心して間違えることができます。"
  },
  "本次模拟考试包含词汇、短语和选词填空题，题目来自课本词库。成绩仅保存在当前设备。": {
    "en": "This mock exam includes vocabulary, phrases, and cloze questions from your study list. Results are saved on this device only.",
    "ja": "この模擬試験には、単語・フレーズ・語句補充の問題が含まれます。結果はこの端末にのみ保存されます。"
  },
  "开始模拟考试": {
    "en": "Start mock exam",
    "ja": "模擬試験を始める"
  },
  "先去热身练习": {
    "en": "Warm up with practice",
    "ja": "練習でウォームアップ"
  },
  "开始前的小提示": {
    "en": "A QUICK TIP BEFORE YOU START",
    "ja": "始める前のヒント"
  },
  "不必紧张，把它当作一次练习。": {
    "en": "No pressure. Treat this as practice.",
    "ja": "緊張せず、練習だと思って取り組みましょう。"
  },
  "倒计时结束后会自动交卷。完成后可以查看每道题的解析。": {
    "en": "Your answers are submitted when the timer ends. You can review each explanation afterward.",
    "ja": "制限時間が終了すると自動的に提出されます。終了後に各問題の解説を確認できます。"
  },
  "最近七天": {
    "en": "LAST 7 DAYS",
    "ja": "過去7日間"
  },
  "每日练习词数": {
    "en": "Words practiced each day",
    "ja": "毎日の練習単語数"
  },
  "考试记录": {
    "en": "EXAM HISTORY",
    "ja": "試験履歴"
  },
  "模拟考试历史": {
    "en": "Mock exam history",
    "ja": "模擬試験の履歴"
  },
  "你的第一次模拟考试还在等你": {
    "en": "Your first mock exam is waiting",
    "ja": "初めての模擬試験に挑戦しましょう"
  },
  "准备好后，可以先做一组练习。": {
    "en": "Warm up with a practice set when you're ready.",
    "ja": "準備ができたら、まず練習問題に挑戦しましょう。"
  },
  "每日学习记录": {
    "en": "DAILY STUDY LOG",
    "ja": "毎日の学習記録"
  },
  "每一次学习都值得记录": {
    "en": "Every study session counts",
    "ja": "すべての学習に意味があります"
  },
  "从今天开始，写下你的第一条学习记录": {
    "en": "Start your first study log today",
    "ja": "今日から最初の学習記録を始めましょう"
  },
  "学习几个单词后，这里就会显示你的每日学习记录。": {
    "en": "Your daily activity will appear here after you study a few words.",
    "ja": "単語をいくつか学習すると、ここに毎日の記録が表示されます。"
  },
  "拍照导入": {
    "en": "Import photo",
    "ja": "写真から取り込む"
  },
  "添加词条": {
    "en": "Add entry",
    "ja": "項目を追加"
  },
  "全部词条": {
    "en": "All entries",
    "ja": "すべて"
  },
  "单词": {
    "en": "Words",
    "ja": "単語"
  },
  "常用短语": {
    "en": "Common phrase",
    "ja": "よく使うフレーズ"
  },
  "我添加的": {
    "en": "Custom",
    "ja": "自分で追加"
  },
  "英文单词或短语 *": {
    "en": "English word or phrase *",
    "ja": "英単語またはフレーズ *"
  },
  "中文释义 *": {
    "en": "Meaning *",
    "ja": "意味 *"
  },
  "词条类型": {
    "en": "Entry type",
    "ja": "項目の種類"
  },
  "短语": {
    "en": "Phrase",
    "ja": "フレーズ"
  },
  "词性": {
    "en": "Part of speech",
    "ja": "品詞"
  },
  "英文例句": {
    "en": "Example sentence",
    "ja": "例文"
  },
  "例句翻译": {
    "en": "Example translation",
    "ja": "例文の翻訳"
  },
  "取消": {
    "en": "Cancel",
    "ja": "キャンセル"
  },
  "保存修改": {
    "en": "Save changes",
    "ja": "変更を保存"
  },
  "添加到我的词库": {
    "en": "Add to my vocabulary",
    "ja": "単語帳に追加"
  },
  "编辑词条": {
    "en": "Edit entry",
    "ja": "項目を編集"
  },
  "关闭表单": {
    "en": "Close form",
    "ja": "フォームを閉じる"
  },
  "搜索英文或中文": {
    "en": "Search English or Chinese",
    "ja": "英語または中国語で検索"
  },
  "搜索我的词库": {
    "en": "Search my vocabulary",
    "ja": "単語帳を検索"
  },
  "筛选词库": {
    "en": "Filter vocabulary",
    "ja": "単語帳を絞り込む"
  },
  "课本词库": {
    "en": "VOCABULARY",
    "ja": "単語帳"
  },
  "把所有单词都收进一个词库": {
    "en": "All your words, in one place",
    "ja": "すべての単語を一か所にまとめましょう"
  },
  "从课本重点词汇开始，也可以随时添加对你重要的新词。": {
    "en": "Start with textbook vocabulary or add words that matter to you.",
    "ja": "教科書の重要単語から始めて、覚えたい単語を自由に追加できます。"
  },
  "共": {
    "en": "Total",
    "ja": "合計"
  },
  "我的词条": {
    "en": "My entry",
    "ja": "自分で追加した項目"
  },
  "课本重点词": {
    "en": "Textbook word",
    "ja": "教科書の重要単語"
  },
  "点击揭晓答案": {
    "en": "Reveal answer",
    "ja": "答えを見る"
  },
  "收起释义": {
    "en": "Hide meaning",
    "ja": "意味を隠す"
  },
  "点击翻转单词卡片": {
    "en": "Flip flashcard",
    "ja": "単語カードをめくる"
  },
  "我的单词": {
    "en": "My word",
    "ja": "自分の単語"
  },
  "课本重点词汇": {
    "en": "Key textbook vocabulary",
    "ja": "教科書の重要単語"
  },
  "词库还在等你": {
    "en": "Your vocabulary list is waiting",
    "ja": "単語帳があなたを待っています"
  },
  "先添加一些单词，就可以开始学习啦。": {
    "en": "Add a few words to get started.",
    "ja": "単語をいくつか追加して始めましょう。"
  },
  "打开我的词库": {
    "en": "Open vocabulary",
    "ja": "単語帳を開く"
  },
  "每日单词 · FLASHCARDS": {
    "en": "DAILY WORDS · FLASHCARDS",
    "ja": "今日の単語 · フラッシュカード"
  },
  "今天也来记住几个单词吧": {
    "en": "Let's learn a few words today",
    "ja": "今日も単語を覚えましょう"
  },
  "先看英文，试着回忆中文意思，再翻开卡片核对。": {
    "en": "Read the word, recall its meaning, then flip the card to check.",
    "ja": "英単語を見て意味を思い出し、カードをめくって確認しましょう。"
  },
  "学习巩固": {
    "en": "Practice",
    "ja": "練習"
  },
  "练习巩固": {
    "en": "PRACTICE",
    "ja": "練習"
  },
  "把单词放进句子里": {
    "en": "Put words into context",
    "ja": "単語を文脈の中で使う"
  },
  "结合语境理解词汇，让记忆更加牢固。": {
    "en": "Understand vocabulary in context to make it stick.",
    "ja": "文脈と一緒に理解すると、記憶に残りやすくなります。"
  },
  "练习分类": {
    "en": "Practice categories",
    "ja": "練習の種類"
  },
  "第": {
    "en": "Question",
    "ja": "問題"
  },
  "回答正确，做得好！": {
    "en": "Correct! Well done!",
    "ja": "正解です！よくできました！"
  },
  "差一点点，再记住这个知识点！": {
    "en": "Almost! Remember this point for next time.",
    "ja": "あと少し！次回のためにこのポイントを覚えておきましょう。"
  },
  "下一题": {
    "en": "Next question",
    "ja": "次の問題"
  },
  "选择最符合句意的单词或短语。": {
    "en": "Choose the word or phrase that best fits the sentence.",
    "ja": "文に最も合う単語またはフレーズを選んでください。"
  },
  "错题复习本": {
    "en": "Mistakes",
    "ja": "間違いノート"
  },
  "越是容易忘记，越值得多看一眼": {
    "en": "The words you forget deserve another look",
    "ja": "忘れやすい単語こそ、もう一度確認しましょう"
  },
  "每一次重新练习，都会让单词变得更熟悉。": {
    "en": "Every review makes a word more familiar.",
    "ja": "復習するたびに、単語が身近になります。"
  },
  "错题本词条": {
    "en": "Words in review",
    "ja": "復習する項目"
  },
  "需要再次巩固的单词和短语": {
    "en": "Words and phrases to reinforce",
    "ja": "もう一度覚えたい単語とフレーズ"
  },
  "今日待复习": {
    "en": "Due today",
    "ja": "今日の復習"
  },
  "科学安排复习时间": {
    "en": "Review at the right time",
    "ja": "適切なタイミングで復習"
  },
  "暂时记不住的词条会出现在这里，方便你之后再次巩固。": {
    "en": "Words you haven't mastered yet will appear here for another review.",
    "ja": "まだ覚えていない単語は、復習のためにここに表示されます。"
  },
  "目前还没有错题": {
    "en": "No mistakes yet",
    "ja": "間違いはまだありません"
  },
  "开始练习": {
    "en": "Start practicing",
    "ja": "練習を始める"
  },
  "模拟考试": {
    "en": "Mock exam",
    "ja": "模擬試験"
  },
  "检验一下自己的掌握程度": {
    "en": "Check what you've learned",
    "ja": "学習の成果を確認しましょう"
  },
  "10 道课本风格题目，限时 10 分钟。把它当作一次练习就好。": {
    "en": "10 textbook-style questions in 10 minutes. Treat it as a practice session.",
    "ja": "教科書形式の問題が10問、制限時間は10分です。練習だと思って取り組みましょう。"
  },
  "学习统计": {
    "en": "Statistics",
    "ja": "学習統計"
  },
  "看看自己已经走了多远": {
    "en": "Look how far you've come",
    "ja": "ここまでの成長を振り返りましょう"
  },
  "进步来自一次次小小的练习，这里记录着你的努力。": {
    "en": "Progress comes from small, repeated efforts. Here's your journey.",
    "ja": "小さな努力の積み重ねが成長につながります。学習の記録を見てみましょう。"
  },
  "累计学习词数": {
    "en": "Words reviewed",
    "ja": "学習した単語数"
  },
  "答题正确率": {
    "en": "Accuracy",
    "ja": "正答率"
  },
  "累计学习时长": {
    "en": "Study time",
    "ja": "学習時間"
  },
  "所有学习记录累计": {
    "en": "Across all study sessions",
    "ja": "すべての学習記録の合計"
  },
  "从第一次作答开始积累": {
    "en": "Your progress starts with your first answer",
    "ja": "最初の回答から記録が始まります"
  },
  "当前设备记录的专注分钟数": {
    "en": "Focused minutes on this device",
    "ja": "この端末で記録された学習時間（分）"
  },
  "共 ": {
    "en": "Total ",
    "ja": "合計 "
  },
  "个词条": {
    "en": "entries",
    "ja": "件"
  },
  "暂时没有找到匹配词条": {
    "en": "No matching entries",
    "ja": "一致する項目がありません"
  },
  "这里还没有词条": {
    "en": "No entries yet",
    "ja": "項目はまだありません"
  },
  "试试缩短关键词，或切换筛选条件查看完整词库。": {
    "en": "Try a shorter search or change the filter.",
    "ja": "検索語を短くするか、絞り込み条件を変更してください。"
  },
  "可以手动添加单词，或导入课本照片来建立词库。": {
    "en": "Add words manually or import a photo of your textbook.",
    "ja": "単語を手動で追加するか、教科書の写真を取り込んでください。"
  },
  "播放": {
    "en": "Play",
    "ja": "再生"
  },
  "的发音": {
    "en": " pronunciation",
    "ja": " の発音"
  },
  "编辑": {
    "en": "Edit",
    "ja": "編集"
  },
  "删除": {
    "en": "Delete",
    "ja": "削除"
  },
  "课本词条": {
    "en": "Textbook entry",
    "ja": "教科書の項目"
  },
  "英文单词或短语": {
    "en": "English word or phrase",
    "ja": "英単語またはフレーズ"
  },
  "例如：坚持；持续做某事": {
    "en": "e.g. persist; keep doing something",
    "ja": "例：persist（続ける）"
  },
  "noun, verb, phrase": {
    "en": "noun, verb, phrase",
    "ja": "名詞、動詞、フレーズ"
  },
  "你的答案：": {
    "en": "Your answer: ",
    "ja": "あなたの回答："
  },
  "正确答案：": {
    "en": "Correct answer: ",
    "ja": "正解："
  },
  "我的词库": {
    "en": "My vocabulary",
    "ja": "自分の単語帳"
  },
  "单词学习": {
    "en": "Word study",
    "ja": "単語学習"
  },
  "个单词": {
    "en": "words",
    "ja": "語"
  },
  "题": {
    "en": "questions",
    "ja": "問"
  },
  "已完成": {
    "en": "Completed",
    "ja": "完了"
  },
  "用时": {
    "en": "Time taken",
    "ja": "所要時間"
  },
  "分钟": {
    "en": "min",
    "ja": "分"
  },
  "道题": {
    "en": "questions",
    "ja": "問"
  },
  "个学习日": {
    "en": "study days",
    "ja": "学習日"
  },
  "正确": {
    "en": "correct",
    "ja": "正解"
  },
  "匹配": {
    "en": "matching",
    "ja": "一致"
  },
  "今日已学习": {
    "en": "Studied today",
    "ja": "今日の学習"
  },
  "每一步积累都有意义": {
    "en": "Every small step counts",
    "ja": "小さな一歩が大切です"
  },
  "待复习词条": {
    "en": "Entries due for review",
    "ja": "復習が必要な項目"
  },
  "错题本里等待巩固的词条": {
    "en": "Words waiting for review",
    "ja": "復習を待っている単語"
  },
  "课本重点词汇与自定义词条": {
    "en": "Textbook words and custom entries",
    "ja": "教科書の単語と追加した項目"
  },
  "错题本会帮你记住它们": {
    "en": "Your review list will help you remember them",
    "ja": "復習リストでしっかり覚えましょう"
  },
  "检验自己的掌握情况": {
    "en": "Check your progress",
    "ja": "理解度を確認"
  },
  "10 道限时模拟考试题目": {
    "en": "10 timed mock exam questions",
    "ja": "時間制限付きの模擬試験10問"
  },
  "认识几个新单词": {
    "en": "Learn a few new words",
    "ja": "新しい単語をいくつか覚える"
  },
  "翻看课本重点词汇卡片": {
    "en": "Review key textbook flashcards",
    "ja": "教科書の重要単語カードを確認"
  },
  "做一组巩固练习": {
    "en": "Complete a practice set",
    "ja": "練習問題に取り組む"
  },
  "在真实句子中运用词汇": {
    "en": "Use vocabulary in real sentences",
    "ja": "実際の文で単語を使う"
  },
  "复习容易忘记的词": {
    "en": "Review words you often forget",
    "ja": "忘れやすい単語を復習"
  },
  "优先级": {
    "en": "Priority",
    "ja": "優先度"
  },
  "答错": {
    "en": "Incorrect",
    "ja": "間違い"
  },
  "次": {
    "en": "times",
    "ja": "回"
  },
  "连续答对": {
    "en": "Correct in a row",
    "ja": "連続正解"
  },
  "可以复习了": {
    "en": "Ready to review",
    "ja": "復習できます"
  },
  "下次复习：": {
    "en": "Next review: ",
    "ja": "次回の復習："
  },
  "上一个单词": {
    "en": "Previous word",
    "ja": "前の単語"
  },
  "今天学习目标": {
    "en": "Today's goal",
    "ja": "今日の目標"
  },
  "最近七天的每日练习词数统计": {
    "en": "Daily words practiced over the last seven days",
    "ja": "過去7日間の毎日の練習単語数"
  },
  "页面暂时走丢了": {
    "en": "Page not found",
    "ja": "ページが見つかりません"
  },
  "你访问的页面不在学习空间中。": {
    "en": "This page is not part of your study space.",
    "ja": "アクセスしたページは学習スペースにありません。"
  },
  "返回首页": {
    "en": "Back to home",
    "ja": "ホームに戻る"
  },
  "还没有词条": {
    "en": "No entries yet",
    "ja": "項目はまだありません"
  },
  "个待复习词条": {
    "en": "entries due for review",
    "ja": "復習が必要な項目"
  },
  "今日复习": {
    "en": "Due for review today",
    "ja": "今日の復習"
  }
};
const tr = (value: string): string => { const language=uiLanguage(); return language==='zh-CN' ? value : (uiText[value]?.[language] || value); };
const locale = () => uiLanguage();
// Use local calendar dates consistently with the study logs created in App.tsx.
const localDayKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};


export function PageHeading({eyebrow,title,subtitle,action}: {eyebrow:string;title:string;subtitle:string;action?:ReactNode}) {
  return <div className="page-heading"><div><div className="eyebrow">{tr(eyebrow)}</div><h1>{tr(title)}</h1><p className="page-subtitle">{tr(subtitle)}</p></div>{action}</div>;
}
export function EmptyState({icon,title,text,href,action,onAction}: {icon?:ReactNode;title:string;text:string;href?:string;action?:string;onAction?:()=>void}) {
  return <div className="empty-state"><div className="empty-icon">{icon || <CircleHelp />}</div><strong>{tr(title)}</strong><p>{tr(text)}</p>{href && action && <Link className="button secondary small" href={href} data-testid="link-empty-action">{tr(action)} <ArrowRight /></Link>}{!href && action && onAction && <button className="button secondary small" onClick={onAction} data-testid="button-empty-action">{tr(action)} <ArrowRight /></button>}</div>;
}
export function HomePage({ data,todayLog,due,vocabularyCount }: {data:SavedData;todayLog?:StudyLog;due:number;vocabularyCount:number}) {
  const reviewed=todayLog?.reviewed||0;
  const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=localDayKey(d);return{key,label:d.toLocaleDateString(locale(),{weekday:'narrow'}),done:data.logs.some(l=>l.date===key&&l.reviewed>0)};});
  return <>
    <section className="panel hero-panel"><div className="hero-copy"><div className="eyebrow">{tr("每天进步一点点")}</div><h1>{tr("从今天开始，稳稳提升考试信心。")}</h1><p className="page-subtitle">{tr("每天记住一个实用单词，积累一点小小的进步。")}</p><div style={{marginTop:22}}><Link href="/study" className="button" data-testid="button-start-study"><BookOpen/> {tr("开始今天的学习")} <ArrowRight/></Link></div></div><div className="hero-aside" aria-hidden="true"><div className="book-orbit">{tr("词汇")}<br/>{tr("记忆")}</div></div></section>
    <section className="grid home-metrics">
      <Metric title="今日已学习" value={reviewed} caption="每一步积累都有意义" icon={<BookOpen/>} testId="text-reviewed-today"/>
      <Metric title="待复习词条" value={due} caption="到期后优先进入学习队列" icon={<RotateCcw/>} testId="text-due-review"/>
      <Metric title="我的词库" value={vocabularyCount} caption="课本重点词汇与自定义词条" icon={<NotebookPen/>} testId="text-vocabulary-count"/>
    </section>
    <section className="panel daily-plan-panel">
      <div className="daily-plan-heading"><div><div className="eyebrow">TODAY'S PLAN</div><h2 className="section-title">今日学习计划</h2><p className="page-subtitle">先完成到期复习，再继续学习新词。每天 10 个词，循序渐进。</p></div><Link href="/study" className="button small">开始今日计划 <ArrowRight/></Link></div>
      <div className="daily-plan-progress"><div className="daily-plan-progress-label"><span>每日目标</span><strong>{Math.min(reviewed,10)} / 10</strong></div><div className="progress-line"><span style={{width:`${Math.min(100,reviewed/10*100)}%`}}/></div></div>
      <div className="daily-plan-tasks"><div className="daily-plan-task"><span className="daily-plan-task-icon"><RotateCcw size={17}/></span><span><strong>到期复习</strong><small>{due ? '有 '+due+' 个词条需要巩固，已排在学习队列前面。' : '目前没有到期复习，继续保持。'}</small></span><b>{due}</b></div><div className="daily-plan-task"><span className="daily-plan-task-icon"><BookOpen size={17}/></span><span><strong>每日学习目标</strong><small>{reviewed>=10?'今日目标已完成，想继续也可以。':'再学习 '+(10-reviewed)+' 个词条即可完成今日目标。'}</small></span><b>{Math.max(0,10-reviewed)}</b></div></div>
    </section>
    <section className="grid home-lower"><div className="panel panel-pad"><div className="section-head"><div><div className="eyebrow">{tr("你的学习节奏")}</div><h2 className="section-title">{tr("每天花几分钟，坚持就有收获")}</h2></div><Link href="/stats" className="button ghost small" data-testid="link-home-stats">{tr("查看学习统计")} <ArrowRight/></Link></div><p className="page-subtitle">{tr("不必追求完美连续打卡，随时回来继续学习就好。")}</p><div className="streak-days">{week.map(d=><div className="streak-day" key={d.key}><div className={`streak-dot ${d.done?'done':''}`} data-testid={`status-study-${d.key}`}>{d.done?<Check size={13}/>: '·'}</div>{d.label}</div>)}</div><div className="progress-line"><span style={{width:`${Math.min(100,Math.round(reviewed/10*100))}%`}}/></div><div className="progress-meta"><span>{tr("今日学习目标")}</span><span>{Math.min(reviewed,10)} / 10 {tr('个单词')}</span></div><div className="quote-strip">{tr("“千里之行，始于足下。”")}<span>{tr("— 送给今天的自己")}</span></div></div>
      <div className="panel panel-pad"><div className="eyebrow">{tr("从这里继续")}</div><h2 className="section-title" style={{marginBottom:17}}>{tr("接下来可以做什么")}</h2><div className="quick-links"><QuickLink href="/study" title="认识几个新单词" text="翻看课本重点词汇卡片" testId="link-quick-flashcards"/><QuickLink href="/practice" title="做一组巩固练习" text="在真实句子中运用词汇" testId="link-quick-practice"/><QuickLink href="/mistakes" title="复习容易忘记的词" text={due?`${due} ${tr('个待复习词条')}`:tr('错题本会帮你记住它们')} testId="link-quick-review"/><QuickLink href="/mock-exam" title="检验自己的掌握情况" text="10 道限时模拟考试题目" testId="link-quick-exam"/></div></div>
    </section>
  </>;
}
function Metric({title,value,caption,icon,testId}:{title:string;value:number;caption:string;icon:ReactNode;testId:string}){return <div className="panel metric"><div className="metric-top"><span>{tr(title)}</span><span className="metric-icon">{icon}</span></div><div className="metric-value" data-testid={testId}>{value}</div><div className="metric-caption">{tr(caption)}</div></div>}
function QuickLink({href,title,text,testId}:{href:string;title:string;text:string;testId:string}){return <Link href={href} className="quick-link" data-testid={testId}><span><strong>{tr(title)}</strong><span>{tr(text)}</span></span><ArrowRight/></Link>}

export function StudyPage({card,vocabulary,index,total,flipped,setFlipped,advance,previous,next,random,notify,reviewingDue=false,onSaveImage}:{card?:VocabularyItem;vocabulary:VocabularyItem[];index:number;total:number;flipped:boolean;setFlipped:(v:boolean)=>void;advance:(v:boolean)=>void;previous:()=>void;next:()=>void;random:()=>void;notify:(v:string)=>void;reviewingDue?:boolean;onSaveImage:(itemId:string,dataUrl:string)=>void}) {
  const [mode,setMode]=useState<'flashcard'|'image-first'|'image-choice'|'word-choice'|'spelling'|'sentence'>('flashcard');
  const [choice,setChoice]=useState<string|null>(null);
  const [revealed,setRevealed]=useState(false);
  const [typedAnswer,setTypedAnswer]=useState('');
  const [typedChecked,setTypedChecked]=useState(false);
  useEffect(()=>{setChoice(null);setRevealed(false);setTypedAnswer('');setTypedChecked(false);},[card?.id,mode]);
  if(!card)return <EmptyState icon={<BookOpen/>} title="词库还在等你" text="先添加一些单词，就可以开始学习啦。" href="/vocabulary" action="打开我的词库"/>;
  const flip=()=>setFlipped(!flipped);
  const progress=total?Math.round((index+1)/total*100):0;
  const pool=vocabulary.filter(item=>item.id!==card.id);
  const currentVisual=getMemoryVisual(card);
  const shuffled=[...pool]
    .filter(item=>getMemoryVisual(item).emoji!==currentVisual.emoji)
    .sort((a,b)=>getMemoryVisual(a).label.localeCompare(getMemoryVisual(b).label))
    .filter((item,i,all)=>all.findIndex(other=>getMemoryVisual(other).emoji===getMemoryVisual(item).emoji)===i)
    .slice(0,3);
  const options=[card,...shuffled].sort((a,b)=>a.term.localeCompare(b.term));
  const answer=choice===null?null:choice===card.id;
  const typedCorrect=typedAnswer.trim().toLocaleLowerCase()===card.term.trim().toLocaleLowerCase();
  const sentenceIndex=card.example.toLocaleLowerCase().indexOf(card.term.toLocaleLowerCase());
  const sentencePrompt=sentenceIndex>=0?card.example.slice(0,sentenceIndex)+'_____'+card.example.slice(sentenceIndex+card.term.length):'';
  const submitChoice='),'i'),'_____'):'';
  const submitChoice=(value:string)=>{
    if(choice!==null)return;
    setChoice(value);
    const correct=value===card.id;
    window.setTimeout(()=>{advance(correct);setChoice(null);},850);
  };
  const saveImage=(file?:File)=>{
    if(!file)return;
    if(!file.type.startsWith('image/')){notify('请选择图片文件。');return;}
    if(file.size>5*1024*1024){notify('图片请控制在 5 MB 以内。');return;}
    const reader=new FileReader();
    reader.onload=()=>{
      if(typeof reader.result!=='string')return;
      const image=new Image();
      image.onload=()=>{
        const scale=Math.min(1,900/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(image.width*scale));
        canvas.height=Math.max(1,Math.round(image.height*scale));
        const context=canvas.getContext('2d');
        if(!context){notify('图片处理失败，请重试。');return;}
        context.drawImage(image,0,0,canvas.width,canvas.height);
        const compressed=canvas.toDataURL('image/jpeg',0.78);
        onSaveImage(card.id,compressed);
        notify('单词记忆图片已压缩并保存到本机。');
      };
      image.onerror=()=>notify('图片无法读取，请更换一张图片。');
      image.src=reader.result;
    };
    reader.onerror=()=>notify('图片读取失败，请重试。');
    reader.readAsDataURL(file);
  };
  const visual=card.memoryImage
    ? <img src={card.memoryImage} alt={`${card.term} 的专属记忆图片`} className="memory-photo"/>
    : <MemoryVisual item={card}/>;
  return <div className="study-experience">
    <PageHeading eyebrow="每日单词 · IMAGE MEMORY" title="用画面，把单词记得更牢" subtitle="先建立画面联想，再回忆英文和中文含义；练习结果会进入每日复习计划。"/>
    <div className="study-mode-tabs" role="group" aria-label="学习模式">
      {([['flashcard','经典单词卡'],['image-first','看图记单词'],['image-choice','看图选单词'],['word-choice','看词选图片'],['spelling','拼写回忆'],['sentence','例句填空']] as const).map(([value,label])=><button key={value} className={mode===value?'active':''} onClick={()=>setMode(value)}>{label}</button>)}
    </div>
    <div className="study-progress"><div className="study-progress-copy"><span>{tr("学习进度")}</span><strong>{index+1} / {total}</strong></div><div className="study-progress-track"><span style={{width:`${progress}%`}}/></div></div>
    <div className="study-stage">
      {mode==='flashcard'&&<div className="study-card-shell"><div className="study-card-decoration study-card-decoration-one"/><div className="study-card-decoration study-card-decoration-two"/>
        <div className="study-card-content" role="button" tabIndex={0} aria-label={tr('点击翻转单词卡片')} onClick={flip} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();}}} data-testid="card-flashcard">
          <div className="study-card-top"><span>{reviewingDue?tr('今日复习'):tr(card.isCustom?'我的单词':card.category==='phrase'?'常用短语':'课本重点词')}</span><span>NO. {String(index+1).padStart(2,'0')}</span></div>
          <div className="study-illustration">{visual}</div>
          <div className="study-word-face"><h2 data-testid="text-flashcard-term">{card.term}</h2><span className="word-pos">{card.partOfSpeech}</span>
            {flipped?<div className="study-answer fade-in"><div className="word-meaning" data-testid="text-flashcard-meaning">{card.meaningZh}</div>{card.example&&<div className="word-example">{card.example}</div>}{card.exampleZh&&<div className="word-example-zh">{card.exampleZh}</div>}</div>:<p className="study-recall-hint">{tr("想一想：这个单词是什么意思？")}</p>}
          </div>
          <div className="study-card-bottom"><span>{tr("✦ 每天进步一点点")}</span><button className="study-flip-button" type="button" onClick={e=>{e.stopPropagation();flip();}} data-testid="button-flip-card">{tr(flipped?'收起释义':'点击揭晓答案')} <span>↗</span></button></div>
        </div></div>}
      {mode==='image-first'&&<section className="panel image-memory-panel"><div className="image-memory-kicker">PICTURE FIRST · 先看画面</div><div className="image-memory-art">{visual}</div><h2>这个画面让你想到哪个英文单词？</h2><p>先在脑海里说出答案，再揭晓单词和释义。</p>{revealed?<div className="image-memory-reveal">
  <div className="memory-bridge-word"><h3>{card.term}</h3><span>{card.partOfSpeech}</span></div>
  <p className="memory-bridge-meaning">{card.meaningZh}</p>
  <div className="memory-bridge-cue">
    <span className="memory-bridge-emoji" aria-hidden="true">{currentVisual.emoji}</span>
    <div><small>图片联想线索</small><strong>{currentVisual.label}</strong><p>把这个画面和“{card.meaningZh}”联系起来，再回想英文单词 <b>{card.term}</b>。</p></div>
  </div>
  {card.example&&<div className="memory-bridge-example"><small>真实语境 · 例句</small><p>{card.example}</p>{card.exampleZh&&<p className="memory-bridge-example-zh">{card.exampleZh}</p>}</div>}
  <PronunciationButton word={card.term} notify={notify}/>
</div>:<button className="button" onClick={()=>setRevealed(true)}>揭晓单词与释义</button>}<label className="memory-upload-button"><Camera size={16}/> {card.memoryImage?'更换这张记忆图片':'上传这道单词的专属图片'}<input type="file" accept="image/*" onChange={e=>saveImage(e.target.files?.[0])}/></label><small>未上传专属图片时，系统会先为当前单词寻找授权可用的真实照片；如果没有找到合适照片或网络不可用，才显示语义插画。插画不是实拍照片。</small></section>}
      {(mode==='image-choice'||mode==='word-choice')&&<section className="panel image-memory-panel"><div className="image-memory-kicker">{mode==='image-choice'?'IMAGE → WORD':'WORD → IMAGE'}</div><h2>{mode==='image-choice'?'看图，选出对应的英文单词':'看英文，选出对应的画面'}</h2>{mode==='image-choice'?<div className="image-memory-art compact-art">{visual}</div>:<div className="image-word-prompt">{card.term}<span>{card.meaningZh}</span></div>}<div className="image-choice-grid">{options.map((item,i)=>{const value=item.id;const correct=value===card.id;return <button key={item.id} disabled={choice!==null} className={`image-choice-option ${mode==='word-choice'?'visual-answer-option':''} ${choice!==null&&correct?'correct':''} ${choice===value&&!correct?'incorrect':''}`} onClick={()=>submitChoice(value)}>{mode==='image-choice'?<><span>{String.fromCharCode(65+i)}</span>{item.term}</>:<>{item.memoryImage?<img src={item.memoryImage} alt={`${item.term} 的专属图片`}/>:<MemoryVisual item={item} compact/>}<small>{item.meaningZh}</small></>}</button>;})}</div>{choice!==null&&<p className={`image-choice-feedback ${answer?'correct':'incorrect'}`}>{answer?'回答正确！已记入学习记录。':`正确答案：${mode==='image-choice'?card.term:card.meaningZh}`}</p>}</section>}
      {(mode==='spelling'||mode==='sentence')&&<section className="panel image-memory-panel spelling-review-panel"><div className="image-memory-kicker">{mode==='spelling'?'SPELLING RECALL · 拼写回忆':'SENTENCE PRACTICE · 例句填空'}</div><h2>{mode==='spelling'?'根据中文释义，拼出这个英文单词':'把正确的单词填入例句'}</h2>{mode==='spelling'?<div className="image-word-prompt">{card.meaningZh}<span>{card.partOfSpeech}</span></div>:<><p className="sentence-review-prompt">{sentencePrompt||'请根据下面的释义回忆对应单词'}</p>{card.exampleZh&&<p className="page-subtitle">{card.exampleZh}</p>}{!sentencePrompt&&<div className="image-word-prompt">{card.meaningZh}</div>}</>}<div className="field"><label htmlFor="daily-review-answer">你的答案</label><input id="daily-review-answer" autoComplete="off" value={typedAnswer} disabled={typedChecked} onChange={event=>setTypedAnswer(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!typedChecked&&typedAnswer.trim())setTypedChecked(true);}} placeholder="输入英文单词或短语" data-testid="input-daily-review-answer"/></div>{typedChecked&&<div className={`feedback ${typedCorrect?'':'incorrect'}`} role="status"><strong>{typedCorrect?'拼写正确！':'再记一下正确答案：'+card.term}</strong><p>{card.meaningZh}</p>{card.example&&<p>{card.example}</p>}{card.exampleZh&&<p>{card.exampleZh}</p>}</div>}<button className="button" disabled={!typedAnswer.trim()||typedChecked} onClick={()=>setTypedChecked(true)} data-testid="button-check-daily-review">检查答案</button></section>}
      <div className="study-navigation"><button className="study-nav-button study-nav-secondary" onClick={previous} aria-label={tr('上一个单词')}><ArrowLeft/><span>{tr("上一个")}</span></button><button className="study-nav-button study-nav-random" onClick={random}><Shuffle/><span>{tr("随机抽一个")}</span></button><button className="study-nav-button study-nav-primary" onClick={next}><span>{tr("下一个")}</span><ArrowRight/></button></div>
      <div className="study-pronounce-row"><PronunciationButton word={card.term} notify={notify}/><span>{tr("也可以点击卡片翻转查看释义")}</span></div>
    </div>
    {mode!=='image-choice'&&mode!=='word-choice'&&<aside className="study-feedback-panel"><div><div className="eyebrow">{tr("记忆自测")}</div><strong>{tr("这次记住了吗？")}</strong><p>{tr("如实选择，系统会帮你安排复习。")}</p></div><div className="study-feedback-actions"><button className="button study-known" data-testid="button-mark-remembered" disabled={(mode==='spelling'||mode==='sentence')&&!typedChecked} onClick={()=>advance(true)}><Check/> {tr("记住了")}</button><button className="button study-again" data-testid="button-mark-review" disabled={(mode==='spelling'||mode==='sentence')&&!typedChecked} onClick={()=>advance(false)}><RotateCcw/> {tr("还不熟悉")}</button></div></aside>}
  </div>;
}
export function PracticePage({section,setSection,question,answer,choose,next,index}:{section:string;setSection:(v:string)=>void;question?:Exercise;answer:string|null;choose:(v:string)=>void;next:()=>void;index:number}) {
  return <><PageHeading eyebrow="练习巩固" title="把单词放进句子里" subtitle="结合语境理解词汇，让记忆更加牢固。"/><div className="exercise-tabs" role="tablist" aria-label={tr('练习分类')}>{['Words in Use','Expressions in Use','Banked Cloze'].map((s,i)=><button role="tab" aria-selected={section===s} className={`tab-button ${section===s?'active':''}`} key={s} onClick={()=>setSection(s)} data-testid={`tab-practice-${i}`}>{tr(({'Words in Use':'单词应用','Expressions in Use':'短语应用','Banked Cloze':'选词填空'} as Record<string,string>)[s])}</button>)}</div>{question&&<div className="panel question-card"><div className="question-top"><span>{tr(({'Words in Use':'单词应用','Expressions in Use':'短语应用','Banked Cloze':'选词填空'} as Record<string,string>)[section])}</span><span>{tr('第')} {index+1} {tr('题')}</span></div><div className="question-prompt" data-testid="text-practice-question">{question.prompt.replace('___','_____').split('_____').map((part,i,arr)=><span key={i}>{part}{i<arr.length-1&&<span className="blank">_____</span>}</span>)}</div><div className="option-list">{question.options.map((option,i)=><button key={option} className={`option ${answer?option===question.answer?'correct':option===answer?'wrong':'':''}`} disabled={!!answer} onClick={()=>choose(option)} data-testid={`button-answer-${i}`}><span className="option-letter">{String.fromCharCode(65+i)}</span>{option}{answer&&option===question.answer&&<Check size={17}/>}</button>)}</div>{answer&&<div role="status" className={`feedback ${answer===question.answer?'':'incorrect'}`} data-testid="status-practice-feedback"><strong>{tr(answer===question.answer?'回答正确，做得好！':'差一点点，再记住这个知识点！')}</strong>{question.explanation}</div>}<div style={{display:'flex',justifyContent:'flex-end',marginTop:20}}>{answer?<button className="button" onClick={next} data-testid="button-next-question">{tr("下一题")} <ArrowRight/></button>:<span className="page-subtitle">{tr("选择最符合句意的单词或短语。")}</span>}</div></div>}</>;
}

export function MistakesPage({mistakes,vocabulary,onRetry}:{mistakes:MistakeRecord[];vocabulary:VocabularyItem[];onRetry:(item:VocabularyItem)=>void}) {
  const items=mistakes.map(record=>({record,item:vocabulary.find(v=>v.id===record.itemId)})).filter(x=>x.item).sort((a,b)=>b.record.priority-a.record.priority||a.record.nextReviewAt.localeCompare(b.record.nextReviewAt));
  const due=items.filter(x=>new Date(x.record.nextReviewAt).getTime()<=Date.now()).length;
  return <><PageHeading eyebrow="错题复习本" title="越是容易忘记，越值得多看一眼" subtitle="每一次重新练习，都会让单词变得更熟悉。"/><section className="grid home-metrics" style={{gridTemplateColumns:'repeat(2,1fr)'}}><Metric title="错题本词条" value={items.length} caption="需要再次巩固的单词和短语" icon={<Bookmark/>} testId="text-mistake-count"/><Metric title="今日待复习" value={due} caption="科学安排复习时间" icon={<Clock3/>} testId="text-mistakes-due"/></section><div className="panel"><div className="panel-pad" style={{paddingBottom:5}}><div className="section-head"><h2 className="section-title">{tr("待复习错题")}</h2><span className="priority">{tr("优先复习最需要巩固的词条")}</span></div></div>{items.length?items.map(({record,item})=><div className="mistake-row" key={record.itemId} data-testid={`row-mistake-${record.itemId}`}><div><div className="mistake-term">{item!.term} <span style={{font:'12px var(--app-font-sans)',color:'#839087'}}>· {item!.meaningZh}</span></div><div className="mistake-meta">{tr('答错')} {record.wrongCount} {tr('次')} · {tr('连续答对')} {record.correctStreak}/3 {tr('次')} · {new Date(record.nextReviewAt).getTime()<=Date.now()?tr('可以复习了'):`${tr('下次复习：')}${new Date(record.nextReviewAt).toLocaleDateString(locale())}`}</div></div><div style={{display:'flex',alignItems:'center',gap:10}}><span className="priority">{tr('优先级')} {record.priority}</span><button className="button secondary small" onClick={()=>item&&onRetry(item)} data-testid={`button-retry-${record.itemId}`}><RotateCcw/> {tr("再练一次")}</button></div></div>):<EmptyState icon={<Sparkles/>} title="目前还没有错题" text="暂时记不住的词条会出现在这里，方便你之后再次巩固。" href="/practice" action="开始练习"/>}</div><p className="page-subtitle" style={{marginTop:16}}>{tr("答错的词条会在几小时后、一天后和几天后再次出现。连续答对三次后，将从错题本中移除。")}</p></>;
}

export function ExamPage({active,seconds,duration,mode,paperType,questions,answers,setAnswers,start,startFull,finish,result,review}:{active:boolean;seconds:number;duration:number;mode:'course'|'cet4'|'cet6';paperType:'vocabulary'|'full';questions:Exercise[];answers:(string|null)[];setAnswers:(v:(string|null)[])=>void;start:(level?:'course'|'cet4'|'cet6')=>void;startFull:(level:'cet4'|'cet6')=>void;finish:()=>void;result:ExamResult|null;review:UserAnswer[]}) {
  const [showReview,setShowReview]=useState(false);
  const [currentIndex,setCurrentIndex]=useState(0);
  const [audioPlaying,setAudioPlaying]=useState(false);
  useEffect(()=>{if(active){setCurrentIndex(0);setShowReview(false);}},[active,mode,paperType]);
  const answered=answers.filter(value=>Boolean(value?.trim())).length;
  const timer=`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;
  const title=paperType==='full'?(mode==='cet6'?'CET-6 六级完整结构模拟卷':'CET-4 四级完整结构模拟卷'):mode==='cet4'?'CET-4 四级词汇专项练习':mode==='cet6'?'CET-6 六级词汇专项练习':'课本词汇练习';
  const current=questions[currentIndex];
  const objectiveCount=questions.filter(q=>!q.subjective).length;
  const subjectiveCount=questions.filter(q=>q.subjective).length;
  const submit=()=>{const missing=answers.filter(value=>!value?.trim()).length;if(missing>0&&!window.confirm(`还有 ${missing} 项未作答，确定现在交卷吗？`))return;finish();};
  const playListening=()=>{
    if(!current?.audioText||!('speechSynthesis' in window))return;
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(current.audioText);
    utterance.lang='en-US';utterance.rate=0.86;
    utterance.onstart=()=>setAudioPlaying(true);utterance.onend=()=>setAudioPlaying(false);utterance.onerror=()=>setAudioPlaying(false);
    setAudioPlaying(true);window.speechSynthesis.speak(utterance);
  };
  return <>
    <PageHeading eyebrow="模拟考试" title="模拟卷与专项练习" subtitle="完整结构模拟卷覆盖写作、听力、阅读和翻译；专项练习用于词汇巩固。"/>
    {active ? <div className="panel panel-pad">
      <div className="section-head"><div><div className="eyebrow">{title} · 考试进行中</div><h2 className="section-title">已完成 {answered} / {questions.length} 项</h2><p className="page-subtitle">{paperType==='full'?`客观题 ${objectiveCount} 题 · 主观题 ${subjectiveCount} 项`:`${questions.length} 道词汇选择题`}</p></div><div className="timer" role="timer" aria-live="off">{timer}</div></div>
      <div className="progress-line"><span style={{width:`${answered/Math.max(1,questions.length)*100}%`}}/></div>
      <div className="exam-workspace">
        <aside className="exam-question-nav" aria-label="试题导航"><strong>答题卡</strong><div className="exam-question-grid">{questions.map((q,i)=><button type="button" key={i} className={`exam-question-number ${answers[i]?.trim()?'answered':''} ${currentIndex===i?'current':''} ${q.subjective?'subjective-number':''}`} onClick={()=>setCurrentIndex(i)} aria-label={`第 ${i+1} 项${answers[i]?.trim()?'，已作答':'，未作答'}`} aria-current={currentIndex===i?'step':undefined}>{i+1}</button>)}</div><div className="exam-question-legend"><span><i className="answered-dot"/>已作答</span><span><i className="current-dot"/>当前题</span></div></aside>
        <section className="exam-current-question" aria-live="polite">
          {current&&<><div className="question-top"><span>{current.section||'综合练习'}{current.points?` · ${current.points}分`:''}</span><span>第 {currentIndex+1} / {questions.length} 项</span></div>
            {current.kind==='listening'&&<div className="exam-audio-panel"><div className="exam-audio-icon">♫</div><div><strong>听力材料</strong><p>点击播放英语听力材料，可重复播放。建议先听材料，再回答问题。</p></div><button className="button" type="button" onClick={playListening} disabled={audioPlaying}>{audioPlaying?'正在播放…':'播放听力材料'}</button></div>}
            {current.kind==='reading'&&current.passage&&<div className="exam-reading-passage"><strong>阅读材料</strong><p>{current.passage}</p></div>}
            <div className="question-prompt">{current.prompt}</div>
            {current.options.length>0?<div className="option-list">{current.options.map((option,i)=><button type="button" key={option} className={`option ${answers[currentIndex]===option?'correct':''}`} onClick={()=>setAnswers(answers.map((v,j)=>j===currentIndex?option:v))}><span className="option-letter">{String.fromCharCode(65+i)}</span>{option}{answers[currentIndex]===option&&<Check size={17}/>}</button>)}</div>:<div className="exam-subjective-answer"><label htmlFor={`exam-answer-${currentIndex}`}>{current.kind==='writing'?'在下方完成英语作文':'在下方输入英文译文'}</label><textarea id={`exam-answer-${currentIndex}`} rows={current.kind==='writing'?12:8} maxLength={5000} placeholder={current.kind==='writing'?'请在此输入作文…':'请在此输入英文翻译…'} value={answers[currentIndex]||''} onChange={e=>setAnswers(answers.map((v,j)=>j===currentIndex?e.target.value:v))}/><small>{(answers[currentIndex]||'').trim().split(/\s+/).filter(Boolean).length} 个英文单词 · 最多 5000 字符</small></div>}
          </>}
          <div className="exam-page-actions"><button type="button" className="button secondary" disabled={currentIndex===0} onClick={()=>setCurrentIndex(i=>Math.max(0,i-1))}><ArrowLeft/> 上一题</button><button type="button" className="button secondary" disabled={currentIndex>=questions.length-1} onClick={()=>setCurrentIndex(i=>Math.min(questions.length-1,i+1))}>下一题 <ArrowRight/></button></div>
        </section>
      </div>
      <div className="exam-submit-row"><span className="page-subtitle">可通过答题卡返回修改；主观题请尽量完成后再交卷。</span><button className="button" onClick={submit}>检查并交卷 <ArrowRight/></button></div>
    </div> : result ? <div className="panel panel-pad">
      <div className="eyebrow">{title} · {new Date(result.date).toLocaleString(locale())}</div>
      <div className="section-head"><div><h2 className="section-title" style={{fontSize:30}}>{result.score} <span style={{color:'#9ba394'}}>/ {result.total}</span></h2><p className="page-subtitle">{result.fullPaper?`客观题得分（满分 ${result.total} 分）· 主观题已完成 ${result.subjectiveSubmitted||0}/${result.subjectiveTotal||2} 项，需按评分标准自评`:`正确率 ${result.total?Math.round(result.score/result.total*100):0}%`} · 用时 {Math.floor(result.seconds/60)} 分钟</p></div><button className="button" onClick={()=>paperType==='full'?startFull(mode==='cet6'?'cet6':'cet4'):start(mode)}>再测一次</button></div>
      {result.fullPaper&&<div className="exam-self-grade-note"><strong>主观题自评说明</strong><p>写作与翻译尚不能由程序可靠判定分数。请查看你的原文和评分要点，按内容、结构、语言准确性逐项自评。客观题成绩不代表整套试卷最终总分。</p></div>}
      <button className="button secondary small" onClick={()=>setShowReview(!showReview)}>{showReview?'收起答案与解析':'查看答案与解析'} <ArrowRight/></button>
      {showReview&&<div className="exam-review">{review.map((r,i)=><div className="review-item" key={i}><strong>{i+1}. {r.prompt}</strong><p>你的作答：{r.selected}</p><p>参考答案 / 自评要点：{r.answer}</p><span>{r.explanation}</span></div>)}</div>}
    </div> : <div className="grid two-col">
      <div className="panel panel-pad"><div className="eyebrow">日常巩固 · 10 题 · 10 分钟</div><h2 className="section-title" style={{fontSize:25,marginBottom:10}}>课本词汇专项练习</h2><p className="page-subtitle">从当前课本词库中抽题，适合日常检查掌握情况。</p><button className="button" style={{marginTop:18}} onClick={()=>start('course')}><GraduationCap/> 开始练习</button></div>
      <div className="panel panel-pad"><div className="eyebrow">CET MOCK PAPERS</div><h2 className="section-title" style={{fontSize:25,marginBottom:10}}>四六级完整结构模拟卷</h2><p className="page-subtitle">包含写作、听力、阅读和翻译，按考试时长组织。听力采用浏览器英语语音朗读；主观题提供评分要点，需自行核对。</p><div className="cet-exam-choice-grid"><div className="cet-exam-choice"><span>CET-4</span><strong>大学英语四级</strong><small>约 125 分钟 · 四个部分</small><button className="button" onClick={()=>startFull('cet4')}>开始完整模拟卷</button><button className="button secondary small" onClick={()=>start('cet4')}>词汇专项 20 题</button></div><div className="cet-exam-choice"><span>CET-6</span><strong>大学英语六级</strong><small>约 130 分钟 · 四个部分</small><button className="button" onClick={()=>startFull('cet6')}>开始完整模拟卷</button><button className="button secondary small" onClick={()=>start('cet6')}>词汇专项 20 题</button></div></div></div>
      <div className="panel panel-pad cet-format-panel"><div className="eyebrow">完整试卷结构</div><h2 className="section-title">四大部分与分值参考</h2><div className="cet-format-grid"><div><strong>写作</strong><span>15%</span></div><div><strong>听力理解</strong><span>35%</span></div><div><strong>阅读理解</strong><span>35%</span></div><div><strong>翻译</strong><span>15%</span></div></div><p className="page-subtitle">本套为原创练习内容，不是官方真题。听力由浏览器语音合成播放，正式考试体验仍建议配合真实音频材料训练。</p></div>
    </div>}
  </>;
}
export function StatsPage({data}:{data:SavedData}) {
  const logs=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=localDayKey(d);return data.logs.find(l=>l.date===key)||{date:key,reviewed:0,correct:0,seconds:0};});
  const total=data.logs.reduce((s,l)=>s+l.reviewed,0),correct=data.logs.reduce((s,l)=>s+l.correct,0),accuracy=total?Math.round(correct/total*100):0,minutes=Math.round(data.logs.reduce((s,l)=>s+l.seconds,0)/60),max=Math.max(1,...logs.map(l=>l.reviewed)),history=[...data.logs].sort((a,b)=>b.date.localeCompare(a.date));
  const activeDays=new Set(data.logs.filter(l=>l.reviewed>0).map(l=>l.date));
  let streak=0;const cursor=new Date();if(!activeDays.has(localDayKey(cursor)))cursor.setDate(cursor.getDate()-1);while(activeDays.has(localDayKey(cursor))&&streak<365){streak++;cursor.setDate(cursor.getDate()-1);}
  return <><PageHeading eyebrow="学习统计" title="看看自己已经走了多远" subtitle="进步来自一次次小小的练习，这里记录着你的努力。"/><section className="grid home-metrics"><Metric title="累计学习词数" value={total} caption="所有学习记录累计" icon={<BookOpen/>} testId="text-total-reviewed"/><Metric title="答题正确率" value={accuracy} caption={total?`${correct} 道题回答正确`:'从第一次作答开始积累'} icon={<Target/>} testId="text-accuracy"/><Metric title="累计学习时长" value={minutes} caption="当前设备记录的专注分钟数" icon={<Clock3/>} testId="text-study-minutes"/><Metric title="连续学习" value={streak} caption="连续有学习记录的天数" icon={<Target/>} testId="text-study-streak"/></section><div className="grid home-lower"><section className="panel panel-pad"><div className="eyebrow">{tr("最近七天")}</div><h2 className="section-title">{tr("每日练习词数")}</h2><div className="chart" role="img" aria-label={tr('最近七天的每日练习词数统计')}>{logs.map((l,i)=><div className="chart-col" key={l.date} data-testid={`chart-day-${i}`}><span className="chart-value">{l.reviewed||''}</span><div className="chart-bar-wrap"><div className="chart-bar" style={{height:`${l.reviewed?Math.max(7,l.reviewed/max*100):2}%`}}/></div><span className="chart-label">{new Date(`${l.date}T12:00:00`).toLocaleDateString(locale(),{weekday:'short'}).slice(0,2)}</span></div>)}</div></section><section className="panel panel-pad"><div className="eyebrow">{tr("考试记录")}</div><div className="section-head"><h2 className="section-title">{tr("模拟考试历史")}</h2><Link className="button ghost small" href="/mock-exam" data-testid="link-progress-exam">{tr("开始模拟考试")} <ArrowRight/></Link></div>{data.exams.length?data.exams.slice(0,6).map((e,i)=><div className="history-row" key={`${e.date}-${i}`} data-testid={`row-exam-history-${i}`}><span>{new Date(e.date).toLocaleDateString(locale(),{month:'numeric',day:'numeric'})}</span><strong>{e.score} / {e.total}</strong><strong>{Math.floor(e.seconds/60)} {tr('分钟')}</strong></div>):<div className="empty-state" style={{padding:'20px 10px'}}><div className="empty-icon"><GraduationCap/></div><strong>{tr("你的第一次模拟考试还在等你")}</strong><p>{tr("准备好后，可以先做一组练习。")}</p></div>}</section></div><section className="panel panel-pad" style={{marginTop:18}}><div className="section-head"><div><div className="eyebrow">{tr("每日学习记录")}</div><h2 className="section-title">{tr("每一次学习都值得记录")}</h2></div><span className="page-subtitle">{data.logs.length} {tr('个学习日')}</span></div>{history.length?history.slice(0,14).map(l=><div className="history-row" key={l.date} data-testid={`row-daily-log-${l.date}`}><span>{new Date(`${l.date}T12:00:00`).toLocaleDateString(locale(),{weekday:'short',month:'short',day:'numeric'})}</span><strong>{l.reviewed} {tr('个词条')}</strong><strong>{l.reviewed?`${Math.round(l.correct/l.reviewed*100)}% ${tr('正确')}`:'—'}</strong></div>):<div className="empty-state"><strong>{tr("从今天开始，写下你的第一条学习记录")}</strong><p>{tr("学习几个单词后，这里就会显示你的每日学习记录。")}</p></div>}</section></>;
}

export function VocabularyPage({items,search,setSearch,filter,setFilter,add,edit,remove,notify,onPhotoImport}:{items:VocabularyItem[];search:string;setSearch:(v:string)=>void;filter:string;setFilter:(v:string)=>void;add:()=>void;edit:(v:VocabularyItem)=>void;remove:(v:VocabularyItem)=>void;notify:(v:string)=>void;onPhotoImport:(items:PhotoVocabularyDraft[])=>void}) {
  const [photoImportOpen, setPhotoImportOpen] = useState(false);
  const savePhotoItems = (drafts:PhotoVocabularyDraft[]) => {
    onPhotoImport(drafts);
    setPhotoImportOpen(false);
  };
  return <><PageHeading eyebrow="课本词库" title="把所有单词都收进一个词库" subtitle="从课本重点词汇开始，也可以随时添加对你重要的新词。" action={<div className="vocabulary-heading-actions"><button className="button secondary" onClick={()=>setPhotoImportOpen(true)} data-testid="button-photo-import"><Camera/> {tr("拍照导入")}</button><button className="button" onClick={add} data-testid="button-add-vocabulary"><Plus/> {tr("添加词条")}</button></div>}/><div className="toolbar"><div className="search-wrap"><Search/><input className="search-input" aria-label={tr('搜索我的词库')} placeholder={tr('搜索英文或中文')} value={search} onChange={e=>setSearch(e.target.value)} data-testid="input-search-vocabulary"/></div><select className="select-control" aria-label={tr('筛选词库')} value={filter} onChange={e=>setFilter(e.target.value)} data-testid="select-vocabulary-filter"><option value="all">{tr('全部词条')}</option><option value="word">{tr('单词')}</option><option value="phrase">{tr('常用短语')}</option><option value="custom">{tr('我添加的')}</option></select></div><div className="page-subtitle" style={{marginBottom:13}} data-testid="text-vocabulary-results">{tr('共 ')}{items.length}{tr('个词条')} {search?`（${tr('匹配')}“${search}”）`:''}</div><div className="vocab-list">{items.map(item=><article className="vocab-row" key={item.id} data-testid={`row-vocabulary-${item.id}`}><div><div className="vocab-term">{item.term}</div><div className="vocab-pos">{tr(item.isCustom?'我的词条':item.partOfSpeech)}</div></div><div className="vocab-meaning">{item.meaningZh}<div style={{fontSize:11,color:'#9aa096',marginTop:5}}>{item.example}</div></div><PronunciationButton word={item.term} notify={notify} compact testId={`button-pronounce-${item.id}`}/><div className="row-actions">{item.isCustom?<><button className="icon-button" aria-label={`${tr('编辑')} ${item.term}`} onClick={()=>edit(item)} data-testid={`button-edit-${item.id}`}><Pencil/></button><button className="icon-button" aria-label={`${tr('删除')} ${item.term}`} onClick={()=>remove(item)} data-testid={`button-delete-${item.id}`}><Trash2/></button></>:<span className="icon-button" aria-label="课本词条"><BookOpen size={17}/></span>}</div></article>)}{!items.length&&<div className="panel"><EmptyState icon={<Search/>} title={search?'暂时没有找到匹配词条':'这里还没有词条'} text={search?'试试缩短关键词，或切换筛选条件查看完整词库。':'可以手动添加单词，或导入课本照片来建立词库。'} action={search?undefined:'添加词条'} onAction={search?undefined:add}/></div>}</div>{photoImportOpen&&<PhotoVocabularyImport onSave={savePhotoItems} onClose={()=>setPhotoImportOpen(false)}/>}</>;
}
function PronunciationButton({word,notify=()=>{},compact=false,testId}:{word:string;notify?:(value:string)=>void;compact?:boolean;testId?:string}) {
  const [playing,setPlaying]=useState(false);
  const play=()=>{
    if(!('speechSynthesis' in window)){notify(uiLanguage()==='zh-CN'?'当前浏览器不支持语音朗读。':uiLanguage()==='ja'?'このブラウザーでは音声読み上げを利用できません。':'Pronunciation is not available in this browser.');return;}
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(word);utterance.lang='en-US';utterance.rate=0.92;
    utterance.onstart=()=>setPlaying(true);utterance.onend=()=>setPlaying(false);
    utterance.onerror=()=>{setPlaying(false);notify(uiLanguage()==='zh-CN'?'发音播放失败，请重试。':uiLanguage()==='ja'?'発音を再生できませんでした。もう一度お試しください。':'Could not play pronunciation. Please try again.');};
    setPlaying(true);window.speechSynthesis.speak(utterance);
  };
  return <button type="button" className={`pronunciation-button ${compact?'compact':''} ${playing?'is-playing':''}`} onClick={play} aria-label={`${playing?'正在播放':'播放'} ${word} 发音`} aria-pressed={playing} data-testid={testId}><Volume2 size={compact?16:18}/>{!compact&&<span>{playing?'播放中':'听发音'}</span>}<i/></button>;
}


type CETWord = {term:string;meaning:string;phonetic:string;six:boolean;frequency:number;cefr:string;category:string;spelling:string};
export function CETVocabularyPage({words,onAdd,onImportLevel,existingTerms,onStartExam}:{words:CETWord[];onAdd:(word:CETWord)=>void;onImportLevel:(level:'cet4'|'cet6')=>void;existingTerms:string[];onStartExam:(level:'cet4'|'cet6')=>void}) {
  const [level,setLevel]=useState<'cet4'|'cet6'>('cet4');
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(0);
  const list=words.filter(word=>(level==='cet6'?word.six:!word.six)&&(!query||`${word.term} ${word.meaning} ${word.phonetic}`.toLowerCase().includes(query.toLowerCase())));
  const pageSize=30;
  const visible=list.slice(page*pageSize,(page+1)*pageSize);
  const cet4Count=words.filter(word=>!word.six).length;
  const cet6Count=words.filter(word=>word.six).length;
  const currentWords=level==='cet6'?words.filter(word=>word.six):words.filter(word=>!word.six);
  const alreadyImported=currentWords.filter(word=>existingTerms.includes(word.term.toLowerCase())).length;
  const remaining=currentWords.length-alreadyImported;
  return <>
    <PageHeading eyebrow="CET VOCABULARY" title="四六级核心词汇" subtitle="按考试级别整理词汇，查词、加入个人词库，也可以直接开始专项模拟卷。"/>
    <div className="cet-hero"><div><span className="cet-hero-kicker">YOUR EXAM TOOLKIT</span><h2>把词汇积累，变成看得见的进步。</h2><p>按级别筛选词汇，搭配专项练习和复习计划。</p></div><button className="button" onClick={()=>onStartExam(level)}>开始{level==='cet4'?'四级':'六级'}模拟卷 <ArrowRight size={16}/></button></div>
    <div className="cet-level-tabs">
      <button className={level==='cet4'?'active':''} onClick={()=>{setLevel('cet4');setPage(0)}}><span>CET-4</span><strong>大学英语四级</strong><small>{cet4Count.toLocaleString()} 个词条</small></button>
      <button className={level==='cet6'?'active':''} onClick={()=>{setLevel('cet6');setPage(0)}}><span>CET-6</span><strong>大学英语六级</strong><small>{cet6Count.toLocaleString()} 个词条</small></button>
    </div>
    <div className="cet-import-panel">
      <div className="cet-import-copy"><strong>{level==='cet4'?'四级':'六级'}词库一键导入</strong><span>将本级全部词条加入「我的词库」，自动跳过已存在的单词。</span><small>已在我的词库：{alreadyImported.toLocaleString()} / {currentWords.length.toLocaleString()} · 待导入：{remaining.toLocaleString()}</small></div>
      <button className="button cet-import-button" onClick={()=>onImportLevel(level)} disabled={remaining===0}>{remaining===0?'已全部导入':`一键导入剩余 ${remaining.toLocaleString()} 个词汇`}</button>
    </div>
    <div className="cet-toolbar"><div className="search-wrap"><Search/><input className="search-input" placeholder="搜索英文、中文释义或音标" value={query} onChange={event=>{setQuery(event.target.value);setPage(0)}}/></div><span className="page-subtitle">找到 {list.length.toLocaleString()} 个词条</span></div>
    <div className="cet-word-list">{visible.map(word=><article className="cet-word-row" key={word.term}><div className="cet-word-main"><strong>{word.term}</strong>{word.phonetic&&<span>{word.phonetic}</span>}</div><p>{word.meaning}</p><div className="cet-word-actions"><PronunciationButton word={word.term} compact/><button className="button secondary small" onClick={()=>onAdd(word)}>加入我的词库</button></div></article>)}</div>
    <div className="cet-pagination"><button className="button secondary small" disabled={page===0} onClick={()=>setPage(value=>Math.max(0,value-1))}>上一页</button><span>第 {page+1} / {Math.max(1,Math.ceil(list.length/pageSize))} 页</span><button className="button secondary small" disabled={(page+1)*pageSize>=list.length} onClick={()=>setPage(value=>value+1)}>下一页</button></div>
    <div className="cet-source-note">词汇来源：CETVocabulary 开放词汇项目（CC BY-NC-SA 4.0）。词汇释义用于学习参考；专项模拟题由系统随机生成，并非官方真题。</div>
  </>;
}

export function VocabularyModal({editItem,form,setForm,close,save}:{editItem:VocabularyItem|null;form:{term:string;meaningZh:string;partOfSpeech:string;example:string;exampleZh:string;category:'word'|'phrase'};setForm:(v:{term:string;meaningZh:string;partOfSpeech:string;example:string;exampleZh:string;category:'word'|'phrase'})=>void;close:()=>void;save:(e:FormEvent<HTMLFormElement>)=>void}) {
  const change=(key:keyof typeof form,value:string)=>setForm({...form,[key]:value});
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close();}}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="vocab-modal-title"><div className="modal-head"><h2 id="vocab-modal-title">{tr(editItem?'编辑词条':'添加到我的词库')}</h2><button className="icon-button" aria-label={tr('关闭表单')} onClick={close} data-testid="button-close-vocabulary-modal"><X/></button></div><form onSubmit={save}><div className="field"><label htmlFor="term">{tr('英文单词或短语 *')}</label><input id="term" value={form.term} onChange={e=>change('term',e.target.value)} required autoFocus data-testid="input-vocabulary-term"/></div><div className="field"><label htmlFor="meaning">{tr('中文释义 *')}</label><input id="meaning" value={form.meaningZh} onChange={e=>change('meaningZh',e.target.value)} required placeholder={tr('例如：坚持；持续做某事')} data-testid="input-vocabulary-meaning"/></div><div className="grid" style={{gridTemplateColumns:'1fr 1fr',gap:12}}><div className="field"><label htmlFor="category">{tr('词条类型')}</label><select id="category" value={form.category} onChange={e=>change('category',e.target.value)} data-testid="select-vocabulary-category"><option value="word">{tr('单词')}</option><option value="phrase">{tr('短语')}</option></select></div><div className="field"><label htmlFor="pos">{tr('词性')}</label><input id="pos" value={form.partOfSpeech} onChange={e=>change('partOfSpeech',e.target.value)} placeholder="noun, verb, phrase" data-testid="input-vocabulary-pos"/></div></div><div className="field"><label htmlFor="example">{tr('英文例句')}</label><textarea id="example" rows={2} value={form.example} onChange={e=>change('example',e.target.value)} data-testid="input-vocabulary-example"/></div><div className="field"><label htmlFor="example-zh">{tr('例句翻译')}</label><textarea id="example-zh" rows={2} value={form.exampleZh} onChange={e=>change('exampleZh',e.target.value)} data-testid="input-vocabulary-example-zh"/></div><div className="modal-actions"><button type="button" className="button ghost" onClick={close} data-testid="button-cancel-vocabulary">{tr('取消')}</button><button className="button" type="submit" data-testid="button-save-vocabulary"><Check/> {tr(editItem?'保存修改':'添加词条')}</button></div></form></section></div>;
}
