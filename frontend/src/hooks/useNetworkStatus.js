import { useState, useEffect, useCallback } from 'react';

/**
 * Tracks browser online/offline status.
 * Returns { isOnline, setOnline }.
 */
export function useOnlineStatus() {
  const [isOnline, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  const handleOnline = useCallback(() => setOnline(true), []);
  const handleOffline = useCallback(() => setOnline(false), []);

  useEffect(() => {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleOnline, handleOffline]);

  return { isOnline };
}

/**
 * Tracks effective network quality via navigator.connection when available.
 * Returns { effectiveType, downlink, rtt, saveData, isSlow }.
 */
export function useNetworkStatus() {
  const [info, setInfo] = useState({
    effectiveType: 'unknown',
    downlink: 0,
    rtt: 0,
    saveData: false,
    isSlow: false,
  });

  useEffect(() => {
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!connection) return;

    const update = () => {
      const effectiveType = connection.effectiveType || 'unknown';
      const isSlow = effectiveType === 'slow-2g' || effectiveType === '2g' || (connection.rtt || 0) > 1000;
      setInfo({
        effectiveType,
        downlink: connection.downlink || 0,
        rtt: connection.rtt || 0,
        saveData: !!connection.saveData,
        isSlow,
      });
    };

    update();
    connection.addEventListener('change', update);
    return () => connection.removeEventListener('change', update);
  }, []);

  return info;
}

/**
 * Simple in-flight request tracker for showing a slow-network progress bar.
 * Returns { pendingCount, startRequest, endRequest, isLoading }.
 */
export function useRequestTracker() {
  const [pending, setPending] = useState(0);

  const startRequest = useCallback(() => setPending((p) => p + 1), []);
  const endRequest = useCallback(() => setPending((p) => Math.max(0, p - 1)), []);

  return { pendingCount: pending, startRequest, endRequest, isLoading: pending > 0 };
}
