import { useEffect, useRef, useState } from 'react';
import { createWorker, type Worker } from 'tesseract.js';
import { AlertCircle, Camera, Check, FileImage, LoaderCircle, Plus, RotateCcw, Trash2, X } from 'lucide-react';

export type PhotoVocabularyDraft = {
  term: string;
  meaningZh: string;
  partOfSpeech: string;
  example: string;
  exampleZh: string;
  category: 'word' | 'phrase';
};

type DraftRow = PhotoVocabularyDraft & { id: number; checked: boolean };
type OcrStatus = 'idle' | 'processing' | 'done' | 'error';

function extractEntries(text: string): PhotoVocabularyDraft[] {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const entries: PhotoVocabularyDraft[] = [];
  const usedLines = new Set<number>();
  const englishPattern = /[A-Za-z][A-Za-z'’-]*(?:\s+[A-Za-z][A-Za-z'’-]*){0,5}/g;
  const chinesePattern = /[\u3400-\u9fff][\u3400-\u9fff，。；、：！？（）“”‘’]*[^\sA-Za-z]*/g;

  const cleanTerm = (value: string) => value
    .replace(/^\s*(?:\d+[.)、．]?\s*|[•·-]\s*)/, '')
    .replace(/[,:;.!?]+$/, '')
    .trim();

  for (let index = 0; index < lines.length; index += 1) {
    if (usedLines.has(index)) continue;
    const line = lines[index].replace(/^\s*(?:\d+[.)、．]?\s*|[•·-]\s*)/, '');
    const partOfSpeech = line.match(/\b(n|v|adj|adv|prep|conj|pron|phr)\./i)?.[1] ?? '';
    const textForTerm = line
      .replace(/\([^)]*(?:n|v|adj|adv|prep|conj|pron|phr)[^)]*\)/gi, ' ')
      .replace(/\b(?:n|v|adj|adv|prep|conj|pron|phr)\./gi, ' ');
    const matches = [...textForTerm.matchAll(englishPattern)];
    if (!matches.length) continue;
    const chinese = [...line.matchAll(chinesePattern)].map(match => match[0]).join(' ').trim();
    const term = cleanTerm(matches[0][0]);
    if (!term || term.length < 2 || !/[A-Za-z]/.test(term)) continue;

    let meaningZh = chinese;
    if (!meaningZh && index + 1 < lines.length && /[\u3400-\u9fff]/.test(lines[index + 1]) && !/[A-Za-z]{2,}/.test(lines[index + 1])) {
      meaningZh = lines[index + 1].trim();
      usedLines.add(index + 1);
    }

    const normalized = term.toLowerCase();
    if (entries.some(entry => entry.term.toLowerCase() === normalized)) continue;
    entries.push({
      term,
      meaningZh,
      partOfSpeech,
      example: '',
      exampleZh: '',
      category: /\s/.test(term) ? 'phrase' : 'word',
    });
    usedLines.add(index);
  }
  return entries;
}

