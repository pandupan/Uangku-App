export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER' | 'DEBT' | 'RECEIVABLE';
export type WalletType = 'CASH' | 'BANK' | 'EWALLET' | 'INVESTMENT' | 'SHARED';
export type SplitMode = 'NONE' | 'EACH_PAYS' | 'EQUAL' | 'CUSTOM';
export type DebtStatus = 'UNPAID' | 'PENDING_CONFIRMATION' | 'SETTLED';
export type CategoryKind = 'EXPENSE' | 'INCOME';
export type SettleMode = 'MARK_PAID' | 'CONFIRM' | 'SETTLE_EXTERNAL';
export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type User = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified?: boolean;
  emailWeeklyRecap?: boolean;
  emailMonthlyRecap?: boolean;
  friendCode?: string | null;
};
export type Person = { id: string; name: string; image: string | null };

export type WalletRef = { id: string; name: string; icon: string; type: string };
export type Wallet = WalletRef & {
  userId: string;
  type: WalletType;
  color: string;
  balance: number;
  isArchived: boolean;
  isSharedWithPartner: boolean;
  coupleSpaceId: string | null;
  user?: Person | null;
};

export type Category = { id: string; name: string; kind: CategoryKind; color: string; icon: string; isDefault: boolean };

export type Transaction = {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  walletId: string | null;
  targetWalletId: string | null;
  categoryId: string | null;
  partnerWalletId?: string | null;
  wallet?: WalletRef | null;
  targetWallet?: WalletRef | null;
  partnerWallet?: WalletRef | null;
  settlementWallet?: WalletRef | null;
  category?: Category | null;
  splitMode: SplitMode | null;
  isCoupleShared: boolean;
  coupleSpaceId: string | null;
  payerShareAmount: number | null;
  partnerShareAmount: number | null;
  counterpartyName: string | null;
  counterpartyUserId: string | null;
  counterpartyUser?: Person | null;
  debtStatus: DebtStatus | null;
  settledAt: string | null;
  receiptKey: string | null;
  settlementProofKey: string | null;
  linkedTransactionId: string | null;
  user?: Person | null;
};

/** Isi permintaan POST dan PATCH /api/transactions. */
export type TransactionInput = {
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  walletId: string | null;
  targetWalletId: string | null;
  categoryId: string | null;
  receiptKey: string | null;
  isCoupleShared?: boolean;
  coupleSpaceId?: string | null;
  splitMode?: SplitMode;
  payerShareAmount?: number | null;
  partnerShareAmount?: number | null;
  partnerWalletId?: string | null;
  counterpartyName?: string | null;
  counterpartyUserId?: string | null;
};

export type TransactionTotals = { count: number; expense: number; income: number };
export type TransactionPage = { transactions: Transaction[]; nextCursor?: string | null; totals?: TransactionTotals };

/** Bekal untuk membatalkan penghapusan. Isinya diteruskan apa adanya ke server. */
export type UndoSnapshot = Record<string, unknown>[];

export type Budget = {
  id: string;
  categoryId: string;
  month: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentage: number;
  status: 'SAFE' | 'WARNING' | 'EXCEEDED';
  category: Category;
};

export type DailyTrend = { date: string; income: number; expense: number };
export type CategorySpending = { categoryId: string | null; name: string; color: string; amount: number };

export type Dashboard = {
  month: string;
  user: User;
  wallets: Wallet[];
  categories: Category[];
  budgets: Budget[];
  totalPersonalBalance: number;
  cashflow: { totalIncome: number; totalExpense: number; netCashflow: number; unpaidDebtTotal: number; unpaidReceivableTotal: number };
  couple: {
    hasActiveSpace: boolean;
    spaceId?: string;
    spaceName?: string;
    partnerId?: string | null;
    partnerName?: string | null;
    partnerWallets?: WalletRef[];
    pendingConfirmationsCount: number;
    netDebtText?: string;
    totalSharedBalance: number;
    totalSharedExpense: number;
  };
  recentTransactions: Transaction[];
  unsettledTransactions: Transaction[];
  spendingByCategory: CategorySpending[];
  dailyTrend: DailyTrend[];
  friendCount?: number;
  pendingFriendRequestsCount?: number;
};

