import { Outlet } from "react-router-dom";
import Header from "../header";
import Sidebar from "../sidebar";
import SessionActivity from "../SessionActivity";

const StudentLayout = () => {
  return (
    <div className="min-h-screen overflow-hidden bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 overflow-hidden lg:block">
        <Sidebar/>
      </aside>

      <div className="lg:ml-64">
        <Header />

        <main className="p-4 md:p-6">
          <SessionActivity />
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;