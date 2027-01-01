import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { sessionHeaders } from './auth';
import { API_URL } from './config';
import type { AiResult, ResetAccountResponse } from './types';
import { today } from './format';

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

const OFFLINE_MESSAGE = 'Tidak ada koneksi internet. Cek lalu coba lagi.';
const SLOW_MESSAGE = 'Koneksinya terlalu lambat. Cek dulu apakah sudah tersimpan, lalu coba lagi.';
const TIMEOUT_MS = 30_000;
/** Unggahan dan bacaan AI boleh lebih lama. */
const FORM_TIMEOUT_MS = 90_000;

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
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), isForm ? FORM_TIMEOUT_MS : TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: timeout.signal,
      credentials: Platform.OS === 'web' ? 'include' : 'omit',
    });
  } catch {
    throw new ApiError(timeout.signal.aborted ? SLOW_MESSAGE : OFFLINE_MESSAGE, 0);
  } finally {
    clearTimeout(timer);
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

export const readTranscript = (transcript: string) => api.post<AiResult>('/api/voice/categorize', { transcript, clientDate: today() });

export const scanReceipt = (file: LocalFile) => postForm<AiResult>('/api/receipt/scan', 'image', file, { clientDate: today() });

export const resetData = () => api.post<ResetAccountResponse>('/api/profile/reset', { confirmation: 'RESET' });

/** Alamat lengkap sebuah lampiran dari kunci penyimpanannya. */
export function fileUrl(key: string): string {
  if (/^https?:\/\//.test(key)) return key;
  if (key.startsWith('/api/files/')) return `${API_URL}${key}`;
  const path = key.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  return `${API_URL}/api/files/${path}`;
}

/** Unduh berkas ekspor ke cache aplikasi dan kembalikan lokasinya. Namanya mengikuti server. */
export async function downloadExport(query: string, fallbackName: string): Promise<string> {
  const response = await send(`/api/export?${query}`);
  const name = /filename="?([\w.-]+)/.exec(response.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName;
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(new Uint8Array(await response.arrayBuffer()));
  return file.uri;
}
