import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { sessionHeaders } from './auth';
import { API_URL } from './config';

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

const OFFLINE_MESSAGE = 'Tidak dapat terhubung. Periksa koneksi internet lalu coba lagi.';

type Listener = () => void;
let onUnauthorized: Listener | null = null;

/** Dipanggil saat server menyatakan sesi sudah tidak berlaku. */
export function setUnauthorizedListener(listener: Listener | null) {
  onUnauthorized = listener;
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const isForm = init.body instanceof FormData;
  const headers = {
    ...(init.body && !isForm ? { 'Content-Type': 'application/json' } : {}),
    ...(await sessionHeaders()),
  };
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: Platform.OS === 'web' ? 'include' : 'omit',
    });
  } catch {
    throw new ApiError(OFFLINE_MESSAGE, 0);
  }
  if (response.ok) return response;

  const body = await response.json().catch(() => null);
  if (response.status === 401) onUnauthorized?.();
  throw new ApiError(
    typeof body?.error === 'string' ? body.error : `Permintaan gagal (${response.status}).`,
    response.status,
    typeof body?.code === 'string' ? body.code : undefined,
  );
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await send(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  return (await response.json().catch(() => null)) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, 'POST', body),
  patch: <T>(path: string, body: unknown) => request<T>(path, 'PATCH', body),
  delete: <T>(path: string) => request<T>(path, 'DELETE'),
};

export type LocalFile = { uri: string; name: string; type: string };

/** Bagian berkas untuk FormData. `fetch` milik Expo membaca isinya lewat `bytes()`. */
async function filePart({ uri, name, type }: LocalFile): Promise<Blob> {
  if (Platform.OS === 'web') return (await fetch(uri)).blob();
  const file = new File(uri);
  return { name, type, bytes: () => file.bytes() } as unknown as Blob;
}

async function postForm<T>(path: string, field: string, file: LocalFile, extra: Record<string, string> = {}) {
  const form = new FormData();
  form.append(field, await filePart(file), file.name);
  for (const [key, value] of Object.entries(extra)) form.append(key, value);
  const response = await send(path, { method: 'POST', body: form });
  return (await response.json()) as T;
}

export type UploadFolder = 'receipt' | 'settlement' | 'wallet' | 'avatar';

export const uploadImage = (file: LocalFile, folder: UploadFolder) =>
  postForm<{ key: string }>('/api/files/upload', 'file', file, { folder });

export const transcribeAudio = (file: LocalFile) =>
  postForm<{ transcript: string }>('/api/voice/transcribe', 'audio', file);

/** Alamat lengkap sebuah lampiran dari kunci penyimpanannya. */
export function fileUrl(key: string): string {
  if (/^https?:\/\//.test(key)) return key;
  if (key.startsWith('/api/files/')) return `${API_URL}${key}`;
  const path = key.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  return `${API_URL}/api/files/${path}`;
}

/** Unduh berkas ekspor ke cache aplikasi dan kembalikan lokasinya. */
export async function downloadExport(query: string, fileName: string): Promise<string> {
  const response = await send(`/api/export?${query}`);
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.write(new Uint8Array(await response.arrayBuffer()));
  return file.uri;
}
