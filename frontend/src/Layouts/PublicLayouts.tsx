import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom"

const PublicLayout = () => {
    const { isAuthenticated } = useSelector((state: any) => state.auth);

    // If already logged in, redirect away from auth forms to the dashboard
    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }
    return (
        <div>
            <Outlet />
        </div>
    )
}

export default PublicLayout;