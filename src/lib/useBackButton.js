import { useEffect, useRef } from 'react';

// LIFO stack agar tombol Back HP hanya menutup overlay/halaman paling atas
const backStack = [];
let ignoreNextPopCount = 0;
let listenerAttached = false;

function handleGlobalPopState() {
  if (ignoreNextPopCount > 0) {
    ignoreNextPopCount -= 1;
    return;
  }
  const top = backStack.pop();
  if (top) {
    top.poppedByBrowser = true;
    top.onClose?.();
  }
}

function ensureGlobalListener() {
  if (listenerAttached || typeof window === 'undefined') return;
  window.addEventListener('popstate', handleGlobalPopState);
  listenerAttached = true;
}

/**
 * Menangkap tombol Back bawaan HP (Android/gesture back) agar kembali ke
 * halaman sebelumnya / menutup detail video, bukan keluar dari aplikasi.
 */
export function useBackButton(isOpen, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    ensureGlobalListener();

    const entry = {
      poppedByBrowser: false,
      onClose: () => onCloseRef.current?.(),
    };

    backStack.push(entry);
    window.history.pushState({ svvOverlay: true, ts: Date.now() }, '');

    return () => {
      if (entry.poppedByBrowser) return;

      const idx = backStack.indexOf(entry);
      if (idx !== -1) {
        backStack.splice(idx, 1);
        ignoreNextPopCount += 1;
        window.history.back();
      }
    };
  }, [isOpen]);
}
