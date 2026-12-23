/**
 * Mengambil 1 frame thumbnail kecil (JPEG ~8-18 KB) dari file video di browser.
 * Mengembalikan data URL (base64) atau null jika gagal.
 */
export function generateVideoThumbnail(file, maxDimension = 280, quality = 0.68) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;

    const cleanup = (result) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
      resolve(result);
    };

    const timer = setTimeout(() => cleanup(null), 6000);

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;

    video.onloadedmetadata = () => {
      const targetTime =
        video.duration && Number.isFinite(video.duration)
          ? Math.min(0.8, Math.max(0.1, video.duration * 0.15))
          : 0;
      try {
        video.currentTime = targetTime;
      } catch {
        video.currentTime = 0;
      }
    };

    video.onseeked = () => {
      clearTimeout(timer);
      try {
        const vw = video.videoWidth || 240;
        const vh = video.videoHeight || 426;
        const scale = Math.min(1, maxDimension / Math.max(vw, vh));
        const width = Math.max(1, Math.round(vw * scale));
        const height = Math.max(1, Math.round(vh * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        cleanup(dataUrl);
      } catch {
        cleanup(null);
      }
    };

    video.onerror = () => {
      clearTimeout(timer);
      cleanup(null);
    };
  });
}
