export default function StatCard({ label, value, note }) {
  return (
    <div className="stat-item">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {note && <p>{note}</p>}
    </div>
  );
}
