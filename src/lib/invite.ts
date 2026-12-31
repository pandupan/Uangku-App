import { API_URL } from './config';

/** `add` untuk berteman, `join` untuk Ruang Pasangan. */
export type InviteKind = 'add' | 'join';

/** Tautan yang sama dengan web, supaya bisa dibuka siapa saja walau belum punya aplikasinya. */
export const inviteUrl = (kind: InviteKind, code: string) => `${API_URL}/${kind === 'add' ? 'friends?add' : 'couple?join'}=${code}`;

/** Kode dari ketikan, tautan, atau isi QR. Teks kosong bila bukan kode untuk undangan jenis ini. */
export function readInvite(raw: string, kind: InviteKind): string {
  const text = /[/?=]/.test(raw) ? (new RegExp(`[?&]${kind}=([^&#\\s]*)`).exec(raw)?.[1] ?? '') : raw;
  const code = text.replace(/[\s-]/g, '').toUpperCase();
  return /^[A-Z0-9]{6,8}$/.test(code) ? code : '';
}
