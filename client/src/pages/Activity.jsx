import { useEffect, useState } from "react";
import { db } from "../api";
import { useApp } from "../context/AppContext";
import { IC } from "../components/Icons";
import Skeleton from "../components/Skeleton";
import Pager from "../components/Pager";
import Who from "../components/Who";
import { LOG_PER_PAGE, pageCount, when } from "../utils";

const kindOf = (a) =>
  a.activity.startsWith("+") ? "in" : a.activity.startsWith("-") ? "out" : /^(Archived|Restored|Deleted)/.test(a.activity) ? "arch" : "edit";
const KIND = { in: ["Stock in", "ok"], out: ["Stock out", "warn"], arch: ["Archive", "mute"], edit: ["Edit", "mute"] };
const TYPES = [["", "All activity"], ["in", "Stock in"], ["out", "Stock out"], ["arch", "Archive and restore"], ["edit", "Edits"]];

export default function Activity() {
  const { toast } = useApp();
  const [all, setAll] = useState(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    db.getActivities(500).then(setAll).catch((ex) => toast(ex.message));
  }, []);

  if (!all) return <Skeleton />;

  const ql = q.trim().toLowerCase();
  const list = all.filter(
    (a) => (!type || kindOf(a) === type) && (!ql || `${a.product} ${a.activity} ${a.by} ${a.byEmail || ""}`.toLowerCase().includes(ql))
  );
  const curPage = Math.min(page, pageCount(list.length, LOG_PER_PAGE));
  const from = (curPage - 1) * LOG_PER_PAGE;
  const rows = list.slice(from, from + LOG_PER_PAGE);

  return (
    <>
      <div className="crumb">Inventory</div>
      <h1>Activity log</h1>
      <p className="lead">Every change made to your products and stocks.</p>

      <div className="tools">
        <div className="sbox">
          {IC.search}
          <input className="search" placeholder="Search product, activity or name" aria-label="Search activity" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select className="sel" aria-label="Filter by type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
          {TYPES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
      </div>

      <div className="box">
        <table>
          <thead>
            <tr><th>Product</th><th>Type</th><th>Activity</th><th>Changed by</th><th>When</th></tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((a, i) => {
                const [n, c] = KIND[kindOf(a)];
                return (
                  <tr key={i}>
                    <td>{a.product}</td>
                    <td><span className={"badge " + c} style={{ margin: 0 }}>{n}</span></td>
                    <td>{a.activity}</td>
                    <td><Who a={a} /></td>
                    <td>{when(a.at)}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="5" className="empty">{ql || type ? "No activity matches your filters." : "No activity yet."}</td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager total={list.length} page={curPage} per={LOG_PER_PAGE} noun="activities" onPage={setPage} />
      </div>
    </>
  );
}