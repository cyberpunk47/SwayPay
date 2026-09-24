/**
 * Money arrives from the API as a string (the backend sets
 * write-bigdecimal-as-plain so 100.00 never becomes 1E+2). Parse it only at the
 * moment of display - never do arithmetic on it in the browser.
 */
export const formatMoney = (value: string | number | null | undefined): string => {
    if (value === null || value === undefined) return '—'
    const n = typeof value === 'string' ? Number(value) : value
    if (Number.isNaN(n)) return '—'
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(n)
}

export const formatDateTime = (value: string | null | undefined): string => {
    if (!value) return '—'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '—'
    return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d)
}

export const shortId = (id: string | null | undefined): string =>
    id ? `${id.slice(0, 8)}…` : '—'

/** Turns an axios error into the backend's ErrorResponseDTO message. */
export const apiErrorMessage = (error: any, fallback = 'Something went wrong'): string =>
    error?.response?.data?.message ?? error?.message ?? fallback
