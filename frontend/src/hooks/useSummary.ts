import { useQuery } from '@tanstack/react-query'
import { getAdminSummary, getMySummary } from '../api/paymentApi'
import type { AdminSummary, UserSummary } from '../types'

export const useMySummary = () =>
    useQuery<UserSummary>({ queryKey: ['my-summary'], queryFn: getMySummary, staleTime: 10_000 })

export const useAdminSummary = () =>
    useQuery<AdminSummary>({ queryKey: ['admin-summary'], queryFn: getAdminSummary, staleTime: 10_000 })
