import { Outlet } from "react-router-dom";
import Sidebar from "../components/sidebar/Sidebar";

export default function MainLayout() {
  return (
    <div className="flex min-h-screen bg-[#FBF9F9]">
      <Sidebar />
      <main className="min-w-0 flex-1 px-6 py-8 lg:px-12">
        <Outlet />
      </main>
    </div>
  );
}
