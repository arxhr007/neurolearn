import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV = {
  student: [
    { to: '/student/chat', label: 'Chat' },
    { to: '/student/chapter', label: 'Chapter' },
    { to: '/student/goals', label: 'Goals' },
  ],
  teacher: [
    { to: '/teacher/dashboard', label: 'Dashboard' },
    { to: '/teacher/students', label: 'Students' },
    { to: '/teacher/goals', label: 'Goals' },
    { to: '/teacher/analytics', label: 'Analytics' },
  ],
  parent: [
    { to: '/parent/profile', label: 'Student Profile' },
    { to: '/parent/memories', label: 'Memories' },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/teachers', label: 'Teachers' },
    { to: '/admin/analytics', label: 'Analytics' },
    { to: '/admin/settings', label: 'Settings' },
  ],
};

export default function Navbar({ onToggleHistory }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = NAV[user?.role] || [];
  const initials = (user?.name || user?.email || '?').slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 px-5 sm:flex-nowrap">
        <span className="shrink-0 rounded-full bg-ink px-3.5 py-1.5">
          <img src="/logo-red.png" alt="NeuroLearn" className="h-5 object-contain" />
        </span>

        <nav className="scrollbar-none order-last flex w-full gap-6 overflow-x-auto sm:order-none sm:w-auto">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `-mb-px shrink-0 whitespace-nowrap border-b-2 py-3 text-sm transition-colors sm:py-[18px] ${
                  isActive
                    ? 'border-accent font-semibold text-ink'
                    : 'border-transparent text-muted hover:text-accent'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-4 py-3">
          {user?.role === 'student' && (
            <button onClick={onToggleHistory} className="text-sm text-muted hover:text-ink">
              History
            </button>
          )}
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-canvas">
            {initials}
          </span>
          <button onClick={handleLogout} className="rounded-full border border-line px-4 py-1.5 text-sm text-muted transition-colors hover:border-ink hover:text-ink">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
