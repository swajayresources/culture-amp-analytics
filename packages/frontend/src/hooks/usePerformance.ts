import { useEffect, useCallback, useRef, useState } from 'react';
import { debounce } from '@/lib/utils';

// Performance monitoring hook
export function usePerformanceMonitor() {
  const [performanceData, setPerformanceData] = useState<{
    navigationTiming?: PerformanceNavigationTiming;
    memoryInfo?: any;
    connectionType?: string;
  }>({});

  useEffect(() => {
    // Navigation Timing API
    if ('performance' in window && 'getEntriesByType' in window.performance) {
      const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigation) {
        setPerformanceData(prev => ({ ...prev, navigationTiming: navigation }));
      }
    }

    // Memory API (Chrome only)
    if ('memory' in window.performance) {
      setPerformanceData(prev => ({
        ...prev,
        memoryInfo: (window.performance as any).memory
      }));
    }

    // Network Information API
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      setPerformanceData(prev => ({
        ...prev,
        connectionType: connection?.effectiveType
      }));
    }
  }, []);

  return performanceData;
}

// Intersection Observer hook for lazy loading
export function useIntersectionObserver<T extends Element>(
  options: IntersectionObserverInit = {}
) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null);
  const elementRef = useRef<T>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting);
      setEntry(entry);
    }, {
      threshold: 0.1,
      rootMargin: '50px',
      ...options
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [options]);

  return {
    elementRef,
    isIntersecting,
    entry
  };
}

// Virtual scrolling hook for large lists
export function useVirtualList<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 5
}: {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}) {
  const [scrollTop, setScrollTop] = useState(0);

  const totalHeight = items.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  );

  const visibleItems = items.slice(startIndex, endIndex + 1).map((item, index) => ({
    item,
    index: startIndex + index
  }));

  const offsetY = startIndex * itemHeight;

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    visibleItems,
    totalHeight,
    offsetY,
    handleScroll
  };
}

// Image lazy loading hook
export function useLazyImage(src: string, placeholder?: string) {
  const [imageSrc, setImageSrc] = useState(placeholder || '');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const { elementRef, isIntersecting } = useIntersectionObserver<HTMLImageElement>();

  useEffect(() => {
    if (isIntersecting && src) {
      const img = new Image();
      img.onload = () => {
        setImageSrc(src);
        setImageLoaded(true);
      };
      img.onerror = () => {
        setImageError(true);
      };
      img.src = src;
    }
  }, [isIntersecting, src]);

  return {
    elementRef,
    imageSrc,
    imageLoaded,
    imageError
  };
}

// Performance measurement hook
export function usePerformanceMark(name: string) {
  const startMark = useCallback(() => {
    if ('performance' in window && 'mark' in window.performance) {
      window.performance.mark(`${name}-start`);
    }
  }, [name]);

  const endMark = useCallback(() => {
    if ('performance' in window && 'mark' in window.performance) {
      window.performance.mark(`${name}-end`);
      try {
        window.performance.measure(name, `${name}-start`, `${name}-end`);
        const measure = window.performance.getEntriesByName(name, 'measure')[0];
        return measure?.duration;
      } catch (error) {
        console.warn('Failed to measure performance:', error);
      }
    }
    return undefined;
  }, [name]);

  const measure = useCallback(() => {
    if ('performance' in window) {
      const measures = window.performance.getEntriesByName(name, 'measure');
      return measures[measures.length - 1]?.duration;
    }
    return undefined;
  }, [name]);

  return {
    startMark,
    endMark,
    measure
  };
}

// Resource loading optimization hook
export function useResourceHints() {
  const prefetchResource = useCallback((url: string) => {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  const preloadResource = useCallback((url: string, as: string) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = url;
    link.as = as;
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  const preconnectToDomain = useCallback((domain: string) => {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = domain;
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  return {
    prefetchResource,
    preloadResource,
    preconnectToDomain
  };
}

// Debounced callback hook
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number,
  dependencies: React.DependencyList = []
): T {
  const debouncedCallback = useRef<T>();

  useEffect(() => {
    debouncedCallback.current = debounce(callback, delay);
  }, [callback, delay, ...dependencies]);

  return debouncedCallback.current as T;
}

// Throttled callback hook
export function useThrottledCallback<T extends (...args: any[]) => any>(
  callback: T,
  limit: number,
  dependencies: React.DependencyList = []
): T {
  const throttledCallback = useRef<T>();
  const lastRan = useRef<number>(0);

  useEffect(() => {
    throttledCallback.current = ((...args: any[]) => {
      if (Date.now() - lastRan.current >= limit) {
        callback(...args);
        lastRan.current = Date.now();
      }
    }) as T;
  }, [callback, limit, ...dependencies]);

  return throttledCallback.current as T;
}

// Memory usage monitoring hook
export function useMemoryMonitor() {
  const [memoryInfo, setMemoryInfo] = useState<{
    usedJSHeapSize?: number;
    totalJSHeapSize?: number;
    jsHeapSizeLimit?: number;
  }>({});

  useEffect(() => {
    const updateMemoryInfo = () => {
      if ('memory' in window.performance) {
        const memory = (window.performance as any).memory;
        setMemoryInfo({
          usedJSHeapSize: memory.usedJSHeapSize,
          totalJSHeapSize: memory.totalJSHeapSize,
          jsHeapSizeLimit: memory.jsHeapSizeLimit
        });
      }
    };

    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 5000);

    return () => clearInterval(interval);
  }, []);

  const memoryUsagePercentage = memoryInfo.usedJSHeapSize && memoryInfo.jsHeapSizeLimit
    ? (memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100
    : 0;

  return {
    ...memoryInfo,
    memoryUsagePercentage
  };
}

// Web Vitals monitoring hook
export function useWebVitals() {
  const [vitals, setVitals] = useState<{
    FCP?: number;
    LCP?: number;
    FID?: number;
    CLS?: number;
    TTFB?: number;
  }>({});

  useEffect(() => {
    // This would integrate with web-vitals library in a real implementation
    // For now, we'll use Performance Observer API where available

    if ('PerformanceObserver' in window) {
      // Largest Contentful Paint
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1] as any;
          setVitals(prev => ({ ...prev, LCP: lastEntry.startTime }));
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

        // First Input Delay would require the web-vitals library
        // Cumulative Layout Shift would require the web-vitals library

        return () => {
          lcpObserver.disconnect();
        };
      } catch (error) {
        console.warn('Performance Observer not fully supported:', error);
      }
    }

    // First Contentful Paint from Navigation Timing
    if ('performance' in window) {
      const navigation = window.performance.getEntriesByType('navigation')[0] as any;
      if (navigation) {
        setVitals(prev => ({
          ...prev,
          FCP: navigation.responseStart - navigation.fetchStart,
          TTFB: navigation.responseStart - navigation.requestStart
        }));
      }
    }
  }, []);

  return vitals;
}

// Bundle splitting and code splitting utilities
export function useDynamicImport<T>(
  importFunc: () => Promise<{ default: T }>,
  dependencies: React.DependencyList = []
) {
  const [component, setComponent] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    importFunc()
      .then((module) => {
        if (mounted) {
          setComponent(module.default);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, dependencies);

  return { component, loading, error };
}