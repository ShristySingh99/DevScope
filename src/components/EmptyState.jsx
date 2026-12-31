import { SearchX } from 'lucide-react';

export default function EmptyState({ title, message, action }) {
  return (
    <div className="empty-state">
      <SearchX size={22} aria-hidden="true" />
      <div>
        <h3>{title}</h3>
        <p>{message}</p>
        {action}
      </div>
    </div>
  );
}
