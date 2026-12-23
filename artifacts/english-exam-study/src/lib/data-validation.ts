export type SavedDataShape = {
  vocabulary: Array<{
    id: string; term: string; meaningZh: string; partOfSpeech: string;
    example: string; exampleZh: string; isCustom: boolean;
    category: 'word' | 'phrase'; memoryImage?: string; imageCategory?: string;
  }>;
  mistakes: Array<{ itemId: string; wrongCount: number; correctStreak: number; priority: number; nextReviewAt: string; lastWrongAt: string }>;
  logs: Array<{ date: string; reviewed: number; correct: number; seconds: number }>;
  exams: Array<{ date: string; score: number; total: number; seconds: number; fullPaper?: boolean; subjectiveSubmitted?: number; subjectiveTotal?: number }>;
  deletedSeedIds?: string[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const isVocabularyRecord = (item: unknown): item is SavedDataShape['vocabulary'][number] =>
  isRecord(item)
  && typeof item.id === 'string' && item.id.length > 0
  && typeof item.term === 'string' && typeof item.meaningZh === 'string'
  && typeof item.partOfSpeech === 'string' && typeof item.example === 'string'
  && typeof item.exampleZh === 'string' && typeof item.isCustom === 'boolean'
  && (item.category === 'word' || item.category === 'phrase')
  && (item.memoryImage === undefined || typeof item.memoryImage === 'string')
  && (item.imageCategory === undefined || typeof item.imageCategory === 'string');

const isMistakeRecord = (item: unknown): item is SavedDataShape['mistakes'][number] =>
  isRecord(item)
  && typeof item.itemId === 'string' && Number.isFinite(item.wrongCount)
  && Number.isFinite(item.correctStreak) && Number.isFinite(item.priority)
  && typeof item.nextReviewAt === 'string' && typeof item.lastWrongAt === 'string';

const isStudyLog = (item: unknown): item is SavedDataShape['logs'][number] =>
  isRecord(item)
  && typeof item.date === 'string' && Number.isFinite(item.reviewed)
  && Number.isFinite(item.correct) && Number.isFinite(item.seconds);

const isExamResult = (item: unknown): item is SavedDataShape['exams'][number] =>
  isRecord(item)
  && typeof item.date === 'string' && Number.isFinite(item.score)
  && Number.isFinite(item.total) && Number.isFinite(item.seconds);

export const isSavedDataShape = (value: unknown): value is SavedDataShape =>
  isRecord(value)
  && Array.isArray(value.vocabulary) && value.vocabulary.every(isVocabularyRecord)
  && Array.isArray(value.mistakes) && value.mistakes.every(isMistakeRecord)
  && Array.isArray(value.logs) && value.logs.every(isStudyLog)
  && Array.isArray(value.exams) && value.exams.every(isExamResult)
  && (value.deletedSeedIds === undefined || (Array.isArray(value.deletedSeedIds) && value.deletedSeedIds.every(id => typeof id === 'string')));

export const parseBackupPayload = (input: unknown): SavedDataShape => {
  if (!isRecord(input)) throw new Error('备份文件格式不正确');
  if (input.app !== 'english-study-site' || input.version !== 1 || !isSavedDataShape(input.data)) {
    throw new Error('备份文件版本不受支持，或数据结构不完整');
  }
  const data = input.data;
  const ids = data.vocabulary.map(item => item.id);
  if (new Set(ids).size !== ids.length) throw new Error('备份中存在重复词条编号，已取消导入');
  for (const item of data.vocabulary) {
    if (!item.memoryImage?.startsWith('data:')) continue;
    if (!/^data:image\/(png|jpeg|webp|gif|avif);base64,/i.test(item.memoryImage)) {
      throw new Error('备份中包含不支持的图片格式，已取消导入');
    }
    if (item.memoryImage.length > 18_000_000) throw new Error('备份图片过大，请先缩小图片后重新备份');
  }
  return data;
};
