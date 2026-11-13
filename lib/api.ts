import axios, { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipCache?: boolean;
  }
}

// Backend Base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface CacheEntry {
  data: unknown;
  expiry: number;
}

// In-Memory Cache Maps
const memoryCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<AxiosResponse>>();
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 Minutes Cache Duration

// Cache clear utility
export const clearApiCache = () => {
  memoryCache.clear();
  inFlightRequests.clear();
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 35000,
});

// 1. Request Interceptor: Auth Token & URL Redirection (Fixes 404 Results Route)
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Avoid sending stale authorization headers to public/auth endpoints
    const isAuthEndpoint = config.url && (
      config.url.includes('/auth/login') ||
      config.url.includes('/auth/register') ||
      config.url.includes('/auth/admin-login')
    );

    if (!isAuthEndpoint && typeof window !== 'undefined') {
      const pathname = window.location.pathname || '';
      const isAdminContext =
        pathname.startsWith('/admin') ||
        (config.url && (config.url.includes('/admin/') || config.url.startsWith('/admin')));

      const adminToken = localStorage.getItem('admin_token');
      const standardToken = localStorage.getItem('token');
      const token = isAdminContext && adminToken ? adminToken : (standardToken || adminToken);

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    // Auto-redirect /results to /admin/results to prevent 404 Not Found error
    if (config.url) {
      if (config.url === '/results' || config.url === 'results') {
        config.url = '/admin/results';
      } else if (config.url.startsWith('/results/')) {
        config.url = config.url.replace('/results/', '/admin/results/');
      }
    }

    return config;
  },
  (error: unknown) => Promise.reject(error)
);

// 2. Response Interceptor: Mutation requests par cache auto-clear
api.interceptors.response.use(
  (response: AxiosResponse) => {
    const method = response.config.method?.toUpperCase();
    if (method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      clearApiCache();
    }
    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
      clearApiCache();
    }
    return Promise.reject(error);
  }
);

// 3. Smart Cached GET Wrapper (TypeScript & ESLint Compliant)
const originalGet = api.get.bind(api);

api.get = (function (url: string, config?: AxiosRequestConfig) {
  // SSR ya explicit skipCache check
  if (typeof window === 'undefined' || config?.skipCache) {
    return originalGet(url, config);
  }

  // Unique Cache Key (Token + URL + Query Params)
  const token = localStorage.getItem('token') || 'guest';
  const queryParams = config?.params ? JSON.stringify(config.params) : '';
  const cacheKey = `${token}:${url}:${queryParams}`;

  const now = Date.now();
  const cached = memoryCache.get(cacheKey);

  // A. Cache Hit: Instant Data Return
  if (cached && cached.expiry > now) {
    const clonedData = typeof structuredClone === 'function'
      ? structuredClone(cached.data)
      : JSON.parse(JSON.stringify(cached.data));

    return Promise.resolve({
      data: clonedData,
      status: 200,
      statusText: 'OK (FROM_CACHE)',
      headers: {},
      config: (config || {}) as InternalAxiosRequestConfig,
    });
  }

  // B. In-flight Deduplication: Multiple parallel calls ko merge karega
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  // C. Actual Network Request
  const networkPromise = originalGet(url, config)
    .then((res) => {
      memoryCache.set(cacheKey, {
        data: res.data,
        expiry: Date.now() + CACHE_TTL_MS,
      });
      inFlightRequests.delete(cacheKey);
      return res;
    })
    .catch((err: unknown) => {
      inFlightRequests.delete(cacheKey);
      throw err;
    });

  inFlightRequests.set(cacheKey, networkPromise);
  return networkPromise;
}) as typeof api.get;

export default api;
