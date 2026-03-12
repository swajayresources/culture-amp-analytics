import { useEffect, useRef, useCallback, useState } from 'react';
import { wsManager } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { WebSocketMessage, RealTimeUpdate } from '@/types';

interface UseWebSocketOptions {
  onMessage?: (message: WebSocketMessage) => void;
  onError?: (error: Event) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  autoReconnect?: boolean;
  maxReconnectAttempts?: number;
  reconnectInterval?: number;
}

interface WebSocketHook {
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;
  send: (message: any) => void;
  subscribe: (eventType: string, callback: (data: any) => void) => () => void;
  connect: () => void;
  disconnect: () => void;
  reconnect: () => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}): WebSocketHook {
  const {
    onMessage,
    onError,
    onConnect,
    onDisconnect,
    autoReconnect = true,
    maxReconnectAttempts = 5,
    reconnectInterval = WEBSOCKET_RECONNECT_DELAY
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const eventListenersRef = useRef<Map<string, Set<(data: any) => void>>>(new Map());
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const { token, isAuthenticated } = useAuthStore();
  const notification = useNotification();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN || isConnecting) {
      return;
    }

    if (!isAuthenticated || !token) {
      setConnectionError('Authentication required for WebSocket connection');
      return;
    }

    setIsConnecting(true);
    setConnectionError(null);

    try {
      const wsUrl = `${WS_BASE_URL}?token=${encodeURIComponent(token)}`;
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        setIsConnected(true);
        setIsConnecting(false);
        setConnectionError(null);
        reconnectAttemptsRef.current = 0;
        onConnect?.();
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);

          // Handle the message through custom handler
          onMessage?.(message);

          // Notify event-specific listeners
          const listeners = eventListenersRef.current.get(message.type);
          if (listeners) {
            listeners.forEach(callback => callback(message.data));
          }

          // Handle global events
          if (message.type === WS_EVENTS.NOTIFICATION) {
            const { type, title, message: msg } = message.data;
            notification[type as keyof typeof notification]?.(title, msg);
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      wsRef.current.onerror = (error) => {
        setConnectionError('WebSocket connection error');
        setIsConnecting(false);
        onError?.(error);
      };

      wsRef.current.onclose = (event) => {
        setIsConnected(false);
        setIsConnecting(false);
        onDisconnect?.();

        // Handle reconnection
        if (autoReconnect && reconnectAttemptsRef.current < maxReconnectAttempts) {
          if (!event.wasClean) {
            reconnectAttemptsRef.current++;
            const delay = reconnectInterval * Math.pow(2, reconnectAttemptsRef.current - 1); // Exponential backoff

            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, delay);
          }
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          setConnectionError('Maximum reconnection attempts exceeded');
        }
      };

    } catch (error) {
      setIsConnecting(false);
      setConnectionError('Failed to initialize WebSocket connection');
      console.error('WebSocket connection error:', error);
    }
  }, [
    token,
    isAuthenticated,
    isConnecting,
    autoReconnect,
    maxReconnectAttempts,
    reconnectInterval,
    onConnect,
    onMessage,
    onError,
    onDisconnect,
    notification
  ]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
      wsRef.current = null;
    }

    setIsConnected(false);
    setIsConnecting(false);
    setConnectionError(null);
    reconnectAttemptsRef.current = 0;
  }, []);

  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(connect, 100);
  }, [connect, disconnect]);

  const send = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(message));
      } catch (error) {
        console.error('Failed to send WebSocket message:', error);
        notification.error('Connection Error', 'Failed to send message');
      }
    } else {
      console.warn('WebSocket is not connected. Message not sent:', message);
    }
  }, [notification]);

  const subscribe = useCallback((eventType: string, callback: (data: any) => void) => {
    if (!eventListenersRef.current.has(eventType)) {
      eventListenersRef.current.set(eventType, new Set());
    }

    const listeners = eventListenersRef.current.get(eventType)!;
    listeners.add(callback);

    // Return unsubscribe function
    return () => {
      listeners.delete(callback);
      if (listeners.size === 0) {
        eventListenersRef.current.delete(eventType);
      }
    };
  }, []);

  // Auto-connect when authenticated
  useEffect(() => {
    if (isAuthenticated && token && !isConnected && !isConnecting) {
      connect();
    } else if (!isAuthenticated && isConnected) {
      disconnect();
    }
  }, [isAuthenticated, token, isConnected, isConnecting, connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    isConnecting,
    connectionError,
    send,
    subscribe,
    connect,
    disconnect,
    reconnect
  };
}

