import { pageCount } from "../utils";

export default function Pager({ total, page, per, noun, onPage }) {
  const pages = pageCount(total, per);
  const from = (page - 1) * per;
  const shown = Math.max(0, Math.min(per, total - from));

  return (
    <div className="pager">
      <span>{total ? `Showing ${from + 1}-${from + shown} of ${total} ${noun}` : `Showing 0 ${noun}`}</span>
      {pages > 1 && (
        <div className="pg">
          <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} className={i + 1 === page ? "on" : ""} onClick={() => onPage(i + 1)}>{i + 1}</button>
          ))}
          <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}