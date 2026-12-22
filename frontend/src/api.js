const raw = import.meta.env.VITE_API_URL;
const trimmed = typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';

export const API = !trimmed
  ? '/api'
  : /^https?:\/\//i.test(trimmed)
    ? /\/api$/i.test(trimmed)
      ? trimmed
      : `${trimmed}/api`
    : trimmed.startsWith('/')
      ? trimmed
      : '/api';