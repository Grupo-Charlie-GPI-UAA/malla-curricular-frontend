import axios, { AxiosError } from 'axios';

export const TOKEN_STORAGE_KEY = 'uaa_access_token';
export const USER_STORAGE_KEY = 'uaa_usuario';

const configuredApiUrl = (import.meta.env.VITE_API_URL ?? '')
  .trim()
  .replace(/\/+$/, '');
const baseURL = configuredApiUrl
  ? configuredApiUrl.endsWith('/api')
    ? configuredApiUrl
    : `${configuredApiUrl}/api`
  : '/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login')
    ) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new Event('uaa:unauthorized'));
    }
    return Promise.reject(error);
  },
);

interface NestErrorResponse {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

export function getErrorMessage(
  error: unknown,
  fallback = 'Ocurrió un error inesperado al comunicarse con el servidor.',
): string {
  if (axios.isAxiosError<NestErrorResponse>(error)) {
    const data = error.response?.data;
    if (data?.message) {
      if (Array.isArray(data.message)) {
        return data.message.join('. ');
      }
      return data.message;
    }
    if (error.code === 'ERR_NETWORK') {
      return 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.';
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
