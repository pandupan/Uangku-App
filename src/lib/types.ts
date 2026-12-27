export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER' | 'DEBT' | 'RECEIVABLE';
export type WalletType = 'CASH' | 'BANK' | 'EWALLET' | 'INVESTMENT' | 'SHARED';
export type SplitMode = 'NONE' | 'EACH_PAYS' | 'EQUAL' | 'CUSTOM';
export type DebtStatus = 'UNPAID' | 'PENDING_CONFIRMATION' | 'SETTLED';
export type CategoryKind = 'EXPENSE' | 'INCOME';
export type SettleMode = 'MARK_PAID' | 'CONFIRM' | 'SETTLE_EXTERNAL';

export type User = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  emailVerified?: boolean;
  emailWeeklyRecap?: boolean;
  emailMonthlyRecap?: boolean;
};

export type Wallet = {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  icon: string;
  color?: string | null;
  balance: number;
  isArchived?: boolean;
  isSharedWithPartner: boolean;
  coupleSpaceId?: string | null;
  user?: { name: string } | null;
};

export type WalletRef = Pick<Wallet, 'id' | 'name' | 'icon' | 'type'>;

export type Category = {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  icon: string;
  isDefault?: boolean;
};

export type Transaction = {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  walletId?: string | null;
  targetWalletId?: string | null;
  categoryId?: string | null;
  partnerWalletId?: string | null;
  wallet?: WalletRef | null;
  targetWallet?: WalletRef | null;
  partnerWallet?: WalletRef | null;
  category?: Pick<Category, 'id' | 'name' | 'color' | 'icon'> | null;
  splitMode: SplitMode | null;
  isCoupleShared: boolean;
  coupleSpaceId?: string | null;
  payerShareAmount: number | null;
  partnerShareAmount: number | null;
  counterpartyName?: string | null;
  counterpartyUserId?: string | null;
  counterpartyUser?: { name: string } | null;
  debtStatus?: DebtStatus | null;
  receiptKey?: string | null;
  settlementProofKey?: string | null;
  linkedTransactionId?: string | null;
  user?: { name: string } | null;
};

export type Budget = {
  id: string;
  categoryId: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentage: number;
  status: 'SAFE' | 'WARNING' | 'EXCEEDED' | (string & {});
  category: Pick<Category, 'name' | 'color' | 'icon'>;
};

export type Dashboard = {
  month: string;
  user: User;
  wallets: Wallet[];
  totalPersonalBalance: number;
  cashflow: {
    totalIncome: number;
    totalExpense: number;
    netCashflow: number;
    unpaidDebtTotal: number;
    unpaidReceivableTotal: number;
  };
  couple?: {
    hasActiveSpace: boolean;
    spaceName?: string | null;
    pendingConfirmationsCount?: number;
    totalSharedBalance: number;
    totalSharedExpense: number;
    netDebtText?: string | null;
  } | null;
  budgets: Budget[];
  recentTransactions: Transaction[];
  dailyTrend: DailyTrend[];
  spendingByCategory: CategorySpending[];
};

export type DailyTrend = { date: string; income: number; expense: number };
export type CategorySpending = { categoryId?: string | null; name: string; color?: string | null; amount: number };

export type CoupleMember = {
  userId: string;
  role: 'OWNER' | (string & {});
  user: { name: string; image?: string | null };
};

type CoupleSummary = {
  totalSharedBalance: number;
  totalSharedExpense: number;
  paidByMember: Record<string, number>;
  effectiveShareByMember: Record<string, number>;
  netDebt: { debtorUserId?: string | null; creditorUserId?: string | null; netAmount: number };
};

export type CoupleSpace = {
  id: string;
  name: string;
  inviteCode: string;
  netDebtText: string;
  members: CoupleMember[];
  wallets: Wallet[];
  partnerWallets?: PartnerWallet[];
  transactions: Transaction[];
  pendingConfirmations: Transaction[];
  unsettledObligations: Transaction[];
  summary: CoupleSummary;
};

export type ArchivedCoupleSpace = {
  id: string;
  name: string;
  archivedAt?: string | null;
  unsettledObligations: Transaction[];
  transactions: Transaction[];
  summary: Pick<CoupleSummary, 'totalSharedExpense'>;
};

export type CoupleResponse = { activeSpace: CoupleSpace | null; archivedSpaces: ArchivedCoupleSpace[] };

export type PartnerWallet = WalletRef & { isSharedWithPartner?: boolean };

/** Ringkasan Ruang Pasangan aktif yang dibutuhkan formulir transaksi. */
export type ActiveCouple = {
  id: string;
  name: string;
  partnerId: string | null;
  partnerName: string | null;
  partnerWallets: PartnerWallet[];
  pendingCount: number;
};

export type VoiceDraft = {
  tempId: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  walletId: string | null;
  targetWalletId: string | null;
  categoryId: string | null;
  counterpartyName: string | null;
  isCoupleShared: boolean;
  splitMode: SplitMode;
  payerShareAmount: number | null;
  partnerShareAmount: number | null;
  partnerWalletId: string | null;
};

/** Isi permintaan POST/PATCH /api/transactions. */
export type TransactionPayload = {
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  walletId: string | null;
  targetWalletId: string | null;
  categoryId: string | null;
  receiptKey: string | null;
  isCoupleShared: boolean;
  coupleSpaceId: string | null;
  splitMode: SplitMode;
  payerShareAmount: number | null;
  partnerShareAmount: number | null;
  partnerWalletId: string | null;
  counterpartyName: string | null;
  counterpartyUserId: string | null;
};
