import type { ResetAccountResponse } from './types';

export const RESET_CONFIRMATION = 'RESET';

export const isResetConfirmed = (value: string) => value.trim() === RESET_CONFIRMATION;

export function resetSuccessMessage(result: Pick<ResetAccountResponse, 'unlinkedSpaceName'>): string {
  if (result.unlinkedSpaceName) {
    return `Data direset ke Rp 0. Ruang "${result.unlinkedSpaceName}" juga diakhiri.`;
  }
  return 'Data berhasil direset ke Rp 0. Akunmu tetap aktif.';
}
