import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { eventsApi } from '../api/client';

const RealtimeContext = createContext(null);

const MAX_EVENTS = 40;

export function RealtimeProvider({ children }) {
  const [status, setStatus] = useState('connecting'); // 'connecting' | 'connected' | 'offline'
  const [lastEvent, setLastEvent] = useState(null);
  const [events, setEvents] = useState([]);

  const listenersRef = useRef(new Set());
  const retryAttemptRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const sourceRef = useRef(null);

  const subscribe = useCallback((types, handler) => {
    const typeList =
      !types || types === '*'
        ? null
        : Array.isArray(types)
        ? types
        : [types];

    const entry = { typeList, handler };
    listenersRef.current.add(entry);
    return () => {
      listenersRef.current.delete(entry);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      setStatus('offline');
      return undefined;
    }

    let unmounted = false;

    const dispatchEvent = (evt) => {
      setLastEvent(evt);
      setEvents((prev) => [evt, ...prev].slice(0, MAX_EVENTS));
      listenersRef.current.forEach(({ typeList, handler }) => {
        if (!typeList || typeList.includes(evt.type)) {
          try {
            handler(evt);
          } catch {
            // keep listener errors isolated
          }
        }
      });
    };

    const connect = () => {
      if (unmounted) return;
      if (sourceRef.current) {
        sourceRef.current.close();
        sourceRef.current = null;
      }

      setStatus((prev) => (prev === 'connected' ? 'connected' : 'connecting'));

      const es = new EventSource(eventsApi.getStreamUrl());
      sourceRef.current = es;

      es.onopen = () => {
        if (unmounted) return;
        retryAttemptRef.current = 0;
        setStatus('connected');
      };

      es.onmessage = (message) => {
        if (unmounted || !message?.data) return;
        try {
          const parsed = JSON.parse(message.data);
          if (parsed && parsed.type) {
            dispatchEvent(parsed);
          }
        } catch {
          // ignore keepalive / non-JSON chunks
        }
      };

      es.onerror = () => {
        if (unmounted) return;
        es.close();
        sourceRef.current = null;
        setStatus('offline');

        const attempt = retryAttemptRef.current;
        const delayMs = Math.min(15000, 1000 * Math.pow(2, attempt));
        retryAttemptRef.current = Math.min(attempt + 1, 5);

        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = setTimeout(connect, delayMs);
      };
    };

    connect();

    return () => {
      unmounted = true;
      clearTimeout(reconnectTimerRef.current);
      if (sourceRef.current) {
        sourceRef.current.close();
        sourceRef.current = null;
      }
    };
  }, []);

  const value = {
    connected: status === 'connected',
    status,
    lastEvent,
    events,
    subscribe,
  };

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    return {
      connected: false,
      status: 'offline',
      lastEvent: null,
      events: [],
      subscribe: () => () => {},
    };
  }
  return ctx;
}