export function PhotoVocabularyImport({ onSave, onClose }: {
  onSave(items: PhotoVocabularyDraft[]): void;
  onClose(): void;
}) {
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState<OcrStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [validationMessage, setValidationMessage] = useState('');
  const cameraInput = useRef<HTMLInputElement>(null);
  const albumInput = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const runRef = useRef(0);
  const nextId = useRef(0);

  useEffect(() => () => {
    runRef.current += 1;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    void workerRef.current?.terminate();
  }, [imageUrl]);

  const chooseImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('请选择图片文件。');
      setStatus('error');
      return;
    }
    setImageUrl(current => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setRows([]);
    setStatus('idle');
    setProgress(0);
    setProgressLabel('');
    setErrorMessage('');
    setValidationMessage('');
    if (cameraInput.current) cameraInput.current.value = '';
    if (albumInput.current) albumInput.current.value = '';
  };

  const runOcr = async () => {
    if (!imageUrl) return;
    const runId = ++runRef.current;
    setStatus('processing');
    setRows([]);
    setErrorMessage('');
    setProgress(0);
    setProgressLabel('正在准备中英文识别…');
    try {
      const worker = await createWorker('eng+chi_sim', 1, {
        logger: message => {
          if (runRef.current !== runId) return;
          if (typeof message.progress === 'number') setProgress(message.progress);
          setProgressLabel(message.status === 'recognizing text'
            ? '正在识别照片文字…'
            : message.status === 'loading language traineddata'
              ? '正在加载语言支持…'
              : message.status === 'loading tesseract core'
                ? '正在启动本地文字识别…'
                : message.status === 'initializing api'
                  ? '正在准备识别工具…'
                  : '正在处理照片…');
        },
      });
      if (runRef.current !== runId) {
        await worker.terminate();
        return;
      }
      workerRef.current = worker;
      const result = await worker.recognize(imageUrl);
      if (runRef.current !== runId) return;
      const found = extractEntries(result.data.text);
      setRows(found.map(item => ({ ...item, id: nextId.current++, checked: true })));
      setStatus('done');
      setProgress(1);
      setProgressLabel(found.length ? '识别完成，请检查并修改结果。' : '识别完成。');
      if (!found.length) setErrorMessage('没有找到可能的英文单词或短语。可以拍得更清晰、靠近一些，或手动添加词条。');
      await worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    } catch {
      if (runRef.current !== runId) return;
      setStatus('error');
      setErrorMessage('暂时无法识别这张照片。请检查网络连接，并确认照片光线充足、文字清晰，然后重新识别或换一张图片。');
      setProgressLabel('');
      await workerRef.current?.terminate();
      workerRef.current = null;
    }
  };

  const updateRow = (id: number, field: keyof PhotoVocabularyDraft, value: string) => {
    setRows(current => current.map(row => row.id === id ? { ...row, [field]: value } : row));
    setValidationMessage('');
  };
  const addManualRow = () => {
    setRows(current => [...current, {
      id: nextId.current++, checked: true, term: '', meaningZh: '', partOfSpeech: '',
      example: '', exampleZh: '', category: 'word',
    }]);
    setStatus('done');
  };
  const checkedRows = rows.filter(row => row.checked);
  const validRows = checkedRows.filter(row => row.term.trim() && row.meaningZh.trim());
  const missingMeanings = checkedRows.filter(row => !row.meaningZh.trim()).length;
  const save = () => {
    if (missingMeanings) {
      setValidationMessage(`${missingMeanings} 个已勾选词条还没有中文释义。请补充释义，或取消勾选后再保存。`);
      return;
    }
    if (!validRows.length) {
      setValidationMessage('请至少为一个已勾选词条填写英文单词或短语及中文释义。');
      return;
    }
    onSave(validRows.map(({ id: _id, checked: _checked, ...item }) => ({
      ...item, term: item.term.trim(), meaningZh: item.meaningZh.trim(),
    })));
  };
  const hasSelectedImage = Boolean(imageUrl);

  return <div className="modal-backdrop photo-import-backdrop" onMouseDown={event => {
    if (event.target === event.currentTarget && status !== 'processing') onClose();
  }}>
    <section className="modal photo-import-modal" role="dialog" aria-modal="true" aria-labelledby="photo-import-title" data-testid="dialog-photo-vocabulary">
      <div className="modal-head">
        <div><div className="eyebrow">从课本照片开始</div><h2 id="photo-import-title">拍照添加单词</h2></div>
        <button className="icon-button" type="button" aria-label="关闭照片导入" onClick={onClose} data-testid="button-close-photo-import"><X/></button>
      </div>
      <p className="photo-intro">识别过程只在当前设备上进行，照片不会上传或保存。</p>

      <div className="photo-source-actions">
        <button type="button" className="button" onClick={() => cameraInput.current?.click()} data-testid="button-open-camera"><Camera/> 拍一张照片</button>
        <button type="button" className="button secondary" onClick={() => albumInput.current?.click()} data-testid="button-open-album"><FileImage/> 从相册选择</button>
        <input ref={cameraInput} className="photo-hidden-input" type="file" accept="image/*" capture="environment" aria-label="拍摄课本照片" onChange={event => chooseImage(event.target.files?.[0])} data-testid="input-photo-camera"/>
        <input ref={albumInput} className="photo-hidden-input" type="file" accept="image/*" aria-label="从相册或文件中选择图片" onChange={event => chooseImage(event.target.files?.[0])} data-testid="input-photo-album"/>
      </div>

      {hasSelectedImage && <div className="photo-preview-wrap">
        <img className="photo-preview" src={imageUrl} alt="已选择的课本照片预览" data-testid="img-photo-preview"/>
        <div className="photo-preview-note">已选照片 · 关闭此页面后即会清除</div>
        <div className="photo-preview-controls">
          <button type="button" className="button secondary small" onClick={() => cameraInput.current?.click()} data-testid="button-retake-photo"><Camera/> 重新拍照</button>
          <button type="button" className="button ghost small" onClick={() => albumInput.current?.click()} data-testid="button-change-photo"><RotateCcw/> 换一张图片</button>
        </div>
      </div>}

      {hasSelectedImage && <div className="photo-ocr-controls">
        <button type="button" className="button" disabled={status === 'processing'} onClick={runOcr} data-testid="button-run-ocr">
          {status === 'processing' ? <LoaderCircle className="photo-spinner"/> : status === 'done' ? <RotateCcw/> : <FileImage/>}
          {status === 'processing' ? '正在识别照片…' : status === 'done' ? '重新识别' : '开始识别中英文'}
        </button>
        {status === 'processing' && <div className="photo-progress" role="status" aria-live="polite" data-testid="status-ocr-progress">
          <div className="photo-progress-meta"><span>{progressLabel}</span><span>{Math.round(progress * 100)}%</span></div>
          <div className="progress-line"><span style={{ width: `${Math.max(4, progress * 100)}%` }}/></div>
        </div>}
      </div>}

      {errorMessage && <div className={`photo-message ${status === 'error' ? 'is-error' : ''}`} role="status" data-testid="status-photo-message">
        {status === 'error' || (status === 'done' && !rows.length) ? <AlertCircle size={18}/> : null}{errorMessage}
      </div>}

      {(rows.length > 0 || status === 'done' || status === 'error') && <div className="photo-results">
        <div className="photo-results-head">
          <div><div className="eyebrow">核对识别结果</div><h3>{rows.length ? `识别到 ${rows.length} 个词条` : '还没有词条'}</h3></div>
          <button type="button" className="button ghost small" onClick={addManualRow} data-testid="button-add-photo-row"><Plus/> 手动添加词条</button>
        </div>
        {rows.length > 0 && <p className="photo-hint">请检查英文单词或短语，补充空白的中文释义；勾选需要保存的词条即可。</p>}
        <div className="photo-row-list">
          {rows.map((row, index) => <article className={`photo-edit-row ${row.checked ? '' : 'is-unchecked'}`} key={row.id} data-testid={`row-photo-vocabulary-${index}`}>
            <label className="photo-check-label">
              <input type="checkbox" checked={row.checked} onChange={event => setRows(current => current.map(item => item.id === row.id ? { ...item, checked: event.target.checked } : item))} aria-label={`将${row.term || `第 ${index + 1} 个词条`}加入词库`} data-testid={`checkbox-photo-item-${index}`}/>
              <span className="photo-check-mark"><Check size={14}/></span>
            </label>
            <div className="photo-row-fields">
              <div className="photo-field-grid">
                <div className="field"><label htmlFor={`photo-term-${row.id}`}>英文单词或短语</label><input id={`photo-term-${row.id}`} value={row.term} onChange={event => updateRow(row.id, 'term', event.target.value)} placeholder="例如：take part in" data-testid={`input-photo-term-${index}`}/></div>
                <div className={`field ${row.checked && row.term.trim() && !row.meaningZh.trim() ? 'field-missing' : ''}`}><label htmlFor={`photo-meaning-${row.id}`}>中文释义</label><input id={`photo-meaning-${row.id}`} value={row.meaningZh} onChange={event => updateRow(row.id, 'meaningZh', event.target.value)} placeholder="请填写中文释义" data-testid={`input-photo-meaning-${index}`}/>{row.checked && row.term.trim() && !row.meaningZh.trim() && <span className="photo-field-help">勾选保存前，请填写中文释义</span>}</div>
              </div>
              <div className="photo-row-meta">
                <label htmlFor={`photo-category-${row.id}`}>词条类型</label>
                <select id={`photo-category-${row.id}`} value={row.category} onChange={event => updateRow(row.id, 'category', event.target.value)} data-testid={`select-photo-category-${index}`}><option value="word">单词</option><option value="phrase">短语</option></select>
                <label className="photo-pos-label" htmlFor={`photo-pos-${row.id}`}>词性</label>
                <input id={`photo-pos-${row.id}`} value={row.partOfSpeech} onChange={event => updateRow(row.id, 'partOfSpeech', event.target.value)} placeholder="选填，如：名词、动词" data-testid={`input-photo-pos-${index}`}/>
                <button type="button" className="icon-button photo-delete" aria-label={`移除${row.term || `第 ${index + 1} 个词条`}`} onClick={() => setRows(current => current.filter(item => item.id !== row.id))} data-testid={`button-remove-photo-row-${index}`}><Trash2/></button>
              </div>
            </div>
          </article>)}
        </div>
      </div>}

      {validationMessage && <div className="photo-validation" role="alert" data-testid="status-photo-validation">{validationMessage}</div>}
      <div className="modal-actions photo-modal-actions">
        <button type="button" className="button ghost" onClick={onClose} data-testid="button-cancel-photo-import">取消</button>
        <button type="button" className="button" disabled={!checkedRows.length} onClick={save} data-testid="button-save-photo-vocabulary"><Check/> 保存{checkedRows.length ? ` ${checkedRows.length} 个已选词条` : '已选词条'}</button>
      </div>
    </section>
  </div>;
}
