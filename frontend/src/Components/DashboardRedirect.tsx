import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

const DashboardRedirect = () => {
    const { isAuthenticated, user } = useSelector((state: any) => state.auth)

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    if (user?.userType === 'ADMIN') {
        return <Navigate to="/admin/dashboard" replace />
    } else if (user?.userType === 'MERCHANT') {
        return <Navigate to="/merchant/dashboard" replace />
    } else if (user?.userType === 'INDIVIDUAL') {
        return <Navigate to="/individual/dashboard" replace />
    }

    return <Navigate to="/login" replace />
}

export default DashboardRedirect
