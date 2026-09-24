export type UserType = 'INDIVIDUAL' | 'MERCHANT' | 'ADMIN' | 'SYSTEM'

export type TransactionStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED'

export type EntryType = 'DEBIT' | 'CREDIT'

export interface User {
    id: string
    name: string
    email: string
    userType: UserType
    bankName?: string | null
    accountNumber?: string | null
    balance: string | number
    createdAt?: string | null
    token?: string
}

export interface Transaction {
    id: number
    txnId: string
    idempotencyKey?: string | null
    amount: string | number
    fromAccount: string | null
    fromAccountName: string | null
    toAccount: string | null
    toAccountName: string | null
    createdAt: string | null
    transactionStatus: TransactionStatus
    failureReason?: string | null
    completedAt?: string | null
}

export interface LedgerEntry {
    id: number
    /** LedgerDTO calls this transactionId, not txnId. */
    transactionId: string
    accountId: string
    amount: string | number
    createdAt: string | null
    entryType: EntryType
}

export interface AdminLedgerEntry extends LedgerEntry {
    accountName: string
    userType: UserType
}

export interface PaymentRequest {
    accountId: string
    amount: number | string
}

export interface Payee {
    id: string
    name: string
    userType: UserType
}

export interface PageResponse<T> {
    content: T[]
    page: number
    size: number
    totalElements: number
    totalPages: number
    last: boolean
}

export interface UserSummary {
    totalSent: string | number
    totalReceived: string | number
    sentCount: number
    receivedCount: number
    balance: string | number
    failedCount: number
}

export interface AdminSummary {
    totalVolume: string | number
    transactionCount: number
    successfulCount: number
    failedCount: number
    accountCount: number
    ledgerNet: string | number
}
