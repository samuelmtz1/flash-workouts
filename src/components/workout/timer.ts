import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

// Cuenta regresiva hasta una hora de fin. Se guarda la hora, no los
// segundos restantes: si el teléfono apaga la pantalla o cambia de app, al
// volver el tiempo sigue siendo exacto. onEnd se llama una vez al llegar a cero.
export function useCountdown(endsAt: number | null, onEnd: () => void): number | null {
  const [now, setNow] = useState(() => Date.now());
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });
  useEffect(() => {
    if (endsAt === null) return;
    let fired = false;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (!fired && t >= endsAt) {
        fired = true;
        onEndRef.current();
      }
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [endsAt]);
  return endsAt === null ? null : Math.max(0, (endsAt - now) / 1000);
}

export function vibrate(pattern: number | number[]) {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Algunos navegadores lo bloquean sin interacción; no es crítico.
    }
  }
}

type WakeLockSentinelLike = { release: () => Promise<void> };

// Mantiene la pantalla encendida durante el entreno, donde el navegador lo permite.
export function useWakeLock() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined') return;
    const wakeLock = (
      navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }
    ).wakeLock;
    if (!wakeLock) return;
    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        const next = await wakeLock.request('screen');
        if (cancelled) void next.release();
        else sentinel = next;
      } catch {
        // Sin permiso o con batería baja: la pantalla se apaga como siempre.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request();
    };
    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release();
    };
  }, []);
}