/** Ruang Pasangan aktif, sebatas yang dibutuhkan formulir dan Beranda. */
export type CoupleInfo = { id: string; name: string; partnerId: string | null; partnerName: string | null; partnerWallets: WalletRef[] };

export type CoupleMember = { userId: string; role: 'OWNER' | 'PARTNER'; joinedAt: string; user: Person };
export type CoupleSpace = {
  id: string;
  name: string;
  inviteCode: string;
  members: CoupleMember[];
  wallets: Wallet[];
  partnerWallets?: WalletRef[];
  transactions: Transaction[];
  pendingConfirmations: Transaction[];
  unsettledObligations: Transaction[];
  summary: {
    totalSharedBalance: number;
    totalSharedExpense: number;
    totalSharedIncome: number;
    paidByMember: Record<string, number>;
    effectiveShareByMember: Record<string, number>;
    netDebt: { debtorUserId?: string | null; creditorUserId?: string | null; netAmount: number };
  };
};

export type FriendUser = Person & { friendCode: string | null };
export type FriendItem = { friendshipId: string; user: FriendUser };
export type FriendsResponse = {
  friends: FriendItem[];
  incomingRequests: FriendItem[];
  outgoingRequests: FriendItem[];
  myFriendCode: string;
  unsettledDebts?: Transaction[];
};
export type FriendRelation = 'SELF' | 'NONE' | 'PENDING_OUT' | 'PENDING_IN' | 'ACCEPTED';
export type FriendLookup = { candidate: FriendUser; relation: FriendRelation };

export type Recurring = {
  id: string;
  type: 'EXPENSE' | 'INCOME' | 'TRANSFER';
  amount: number;
  description: string;
  frequency: Frequency;
  dayOfMonth: number | null;
  dayOfWeek: number | null;
  nextRunDate: string;
  isActive: boolean;
  walletId: string | null;
  targetWalletId: string | null;
  categoryId: string | null;
  wallet?: (WalletRef & { isArchived: boolean }) | null;
  targetWallet?: WalletRef | null;
  category?: Category | null;
};

export type RecapResult = {
  sent: boolean;
  code?: string;
  error?: string;
  preview?: { periodLabel: string; totalIncome: number; totalExpense: number; netCashflow: number };
};

export type ResetAccountResponse = {
  ok: true;
  unlinkedSpaceName: string | null;
  defaultWallet: {
    id: string;
    name: string;
    type: 'CASH';
    balance: number;
    color: string;
    icon: string;
  };
  categoriesCount: number;
  deleted: {
    transactions: number;
    budgets: number;
    recurring: number;
    categories: number;
    wallets: number;
  };
};

export type WalletDraft = { tempId: string; name: string; type: Exclude<WalletType, 'SHARED'>; icon: string; color: string; balance: number };
export type CategoryDraft = { tempId: string; name: string; kind: CategoryKind; icon: string; color: string };
export type SettlementDraft = {
  tempId: string;
  action: SettleMode | 'WAIT_DEBTOR' | 'UNMATCHED';
  direction: 'PAY_DEBT' | 'RECEIVE_REPAYMENT';
  amount: number;
  counterpartyName: string | null;
  matchedDescription: string | null;
  reasoning?: string;
  transactionId: string | null;
  walletId: string | null;
};
export type NoteCandidate = { id: string; name: string; friendCode: string | null };
export type AiNote = Pick<
  Transaction,
  'type' | 'amount' | 'description' | 'date' | 'walletId' | 'targetWalletId' | 'categoryId' | 'splitMode' | 'payerShareAmount' | 'partnerShareAmount' | 'counterpartyName'
> & {
  tempId: string;
  counterpartyUserId?: string | null;
  partnerWalletId?: string | null;
  friendCandidates?: NoteCandidate[];
  newWalletTempId?: string | null;
  newTargetWalletTempId?: string | null;
  newCategoryTempId?: string | null;
};
/** Jawaban AI untuk ucapan (`/api/voice/categorize`) dan foto struk (`/api/receipt/scan`). */
export type AiResult = {
  summary: string;
  transcript: string;
  isOutOfContext?: boolean;
  drafts: AiNote[];
  walletDrafts?: WalletDraft[];
  categoryDrafts?: CategoryDraft[];
  settlementDrafts?: SettlementDraft[];
};
