import { useState, useMemo, useEffect } from 'react';

export interface UsePaginationOptions {
    initialPage?: number;
    initialPageSize?: number;
    resetDependencies?: any[];
}

export function usePagination<T>(items: T[], options: UsePaginationOptions | number = {}) {
    const opts = typeof options === 'number' ? { initialPageSize: options } : options;
    const { initialPage = 1, initialPageSize = 10, resetDependencies = [] } = opts;

    const [currentPage, setCurrentPage] = useState<number>(initialPage);
    const [pageSize, setPageSize] = useState<number>(initialPageSize);

    // Reset to page 1 whenever filters or search terms change
    useEffect(() => {
        setCurrentPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, resetDependencies);

    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    // Ensure currentPage does not exceed totalPages when items list shrinks
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return items.slice(start, start + pageSize);
    }, [items, currentPage, pageSize]);

    return {
        paginatedItems,
        currentPage,
        setCurrentPage,
        pageSize,
        setPageSize,
        totalItems,
        totalPages,
    };
}
