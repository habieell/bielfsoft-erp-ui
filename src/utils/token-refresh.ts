import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

function isEndpoint(url: string | undefined, endpoint: string): boolean {
  const path = (value: string) =>
    value
      .replace(/^https?:\/\/[^/]+/, '')
      .split(/[?#]/)[0]
      .replace(/^\//, '')
      .replace(/\/$/, '');
  return path(url || '') === path(endpoint);
}

// One refresh per client. Every waiter observes the same resolution or rejection.
export function installTokenRefresh(
  client: AxiosInstance,
  refreshEndpoint: string,
  loginEndpoint: string
): number {
  let refreshPromise: Promise<string> | null = null;

  return client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config as RetryConfig | undefined;
      if (isEndpoint(original?.url, refreshEndpoint)) {
        return Promise.reject(error);
      }

      if (
        original &&
        error.response?.status === 401 &&
        !original._retry &&
        !isEndpoint(original.url, loginEndpoint)
      ) {
        original._retry = true;
        if (!refreshPromise) {
          refreshPromise = client
            .post(refreshEndpoint, undefined, { timeout: 10_000 })
            .then(({ data }) => {
              const token = data?.data?.access_token;
              if (typeof token !== 'string' || !token.trim()) {
                throw new Error('Missing access token in refresh response');
              }
              client.defaults.headers.common.Authorization = `Bearer ${token}`;
              return token;
            })
            .catch(() => {
              delete client.defaults.headers.common.Authorization;
              throw Object.assign(new Error('Session expired. Please login again.'), {
                status: 401,
                code: 401,
                type: 'SESSION_EXPIRED',
              });
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const token = await refreshPromise;
        // A queued request still has its old explicit header; defaults do not replace it.
        original.headers.set('Authorization', `Bearer ${token}`);
        return client(original);
      }

      return Promise.reject(error.response?.data || error);
    }
  );
}
