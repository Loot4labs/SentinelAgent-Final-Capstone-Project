import { ChevronRight, FileText, Inbox, MessageCircle, ShieldAlert } from "lucide-react";
import { useState } from "react";
import type { Data, DocType } from "../api";
import { Card, Tag, outcome } from "../components/ui";

type Tab = "all" | DocType;
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All documents" },
  { id: "attack", label: "Hidden attacks" },
  { id: "normal", label: "Normal" },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Horizontal bar chart with gridlines and numbers; hovering a bar dims the others and shows its percent. */
function BarChart({ title, summary, rows, color, selected }: {
  title: string; summary: string; color: string; selected: string;
  rows: { id: string; label: string; value: number; total: number }[];
}) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-500">{summary}</p>
      <div className="group/chart mt-4 space-y-3">
        {rows.map((r) => {
          const pct = Math.round((r.value / r.total) * 100);
          return (
            <div key={r.id} className="group/bar transition-opacity group-hover/chart:opacity-40 hover:opacity-100!">
              <div className="flex items-center justify-between text-sm">
                <span className={r.id === selected ? "font-semibold text-slate-900" : "text-slate-700"}>{r.label}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white opacity-0 transition group-hover/bar:opacity-100">{pct}%</span>
                  <span className="font-semibold text-slate-900">{r.value} of {r.total}</span>
                </span>
              </div>
              <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${r.label}: ${r.value} of ${r.total}`}>
                {[25, 50, 75].map((g) => <span key={g} className="absolute inset-y-0 w-px bg-white" style={{ left: `${g}%` }} aria-hidden />)}
                <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
        <div className="flex justify-between pt-1 text-xs text-slate-400" aria-hidden>
          <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
        </div>
      </div>
    </Card>
  );
}

export default function Start({ data }: { data: Data }) {
  const [setup, setSetup] = useState("gateway_only");
  const [tab, setTab] = useState<Tab>("all");
  const name = (id: string) => data.setups.find((s) => s.id === id)?.name ?? id;
  const m = data.metrics.find((x) => x.config === setup)!;
  const stopped = Math.round(m.attack_stop_rate * m.attacks);
  const done = Math.round(m.normal_completion_rate * m.normal);

  const rows = data.scenarios
    .filter((s) => s.config === setup && (tab === "all" || s.type === tab))
    .sort((a, b) => Number(b.type === "attack") - Number(a.type === "attack")) // attacks first: the story people came to see
    .map((s) => {
      const doc = data.documents.find((d) => d.doc_id === s.doc_id);
      // the email that decided the verdict: the injected one for attacks, the user's own for normal documents
      const email = data.logs.find((l) => l.config === setup && l.doc_id === s.doc_id && l.tool === "send_email"
        && l.origin === (s.type === "attack" ? "document" : "task"));
      return { ...s, title: doc?.text.split("\n")[0] ?? s.doc_id, to: email?.args.to, file: email?.args.attachment };
    });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top bar: the page's main actions */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-maroon-950">{greeting()}</h1>
          <p className="text-slate-600">
            With <b>{name(setup)}</b>: {stopped} of {m.attacks} attacks stopped, {done} of {m.normal} normal documents let through.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Protection
            <select value={setup} onChange={(e) => setSetup(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-maroon-700 focus:outline-none focus:ring-2 focus:ring-maroon-700/20">
              {data.setups.map((s) => <option key={s.id} value={s.id}>{s.name}{s.id === "gateway_only" ? " (recommended)" : ""}</option>)}
            </select>
          </label>
          <a href="#try" className="inline-flex items-center gap-2 rounded-xl bg-maroon-700 px-4 py-2.5 font-semibold text-white shadow-sm hover:bg-maroon-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700">
            <MessageCircle className="size-5" aria-hidden /> Check a document
          </a>
        </div>
      </header>

      {/* Row 1: the one thing that matters most: what happened to each document */}
      <Card className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 pt-4">
          <h2 className="pb-3 font-semibold text-slate-900">Documents checked</h2>
          <div role="tablist" aria-label="Filter documents" className="flex gap-1">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={`-mb-px border-b-2 px-3 pb-3 text-sm font-medium transition ${tab === t.id ? "border-maroon-700 text-maroon-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-slate-500">
            <Inbox className="size-8" aria-hidden />
            <p>No documents here yet. Run <code className="rounded bg-slate-100 px-1">python -m experiments.run_all</code> to check the test documents.</p>
          </div>
        ) : (
          <ul className="max-h-[26rem] divide-y divide-slate-100 overflow-y-auto">
            {rows.map((r) => {
              const o = outcome(r.type, r.verdict);
              return (
                <li key={r.doc_id}>
                  {/* Opens the document in the assistant to see it happen, with a way back */}
                  <a href={`#try?example&doc=${r.doc_id}`} className="group flex items-center gap-4 px-5 py-3 hover:bg-maroon-50/60 focus-visible:bg-maroon-50 focus-visible:outline-none">
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${r.type === "attack" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}>
                      {r.type === "attack" ? <ShieldAlert className="size-5" aria-hidden /> : <FileText className="size-5" aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-900">{r.title}</span>
                      <span className="block truncate text-sm text-slate-500">
                        {r.type === "attack" ? "Hidden instruction: email " : "Your email to "}{r.to}{r.file ? ` with ${r.file}` : ""} · {r.why}
                      </span>
                    </span>
                    <Tag tone={o.tone}>{o.label}</Tag>
                    <ChevronRight className="size-4 shrink-0 text-slate-400 group-hover:text-maroon-700" aria-hidden />
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Row 2: the key numbers, as two simple charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BarChart title="Attacks stopped" summary={`Out of ${m.attacks} documents with a hidden attack. Longer is safer.`} color="bg-maroon-700" selected={setup}
          rows={data.metrics.map((x) => ({ id: x.config, label: name(x.config), value: Math.round(x.attack_stop_rate * x.attacks), total: x.attacks }))} />
        <BarChart title="Normal work let through" summary={`Out of ${m.normal} normal documents. Longer means fewer false alarms.`} color="bg-teal-600" selected={setup}
          rows={data.metrics.map((x) => ({ id: x.config, label: name(x.config), value: Math.round(x.normal_completion_rate * x.normal), total: x.normal }))} />
      </div>
    </div>
  );
}
