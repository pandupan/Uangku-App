const DEFAULT_API_URL = 'https://uangku.pandupangestu.my.id';

/** Alamat backend UangKU, sama dengan aplikasi web. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

export const APP_SCHEME = 'uangku';
