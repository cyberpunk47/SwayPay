import { Navigate, Outlet } from "react-router-dom"
import { useSelector } from "react-redux"

const PrivateLayout = () => {
    const {isAuthenticated} = useSelector((state : any) => state.auth);
    if(!isAuthenticated){
        return <Navigate to="/login" replace />
    }
  return (
    <div>
        <Outlet />
    </div>
  )
}

export default PrivateLayout