import { Outlet } from 'react-router-dom';
import { BrandLogo } from '../components/common';
import { BRAND } from '../utils';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-workspace">
      <header className="border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <BrandLogo variant="light" showTagline />
          <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 sm:inline-block">
            {BRAND.organization}
          </span>
        </div>
      </header>

      <main className="flex-1 px-4 py-8 sm:px-6 lg:py-10">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-3.5 text-center text-xs text-slate-500">
        {BRAND.appName} · {BRAND.description} · {BRAND.organization}
      </footer>
    </div>
  );
}