// Hook for survey-specific real-time updates
export function useSurveyRealTime(surveyId?: string) {
  const { subscribe } = useWebSocket();

  const subscribeToSurveyUpdates = useCallback(
    (callback: (update: RealTimeUpdate) => void) => {
      const unsubscribeSurveyResponse = subscribe(WS_EVENTS.SURVEY_RESPONSE_UPDATE, (data) => {
        if (!surveyId || data.surveyId === surveyId) {
          callback({ type: 'survey_response', payload: data });
        }
      });

      const unsubscribeSurveyStatus = subscribe(WS_EVENTS.SURVEY_STATUS_CHANGE, (data) => {
        if (!surveyId || data.surveyId === surveyId) {
          callback({ type: 'survey_status', payload: data });
        }
      });

      const unsubscribeAnalytics = subscribe(WS_EVENTS.ANALYTICS_UPDATE, (data) => {
        if (!surveyId || data.surveyId === surveyId) {
          callback({ type: 'analytics_update', payload: data });
        }
      });

      // Return combined unsubscribe function
      return () => {
        unsubscribeSurveyResponse();
        unsubscribeSurveyStatus();
        unsubscribeAnalytics();
      };
    },
    [subscribe, surveyId]
  );

  return {
    subscribeToSurveyUpdates
  };
}

// Hook for user activity tracking
export function useUserActivity() {
  const { send, subscribe } = useWebSocket();
  const [activeUsers, setActiveUsers] = useState<Array<{ userId: string; timestamp: string }>>([]);

  const trackActivity = useCallback((action: string, metadata?: any) => {
    send({
      type: WS_EVENTS.USER_ACTIVITY,
      data: {
        action,
        metadata,
        timestamp: new Date().toISOString()
      }
    });
  }, [send]);

  useEffect(() => {
    const unsubscribe = subscribe(WS_EVENTS.USER_ACTIVITY, (data) => {
      setActiveUsers(prev => {
        const filtered = prev.filter(user => user.userId !== data.userId);
        return [...filtered, { userId: data.userId, timestamp: data.timestamp }];
      });
    });

    return unsubscribe;
  }, [subscribe]);

  // Send heartbeat every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      trackActivity('heartbeat');
    }, 30000);

    return () => clearInterval(interval);
  }, [trackActivity]);

  // Track page visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      trackActivity(document.hidden ? 'page_hidden' : 'page_visible');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [trackActivity]);

  return {
    trackActivity,
    activeUsers: activeUsers.filter(user => {
      // Consider users active if they had activity in the last 2 minutes
      const lastActivity = new Date(user.timestamp);
      const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
      return lastActivity > twoMinutesAgo;
    })
  };
}

// Hook for notifications via WebSocket
export function useRealtimeNotifications() {
  const { subscribe } = useWebSocket();
  const notification = useNotification();

  useEffect(() => {
    const unsubscribe = subscribe(WS_EVENTS.NOTIFICATION, (data) => {
      const { type, title, message, autoClose, duration } = data;

      if (type && notification[type as keyof typeof notification]) {
        notification[type as keyof typeof notification](title, message);
      }
    });

    return unsubscribe;
  }, [subscribe, notification]);
}

// Hook for connection status monitoring
export function useConnectionMonitor() {
  const { isConnected, isConnecting, connectionError, reconnect } = useWebSocket();
  const [wasConnected, setWasConnected] = useState(false);
  const notification = useNotification();

  useEffect(() => {
    if (isConnected && !wasConnected) {
      setWasConnected(true);
      if (connectionError) {
        notification.success('Connected', 'Real-time connection restored');
      }
    } else if (!isConnected && wasConnected && !isConnecting) {
      notification.warning('Disconnected', 'Real-time connection lost. Attempting to reconnect...');
    }
  }, [isConnected, wasConnected, isConnecting, connectionError, notification]);

  useEffect(() => {
    if (connectionError && wasConnected) {
      notification.error('Connection Error', connectionError);
    }
  }, [connectionError, wasConnected, notification]);

  return {
    isConnected,
    isConnecting,
    connectionError,
    reconnect,
    showConnectionStatus: wasConnected
  };
}