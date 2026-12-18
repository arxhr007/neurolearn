import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../../components/AppShell';
import Card from '../../components/Card';
import { api } from '../../api';

export default function TeacherCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '', full_name: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const res = await api.post('/api/admin/teachers', form);
      if (res?.id || res?.username) {
        navigate('/admin/teachers');
      } else {
        setError('Failed to create teacher.');
      }
    } catch (err) {
      setError(err.mesbrand || 'Failed to create teacher.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Add Teacher">
      <div className="w-full">
        <Card title="New Teacher">
          {error && <p className="alert alert-error mb-4">{error}</p>}
          <form onSubmit={submit} className="flex flex-col gap-4">
            {[['Username', 'username', 'text'], ['Password', 'password', 'password'], ['Full Name', 'full_name', 'text']].map(([label, key, type]) => (
              <div key={key}>
                <label className="label">{label}</label>
                <input type={type} value={form[key]} onChange={e => set(key, e.target.value)} required={key !== 'full_name'}
                  className="input" />
              </div>
            ))}
            <div className="flex gap-3 mt-2">
              <button type="submit" disabled={saving}
                className="btn btn-primary">
                {saving ? 'Creating…' : 'Create Teacher'}
              </button>
              <button type="button" onClick={() => navigate('/admin/teachers')}
                className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
