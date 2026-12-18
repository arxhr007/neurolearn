import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../../components/AppShell';
import Card from '../../components/Card';
import { api } from '../../api';
import { LEARNING_STYLES, NEURO_PROFILES, csvToList } from '../../constants';

export default function StudentCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ student_id: '', username: '', password: '', full_name: '', age: '', reading_age: '', learning_style: 'step-by-step', interests: '', neuro_profile: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const toggleProfile = (val) => {
    const arr = form.neuro_profile || [];
    set('neuro_profile', arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const res = await api.post('/api/teacher/students', {
        ...form,
        age: Number(form.age),
        reading_age: Number(form.reading_age),
        interests: csvToList(form.interests),
      });
      if (res?.student_id || res?.id) {
        navigate('/teacher/students');
      } else {
        setError('Failed to create student.');
      }
    } catch (err) {
      setError(err.mesbrand || 'Failed to create student.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Add Student">
      <div className="w-full">
        <Card title="New Student">
          {error && <p className="alert alert-error mb-4">{error}</p>}
          <form onSubmit={submit} className="flex flex-col gap-4">
            {[['Student ID', 'student_id', 'text', 's101'], ['Username', 'username', 'text', 'student2'], ['Password', 'password', 'password', ''], ['Full Name', 'full_name', 'text', '']].map(([label, key, type, ph]) => (
              <div key={key}>
                <label className="label">{label}</label>
                <input type={type} value={form[key]} onChange={e => set(key, e.target.value)} placeholder={ph} required={key !== 'full_name'}
                  className="input" />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-4">
              {[['Age', 'age'], ['Reading Age', 'reading_age']].map(([label, key]) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input type="number" value={form[key]} onChange={e => set(key, e.target.value)}
                    className="input" />
                </div>
              ))}
            </div>

            <div>
              <label className="label">Learning Style</label>
              <div className="flex flex-wrap gap-2">
                {LEARNING_STYLES.map(s => (
                  <button
                    key={s} type="button" onClick={() => set('learning_style', s)}
                    className={`chip ${form.learning_style === s ? 'chip-on' : ''}`}
                  >{s}</button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Neuro Profile</label>
              <div className="flex flex-wrap gap-2">
                {NEURO_PROFILES.map(p => (
                  <button
                    key={p} type="button" onClick={() => toggleProfile(p)}
                    className={`chip ${(form.neuro_profile || []).includes(p) ? 'chip-on' : ''}`}
                  >{p}</button>
                ))}
              </div>
              <p className="text-xs text-muted mt-1.5">Leave empty for a general profile.</p>
            </div>

            <div>
              <label className="label">Interests (comma separated)</label>
              <input
                type="text" value={form.interests} onChange={e => set('interests', e.target.value)}
                placeholder="football, animals, drawing"
                className="input"
              />
              <p className="text-xs text-muted mt-1.5">Used to personalise explanations and stories.</p>
            </div>

            <div className="flex gap-3 mt-2">
              <button type="submit" disabled={saving}
                className="btn btn-primary">
                {saving ? 'Creating…' : 'Create Student'}
              </button>
              <button type="button" onClick={() => navigate('/teacher/students')}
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
