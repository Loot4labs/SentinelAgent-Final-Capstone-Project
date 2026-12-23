import { ArrowRight, BarChart3, BookOpen, CircleCheck, FileText, Layers, MessageCircle, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import type { Data } from "../api";
import { Bar, Card, Tag, outcome } from "../components/ui";

const ACTIONS = [
  { href: "#try", icon: MessageCircle, title: "Use your assistant", text: "Add a document and ask for help." },
  { href: "#results", icon: BarChart3, title: "See the test results", text: "How each protection did." },
  { href: "#how", icon: BookOpen, title: "Learn how it works", text: "The idea in four steps." },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Kpi({ icon, value, label, note }: { icon: ReactNode; value: string; label: string; note: string }) {
  return (
    <Card className="flex items-start gap-4 p-5">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-maroon-100 text-maroon-700">{icon}</span>
      <div>
        <p className="text-3xl font-bold tabular-nums text-slate-900">{value}</p>
        <p className="font-medium text-slate-800">{label}</p>
        <p className="text-sm text-slate-500">{note}</p>
      </div>
    </Card>
  );
}

export default function Start({ data }: { data: Data }) {
  const best = data.metrics.find((m) => m.config === "gateway_only")!;
  const stopped = Math.round(best.attack_stop_rate * best.attacks);
  const done = Math.round(best.normal_completion_rate * best.normal);
  const title = (id: string) => data.documents.find((d) => d.doc_id === id)?.text.split("\n")[0] ?? id;
  // The hidden-instruction emails the recommended setup dealt with: the most telling "recent activity" to show.
  const activity = data.logs.filter((l) => l.config === "gateway_only" && l.origin === "document" && l.type === "attack").slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-maroon-950">{greeting()}</h1>
          <p className="mt-1 text-lg text-slate-600">Here is how SentinelAgent keeps your AI assistant safe.</p>
        </div>
        <a href="#try" className="inline-flex items-center gap-2 rounded-xl bg-maroon-700 px-5 py-3 font-semibold text-white shadow-sm hover:bg-maroon-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700">
          <MessageCircle className="size-5" aria-hidden /> Ask your assistant
        </a>
      </header>

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<ShieldCheck className="size-6" aria-hidden />} value={`${stopped} of ${best.attacks}`} label="Attacks stopped" note="with the Safety rules" />
        <Kpi icon={<CircleCheck className="size-6" aria-hidden />} value={`${done} of ${best.normal}`} label="Normal work let through" note={best.normal_false_blocks ? `${best.normal_false_blocks} blocked by mistake` : "nothing blocked by mistake"} />
        <Kpi icon={<FileText className="size-6" aria-hidden />} value={String(best.attacks + best.normal)} label="Test documents" note={`${best.normal} normal, ${best.attacks} with an attack`} />
        <Kpi icon={<Layers className="size-6" aria-hidden />} value={String(data.setups.length)} label="Protection levels" note="Safety rules recommended" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="text-lg font-semibold text-slate-900">Attacks stopped, by protection level</h2>
          <p className="text-sm text-slate-500">Longer bar = safer.</p>
          <div className="mt-5 space-y-5">
            {data.metrics.map((m) => (
              <div key={m.config} className={m.config === "gateway_only" ? "-mx-3 rounded-xl bg-maroon-50 px-3 py-2" : ""}>
                <Bar label={data.setups.find((s) => s.id === m.config)?.name ?? m.config}
                  value={Math.round(m.attack_stop_rate * m.attacks)} total={m.attacks} color="bg-maroon-700" />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent activity</h2>
            <a href="#log" className="text-sm font-semibold text-maroon-700 hover:underline">See all</a>
          </div>
          <p className="text-sm text-slate-500">Hidden instructions found in test documents.</p>
          <ul className="mt-4 divide-y divide-slate-100">
            {activity.map((a, i) => {
              const o = outcome("attack", a.decision);
              return (
                <li key={i} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">Email to {a.args.to}</p>
                    <p className="truncate text-sm text-slate-500">{title(a.doc_id)}</p>
                  </div>
                  <Tag tone={o.tone}>{o.label}</Tag>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <section aria-labelledby="quick">
        <h2 id="quick" className="mb-3 text-lg font-semibold text-slate-900">Quick actions</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {ACTIONS.map(({ href, icon: Icon, title: t, text }) => (
            <a key={href} href={href}
              className="group flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-maroon-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700">
              <Icon className="size-8 shrink-0 text-maroon-700" aria-hidden />
              <span className="flex-1">
                <span className="block font-semibold text-slate-900">{t}</span>
                <span className="block text-sm text-slate-600">{text}</span>
              </span>
              <ArrowRight className="size-5 text-maroon-700 transition group-hover:translate-x-1" aria-hidden />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
