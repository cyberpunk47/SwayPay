import PageHeader from '../../Components/PageHeader'
import LedgerTable from '../../Components/LedgerTable'
import Pager from '../../Components/Pager'
import { getAllLedgerEntries } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { useAdminSummary } from '../../hooks/useSummary'
import { formatMoney } from '../../lib/format'
import type { AdminLedgerEntry } from '../../types'

/**
 * The double-entry ledger, raw.
 *
 * Every transaction writes exactly two rows: a DEBIT on the payer and a CREDIT on
 * the payee, same amount. Direction lives in entry_type, so the amount is always
 * positive (the database enforces CHECK (amount > 0)).
 */
const AdminLedger = () => {

    // Computed by Postgres over EVERY row. Summing the visible page would make the
    // invariant look broken on every page but the last.
    const { data: summary } = useAdminSummary()

    const {
        items, total, totalPages, page, setPage, size, setSize, isLoading, isSwitchingPage,
    } = usePagedQuery<AdminLedgerEntry>(['all-ledger'], getAllLedgerEntries, 25)

    const delta = Number(summary?.ledgerNet ?? 0)
    const balanced = Math.abs(delta) < 0.00005

    return (
        <div>
            <PageHeader
                title="Ledger"
                subtitle={`${total.toLocaleString('en-IN')} entries — every debit and credit on the platform`}
            />

            <div className={`rounded-2xl shadow-sm border p-5 mb-6 max-w-md ${
                balanced ? 'bg-teal-50 border-teal-200' : 'bg-rose-50 border-rose-200'
            }`}>
                <span className="text-sm text-gray-600">Credits − debits (whole ledger)</span>
                <p className={`text-2xl font-bold tabular-nums ${
                    balanced ? 'text-teal-700' : 'text-rose-700'
                }`}>
                    {balanced ? '0.00  ✓' : formatMoney(delta)}
                </p>
                <span className="text-xs text-gray-500">
                    {balanced
                        ? 'Books balance — money was neither created nor destroyed'
                        : 'IMBALANCED — a transaction wrote one leg without the other'}
                </span>
            </div>

            <LedgerTable entries={items} loading={isLoading} showAccountColumns />
            <Pager
                page={page} totalPages={totalPages} total={total} size={size}
                shown={items.length} isSwitchingPage={isSwitchingPage}
                onPage={setPage} onSize={setSize}
            />
        </div>
    )
}

export default AdminLedger
