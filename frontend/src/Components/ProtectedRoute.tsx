import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

interface ProtectedRouteProps {
    allowedRoles?: string[]
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
    const { isAuthenticated, user } = useSelector((state: any) => state.auth)

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    if (allowedRoles && allowedRoles.length > 0) {
        const userRole = user?.userType

        if (!userRole || !allowedRoles.includes(userRole)) {
            // User does not have permission for this route, redirect to their role-specific dashboard
            if (userRole === 'ADMIN') {
                return <Navigate to="/admin/dashboard" replace />
            } else if (userRole === 'MERCHANT') {
                return <Navigate to="/merchant/dashboard" replace />
            } else if (userRole === 'INDIVIDUAL') {
                return <Navigate to="/individual/dashboard" replace />
            }
            return <Navigate to="/login" replace />
        }
    }

    return <Outlet />
}

export default ProtectedRoute
