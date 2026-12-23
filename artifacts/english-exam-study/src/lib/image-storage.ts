const DB_NAME = 'english-study-media';
const STORE_NAME = 'memory-images';
type StoredImage = { id: string; blob: Blob };

const openImageDb = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  if (!('indexedDB' in window)) {
    reject(new Error('当前浏览器不支持本地图片存储'));
    return;
  }
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
  };
  let settled = false;
  request.onsuccess = () => {
    const db = request.result;
    db.onversionchange = () => db.close();
    if (settled) { db.close(); return; }
    settled = true;
    resolve(db);
  };
  request.onerror = () => {
    if (settled) return;
    settled = true;
    reject(request.error ?? new Error('无法打开图片存储'));
  };
  request.onblocked = () => {
    if (settled) return;
    settled = true;
    reject(new Error('图片存储正在升级，请关闭其他打开的学习页面后重试'));
  };
});

export const putMemoryImage = async (id: string, blob: Blob): Promise<void> => {
  const db = await openImageDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id, blob } satisfies StoredImage);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('图片保存失败'));
      tx.onabort = () => reject(tx.error ?? new Error('图片保存已取消'));
    });
  } finally {
    db.close();
  }
};

export const getMemoryImage = async (id: string): Promise<Blob | null> => {
  const db = await openImageDb();
  try {
    const result = await new Promise<StoredImage | undefined>((resolve, reject) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result as StoredImage | undefined);
      request.onerror = () => reject(request.error ?? new Error('读取图片失败'));
    });
    return result?.blob ?? null;
  } finally {
    db.close();
  }
};

export const removeMemoryImage = async (id: string): Promise<void> => {
  const db = await openImageDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('删除图片失败'));
      tx.onabort = () => reject(tx.error ?? new Error('删除图片已取消'));
    });
  } finally {
    db.close();
  }
};

export const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => {
  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error('无法读取图片数据');
  return response.blob();
};

export const blobToDataUrl = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('无法生成图片备份'));
  reader.onerror = () => reject(reader.error ?? new Error('无法生成图片备份'));
  reader.readAsDataURL(blob);
});
