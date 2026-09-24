import PageHeader from '../../Components/PageHeader'
import LedgerTable from '../../Components/LedgerTable'
import Pager from '../../Components/Pager'
import { getMyLedger } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { useMySummary } from '../../hooks/useSummary'
import { formatMoney } from '../../lib/format'
import type { LedgerEntry } from '../../types'

/**
 * The merchant's statement: raw ledger legs rather than transactions. Every entry
 * here is one half of a balanced pair, which is what makes the account auditable.
 */
const MerchantInvoices = () => {

    const { data: summary } = useMySummary()

    const {
        items, total, totalPages, page, setPage, size, setSize, isLoading, isSwitchingPage,
    } = usePagedQuery<LedgerEntry>(['my-ledger'], getMyLedger)

    return (
        <div>
            <PageHeader
                title="Statement"
                subtitle="Every credit and debit posted against your account"
            />

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6 max-w-sm">
                <span className="text-sm text-gray-500">Current balance</span>
                <p className="text-2xl font-bold text-gray-800 tabular-nums">
                    {formatMoney(summary?.balance)}
                </p>
                <span className="text-xs text-gray-400">
                    {total.toLocaleString('en-IN')} ledger entries
                </span>
            </div>

            <LedgerTable entries={items} loading={isLoading} emptyMessage="No entries yet" />
            <Pager
                page={page} totalPages={totalPages} total={total} size={size}
                shown={items.length} isSwitchingPage={isSwitchingPage}
                onPage={setPage} onSize={setSize}
            />
        </div>
    )
}

export default MerchantInvoices
