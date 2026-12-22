import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const AdminApp = lazy(() =>
  import('./admin/AdminApp.tsx').then((m) => ({ default: m.AdminApp })),
);

const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

createRoot(document.getElementById('root')!).render(
  isAdminRoute ? (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading Admin Control Center...
        </div>
      }
    >
      <AdminApp />
    </Suspense>
  ) : (
    <App />
  ),
);
