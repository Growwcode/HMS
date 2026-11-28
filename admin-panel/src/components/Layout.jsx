import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  UtensilsCrossed,
  QrCode,
  Users,
  Gift,
  Settings,
  LogOut,
  Menu,
  X,
  Tag,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Reports & Overview', icon: BarChart3 },
  { to: '/menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { to: '/deals', label: 'Deals & Offers', icon: Tag },
  { to: '/tables', label: 'Tables & QR Codes', icon: QrCode },
  { to: '/staff', label: 'Staff & Roles', icon: Users },
  { to: '/engagement', label: 'Rewards & Games', icon: Gift },
  { to: '/settings', label: 'Settings & Plan', icon: Settings },
];

export default function Layout() {
  const { user, restaurant, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transform transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="min-w-0">
            <span className="text-lg font-bold text-slate-900 truncate block">
              {restaurant?.name || 'Restaurant Admin'}
            </span>
            <p className="text-xs text-orange-600 font-medium capitalize">{user?.role} Panel</p>
          </div>
          <button className="lg:hidden text-slate-400" onClick={() => setMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-orange-50 text-orange-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100 bg-white">
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-white border-b border-slate-200 px-6 py-3.5 lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-slate-900 truncate">
            {restaurant?.name || 'Restaurant Admin'}
          </span>
          <div className="w-8" />
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
