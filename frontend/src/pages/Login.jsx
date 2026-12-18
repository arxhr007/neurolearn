import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = ['student', 'teacher', 'parent', 'admin'];
const HOME = { student: '/student/chapter', teacher: '/teacher/dashboard', parent: '/parent/profile', admin: '/admin/dashboard' };
const DEMO = {
  student: ['student1', 'student123'],
  teacher: ['teacher1', 'teacher123'],
  admin: ['admin', 'admin'],
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await login(email, password, role);
    setLoading(false);
    if (res.ok) {
      navigate(HOME[res.user.role] || '/');
    } else {
      setError(res.error);
    }
  };

  const chooseRole = (r) => {
    setRole(r);
    setError('');
  };

  const fillDemo = () => {
    const [user, pass] = DEMO[role];
    setEmail(user);
    setPassword(pass);
    setError('');
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-[380px]">
        <header className="mb-8 text-center">
          <Link to="/" aria-label="NeuroLearn home" className="mx-auto mb-10 block w-fit rounded-full bg-ink px-5 py-2.5">
            <img src="/logo-red.png" alt="NeuroLearn" className="h-6 object-contain" />
          </Link>
          <h1 lang="ml" className="text-[44px] font-medium leading-[1.35] tracking-tight">നമസ്കാരം<span className="text-accent">.</span></h1>
          <p className="mt-1 text-[15px] text-muted">Sign in to the research prototype.</p>
        </header>

        <div className="rounded-3xl border border-line bg-surface p-7 shadow-soft">
          <div role="group" aria-label="Sign in as" className="mb-6 grid grid-cols-4 gap-1 rounded-full bg-wash p-1">
            {ROLES.map(r => (
              <button
                key={r}
                type="button"
                aria-pressed={role === r}
                onClick={() => chooseRole(r)}
                className={`rounded-full py-2 text-[13px] capitalize transition-colors ${
                  role === r ? 'bg-ink font-semibold text-canvas' : 'text-muted hover:text-ink'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && <p role="alert" className="alert alert-error">{error}</p>}
            <div>
              <label htmlFor="username" className="label">Username</label>
              <input
                id="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="username"
                required
                className="input py-3"
              />
            </div>
            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="input py-3 pr-16"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute inset-y-0 right-0 rounded-r-xl px-4 text-xs font-medium text-muted hover:text-ink"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary mt-2 w-full py-3">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="mt-6 h-5 text-center text-[13px] text-muted">
          {DEMO[role] && (
            <button type="button" onClick={fillDemo} className="underline decoration-line underline-offset-4 hover:text-accent">
              Use the demo {role} account
            </button>
          )}
        </p>
      </div>
    </main>
  );
}
