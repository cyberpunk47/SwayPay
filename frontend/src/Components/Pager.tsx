import { Loader, Pagination, Select } from '@mantine/core'

interface PagerProps {
    page: number            // 0-based, as the API uses
    totalPages: number
    total: number
    size: number
    shown: number
    isSwitchingPage?: boolean
    onPage: (page: number) => void
    onSize: (size: number) => void
}

/**
 * Mantine's Pagination is 1-based; the API is 0-based. The conversion lives here
 * and nowhere else, so no page component has to remember it.
 */
const Pager = ({
    page, totalPages, total, size, shown, isSwitchingPage, onPage, onSize,
}: PagerProps) => {

    if (total === 0) return null

    const first = page * size + 1
    const last = page * size + shown

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">

            <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 tabular-nums whitespace-nowrap">
                    Showing <strong className="text-gray-700">{first}–{last}</strong> of{' '}
                    <strong className="text-gray-700">{total.toLocaleString('en-IN')}</strong>
                </span>
                {isSwitchingPage && <Loader color="teal" size="xs" />}
            </div>

            <div className="flex items-center gap-3">
                <Select
                    aria-label="Rows per page"
                    value={String(size)}
                    onChange={(v) => onSize(Number(v))}
                    data={['10', '20', '50', '100']}
                    size="xs"
                    radius="md"
                    w={90}
                    allowDeselect={false}
                />

                <Pagination
                    value={page + 1}
                    onChange={(p) => onPage(p - 1)}
                    total={totalPages}
                    color="teal"
                    radius="md"
                    size="sm"
                    withEdges
                    siblings={1}
                />
            </div>
        </div>
    )
}

export default Pager
