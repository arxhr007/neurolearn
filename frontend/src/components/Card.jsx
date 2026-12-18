export default function Card({ title, children, className = '', action }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="m-0 text-[15px] font-medium text-ink">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricCard({ label, value }) {
  return (
    <div className="card p-5">
      <p className="m-0 text-[13px] text-muted">{label}</p>
      <p className="m-0 mt-2 text-3xl font-light text-ink">{value ?? '—'}</p>
    </div>
  );
}
