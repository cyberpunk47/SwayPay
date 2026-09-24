import { useQuery } from '@tanstack/react-query'
import { getProfile } from '../api/authApi'
import type { User } from '../types'

/**
 * The signed-in user's live profile. Redux holds what was returned at login, but
 * the balance changes with every payment, so the balance shown anywhere must come
 * from here and not from the login snapshot.
 */
export const useProfile = () =>
    useQuery<User>({
        queryKey: ['profile'],
        queryFn: getProfile,
        staleTime: 10_000,
    })
