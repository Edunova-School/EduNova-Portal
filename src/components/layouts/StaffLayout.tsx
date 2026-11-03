import { Outlet } from "react-router-dom";
import StaffHeader from "../staffs/StaffHeader";
import StaffSidebar from "../staffs/StaffSidebar";
import SessionActivity from "../SessionActivity";

const StaffLayout = () => {
  return (
    <div className="overflow-hidden bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 overflow-hidden lg:block">
            <StaffSidebar />
          </aside>

      <div className="lg:ml-64">
        <StaffHeader />

        <main className="p-4 md:p-6">
            <SessionActivity />
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default StaffLayout;