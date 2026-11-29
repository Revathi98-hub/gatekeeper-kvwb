import { Outlet } from 'react-router-dom';
import { MobileNavDrawer, Sidebar, Topbar } from '../components/navigation';

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-workspace text-slate-900">
      <Sidebar />
      <MobileNavDrawer />

      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <Topbar />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
