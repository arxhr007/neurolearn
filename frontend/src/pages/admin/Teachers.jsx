import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../../components/AppShell';
import Card from '../../components/Card';
import { api } from '../../api';

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/admin/teachers')
      .then(d => setTeachers(d?.teachers || []))
      .catch(() => setTeachers([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell title="Teachers">
      <Card title={`Teachers (${teachers.length})`} action={
        <Link to="/admin/teachers/new" className="btn btn-primary">+ Add Teacher</Link>
      }>
        {loading ? <p className="text-sm text-muted">Loading…</p> : teachers.length === 0 ? (
          <p className="text-sm text-muted">No teachers yet.</p>
        ) : (
          <div>
            <div className="grid grid-cols-3 gap-4 th-row">
              <span>Username</span><span>Students</span><span>Status</span>
            </div>
            {teachers.map(t => (
              <div key={t.id} className="grid grid-cols-3 gap-4 px-2 py-3 border-b border-line last:border-0 text-sm">
                <span className="text-ink font-medium">{t.username}</span>
                <span>{t.student_count ?? 0}</span>
                <span className={`text-xs font-medium ${t.is_active ? 'text-brand-dark' : 'text-muted'}`}>{t.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
