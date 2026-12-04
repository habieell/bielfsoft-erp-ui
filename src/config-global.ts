// API
export const HOST_API = process.env.NEXT_PUBLIC_HOST_API;
export const HRIS_CDN_BASE =
  process.env.NEXT_PUBLIC_HRIS_CDN_BASE || 'http://localhost:59000/erp-local';

export const IS_DEV = process.env.NEXT_PUBLIC_APP_MODE_DEVELOPMENT === 'true';
