export default function StatusBadge({ status }) {
  const normalized = (status || '').toLowerCase();
  return <span className={`collar-tag tag-${normalized}`}>{status}</span>;
}
