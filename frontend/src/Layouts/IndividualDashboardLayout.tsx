import { Outlet } from 'react-router-dom'
import Sidebar from '../Pages/Individual/Sidebar'
import Navbar from '../Components/Navbar'


const IndividualDashboardLayout = () => {

    return (
        <div className="flex min-h-screen bg-gray-50">

            <Sidebar />

            <div className="flex-1 flex flex-col min-w-0">

                <Navbar />

                <main className="
                    flex-1
                    p-6
                    overflow-y-auto
                ">
                    <Outlet />
                </main>

            </div>

        </div>
    )
}

export default IndividualDashboardLayout