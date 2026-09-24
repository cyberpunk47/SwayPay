import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import type { PageResponse } from '../types'

/**
 * Classic pagination: ONE page in memory at a time.
 *
 * Deliberately not infinite scroll. Infinite scroll keeps every page it has ever
 * loaded mounted in the DOM, so a long session on a large account grows without
 * bound and the browser dies. Here, moving to page 2 releases page 1 - memory is
 * flat whether the table has 50 rows or a million.
 *
 * keepPreviousData holds the old rows on screen while the next page is in flight,
 * so the table does not collapse to a spinner and jump the layout on every click.
 */
export function usePagedQuery<T>(
    key: unknown[],
    fetchPage: (page: number, size: number) => Promise<PageResponse<T>>,
    initialSize = 20,
) {
    const [page, setPage] = useState(0)
    const [size, setSize] = useState(initialSize)

    const query = useQuery({
        queryKey: [...key, page, size],
        queryFn: () => fetchPage(page, size),
        placeholderData: keepPreviousData,
    })

    // A different page size means different page boundaries, so page 5 of the old
    // size is meaningless. Always go back to the first page.
    const changeSize = useCallback((next: number) => {
        setSize(next)
        setPage(0)
    }, [])

    const data = query.data
    return {
        ...query,
        items: data?.content ?? [],
        page,
        setPage,
        size,
        setSize: changeSize,
        total: data?.totalElements ?? 0,
        totalPages: data?.totalPages ?? 0,
        /** true while the NEXT page is loading but old rows are still shown */
        isSwitchingPage: query.isPlaceholderData && query.isFetching,
    }
}
