import api from './axios'
import type {
    AdminLedgerEntry,
    AdminSummary,
    LedgerEntry,
    PageResponse,
    PaymentRequest,
    Transaction,
    UserSummary,
} from '../types'

/**
 * One idempotency key per payment INTENT, not per HTTP attempt.
 *
 * The user pressing Pay once is one intent. Every automatic resend of that press
 * (double tap, axios retry, flaky network, proxy retry) must carry the SAME key so
 * the server replays the first answer instead of charging again. A deliberate
 * second attempt after a failure is a NEW intent and gets a NEW key.
 */
export const newIdempotencyKey = (): string => crypto.randomUUID()

export const sendPayment = async (
    request: PaymentRequest,
    idempotencyKey: string,
): Promise<Transaction> => {
    const response = await api.post('/payments', request, {
        headers: { 'Idempotency-Key': idempotencyKey },
    })
    return response.data
}

export const getTransaction = async (txnId: string): Promise<Transaction> => {
    const response = await api.get(`/payments/${txnId}`)
    return response.data
}

/* ------------------------- paged reads ------------------------- */

export const getMyTransactions = async (page = 0, size = 20): Promise<PageResponse<Transaction>> => {
    const response = await api.get('/payments', { params: { page, size } })
    return response.data
}

export const getMyLedger = async (page = 0, size = 20): Promise<PageResponse<LedgerEntry>> => {
    const response = await api.get('/payments/ledger', { params: { page, size } })
    return response.data
}

/* ----------------------------- admin only ----------------------------- */

export const topUpUser = async (
    request: PaymentRequest,
    idempotencyKey: string,
): Promise<Transaction> => {
    const response = await api.post('/admin/topup', request, {
        headers: { 'Idempotency-Key': idempotencyKey },
    })
    return response.data
}

export const getAllTransactions = async (page = 0, size = 25): Promise<PageResponse<Transaction>> => {
    const response = await api.get('/admin/transactions', { params: { page, size } })
    return response.data
}

export const getAllLedgerEntries = async (page = 0, size = 25): Promise<PageResponse<AdminLedgerEntry>> => {
    const response = await api.get('/admin/ledger', { params: { page, size } })
    return response.data
}

/** Credits minus debits, computed in Postgres. Must be exactly 0. */
export const getLedgerNet = async (): Promise<string> => {
    const response = await api.get('/admin/ledger/net')
    return String(response.data)
}

/* --------------------------- dashboard tiles ---------------------------
 * One small call per dashboard. Previously the tiles were computed by
 * downloading the whole transaction list and reducing it in the browser, which
 * shipped thousands of rows to render four numbers - and, once the list became
 * paginated, quietly totalled only the newest page.
 */

export const getMySummary = async (): Promise<UserSummary> => {
    const response = await api.get('/payments/summary')
    return response.data
}

export const getAdminSummary = async (): Promise<AdminSummary> => {
    const response = await api.get('/admin/summary')
    return response.data
}
