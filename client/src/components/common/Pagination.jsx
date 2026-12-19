export default function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;
  const btn = 'px-3 py-1.5 text-xs rounded-md border border-line bg-panel hover:bg-line disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-line text-xs text-slate-400">
      <span>{total} results</span>
      <div className="flex items-center gap-2">
        <button className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span>Page {page} of {pages}</span>
        <button className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}
