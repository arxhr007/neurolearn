import { useState, useEffect } from 'react';
import AppShell from '../../components/AppShell';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';
import { LEARNING_STYLES as STYLES, NEURO_PROFILES as PROFILES } from '../../constants';

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const canEdit = ['parent', 'teacher', 'admin'].includes(user?.role);

  useEffect(() => {
    if (!user?.student_id) return;
    api.get(`/api/students/${user.student_id}`)
      .then(d => setForm(d || {}))
      .catch(() => setForm({}))
      .finally(() => setLoading(false));
  }, [user]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const toggleArr = (k, val) => {
    const arr = Array.isArray(form[k]) ? form[k] : [];
    set(k, arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]);
  };

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      const res = await api.put(`/api/students/${user.student_id}`, form);
      setMsg(res?.student_id ? 'Saved successfully.' : 'Saved successfully.');
    } catch (err) {
      setMsg(err.mesbrand || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div key={key}>
      <label className="label">{label}</label>
      <input
        type={type} value={form[key] || ''} onChange={e => set(key, type === 'number' ? Number(e.target.value) : e.target.value)}
        placeholder={placeholder}
        readOnly={!canEdit}
        className="input"
      />
    </div>
  );

  if (loading) return <AppShell title="Profile"><p className="text-muted text-sm">Loading…</p></AppShell>;

  return (
    <AppShell title="Profile">
      <div className="flex flex-col gap-6 w-full">
        {msg && <p className="alert alert-info">{msg}</p>}

        <Card title="Basic Info">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('Full Name', 'full_name', 'text', 'Your name')}
            {field('Age', 'age', 'number', '10')}
            {field('Reading Age', 'reading_age', 'number', '10')}
          </div>
        </Card>

        <Card title="Learning Style">
          <div className="flex flex-wrap gap-2">
            {STYLES.map(s => (
              <button key={s} type="button" disabled={!canEdit} onClick={() => set('learning_style', s)}
                className={`chip ${form.learning_style === s ? 'chip-on' : ''}`}>
                {s}
              </button>
            ))}
          </div>
        </Card>

        <Card title="Neuro Profile">
          <div className="flex flex-wrap gap-2">
            {PROFILES.map(p => {
              const arr = Array.isArray(form.neuro_profile) ? form.neuro_profile : [];
              return (
                <button key={p} type="button" disabled={!canEdit} onClick={() => toggleArr('neuro_profile', p)}
                  className={`chip ${arr.includes(p) ? 'chip-on' : ''}`}>
                  {p}
                </button>
              );
            })}
          </div>
        </Card>

        <Card title="Personal Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("Father's Name", 'father_name')}
            {field("Mother's Name", 'mother_name')}
            {field("Grandfather's Name", 'grandfather_name')}
            {field("Grandmother's Name", 'grandmother_name')}
            {field('Favorite Color', 'favorite_color')}
            {field("Teacher's Name", 'teacher_name')}
            {field('Place', 'place')}
            {field('Friends', 'friends', 'text', 'comma separated')}
            {field('Favorite Food', 'favorite_food')}
            {field('Favorite Animal', 'favorite_animal')}
            {field('Favorite Interest', 'favorite_interest')}
          </div>
        </Card>

        {canEdit && <div className="flex gap-3">
          <button onClick={save} disabled={saving}
            className="btn btn-primary">
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
        </div>}

        {!canEdit && <p className="text-xs text-muted">Only a teacher or parent can edit this profile.</p>}
      </div>
    </AppShell>
  );
}
