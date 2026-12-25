// Uploads grow by a third in transit and a request may be 6 MB at most.
export const CHUNK = 2 * 1024 * 1024;

export async function getManifest() {
  const res = await fetch('/api/media', { cache: 'no-store' });
  if (!res.ok) throw new Error('manifest ' + res.status);
  return res.json();
}

export async function retry(task, times = 4) {
  for (let i = 1; ; i++) {
    try {
      return await task();
    } catch (err) {
      if (i >= times || err.fatal) throw err;
      await new Promise((r) => setTimeout(r, 700 * i));
    }
  }
}

// Runs task(0..count-1), three at a time.
export async function pool(count, task) {
  let next = 0;
  const worker = async () => {
    while (next < count) await task(next++);
  };
  await Promise.all([worker(), worker(), worker()]);
}

// Downloads every piece and returns a local URL the player can seek in freely.
export async function download(kind, meta, onProgress = () => {}) {
  const parts = new Array(meta.chunks);
  let done = 0;
  await pool(meta.chunks, async (n) => {
    parts[n] = await retry(async () => {
      const res = await fetch(`/api/media/${kind}/${meta.id}/${n}`);
      if (!res.ok) throw new Error('part ' + res.status);
      return res.arrayBuffer();
    });
    onProgress(++done / meta.chunks);
  });
  // Chrome refuses some .mov files by label even when it can decode them.
  const type = meta.type === 'video/quicktime' || !meta.type ? (kind === 'video' ? 'video/mp4' : 'audio/mpeg') : meta.type;
  return URL.createObjectURL(new Blob(parts, { type }));
}
