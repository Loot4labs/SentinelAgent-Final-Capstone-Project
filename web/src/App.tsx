import { BarChart3, BookOpen, ChevronsUpDown, Home, Info, LoaderCircle, Menu, MessageCircle, ScrollText, ShieldCheck, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { loadData, type Data } from "./api";
import Intro from "./components/Intro";
import { ToastProvider } from "./components/toast";
import HowItWorks from "./pages/HowItWorks";
import Log from "./pages/Log";
import Results from "./pages/Results";
import Start from "./pages/Start";
import Try from "./pages/Try";

// Links grouped by what belongs together; help sits at the bottom because it is rarely needed.
const GROUPS = [
  { label: "Workspace", items: [
    { id: "start", label: "Overview", icon: Home, Page: Start },
    { id: "try", label: "Your assistant", icon: MessageCircle, Page: Try },
  ] },
  { label: "Reports", items: [
    { id: "results", label: "Test results", icon: BarChart3, Page: Results },
    { id: "log", label: "Activity log", icon: ScrollText, Page: Log },
  ] },
];
const HELP = { id: "how", label: "How it works", icon: BookOpen, Page: HowItWorks };
const PAGES = [...GROUPS.flatMap((g) => g.items), HELP];

// Hash routing (#try, #try?example …) works on any static host with no server rewrites.
function usePage() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return { page: PAGES.find((p) => p.id === hash.slice(1).split("?")[0]) ?? PAGES[0], hash };
}

// The welcome screen shows once per browser session; storage can be blocked, so fall back to showing it.
const INTRO_KEY = "sentinelagent-intro-seen";
function introSeen() {
  try { return sessionStorage.getItem(INTRO_KEY) === "1"; } catch { return false; }
}

export default function App() {
  const { page, hash } = usePage();
  const [intro, setIntro] = useState(() => !introSeen());
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [mini, setMini] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    loadData().then(setData, (e: Error) => setError(e.message));
  }, []);
  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
    document.title = `${page.label} · SentinelAgent`;
  }, [page]);

  function enter(where: "own" | "example" | "start") {
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* storage blocked: intro just shows again next time */ }
    setIntro(false);
    location.hash = where === "own" ? "try" : where === "example" ? "try?example" : "start";
  }

  const link = ({ id, label, icon: Icon }: (typeof PAGES)[number], compact: boolean) => {
    const active = id === page.id;
    return (
      <a key={id} href={`#${id}`} aria-current={active ? "page" : undefined}
        className={`flex items-center rounded-xl transition focus-visible:outline-2 focus-visible:outline-white ${
          compact ? "flex-col gap-1 px-1 py-3 text-xs" : "gap-4 px-4 py-3 text-base"
        } ${active ? "bg-white font-semibold text-maroon-900" : "text-maroon-50 hover:bg-white/10"}`}>
        <Icon className="size-5 shrink-0" aria-hidden />
        <span className={compact ? "text-center leading-tight" : ""}>{label}</span>
      </a>
    );
  };
  const best = data?.metrics.find((m) => m.config === "gateway_only");
  const replayIntro = () => { setMenu(false); setDrawer(false); setIntro(true); };

  const nav = (compact: boolean) => (
    <nav aria-label="Main" className="flex min-h-full flex-col gap-1 p-3">
      {/* Workspace block: the arrows say "click me"; it opens a small, click-away menu (a popover). */}
      {!compact && (
        <div className="relative mb-2">
          <button type="button" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)}
            className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-2.5 text-left ring-1 ring-white/10 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">
            <span className="flex size-10 items-center justify-center rounded-lg bg-maroon-500 text-white"><ShieldCheck className="size-6" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-white">My company</span>
              <span className="block truncate text-sm text-maroon-200">Protected workspace</span>
            </span>
            <ChevronsUpDown className="size-4 text-maroon-200" aria-hidden />
          </button>
          {menu && (
            <>
              <button type="button" aria-label="Close menu" tabIndex={-1} className="fixed inset-0 z-40 cursor-default" onClick={() => setMenu(false)} />
              <div role="menu" className="absolute inset-x-0 top-full z-50 mt-2 rounded-xl bg-white p-1.5 text-slate-800 shadow-xl ring-1 ring-slate-200">
                <button type="button" role="menuitem" onClick={replayIntro} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-maroon-50">
                  <Sparkles className="size-4 text-maroon-700" aria-hidden /> Watch the welcome again
                </button>
                <a role="menuitem" href="#how" onClick={() => setMenu(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-maroon-50">
                  <BookOpen className="size-4 text-maroon-700" aria-hidden /> How SentinelAgent works
                </a>
              </div>
            </>
          )}
        </div>
      )}

      {GROUPS.map((g) => (
        <div key={g.label} className="mt-2 flex flex-col gap-1">
          {!compact && <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-maroon-300">{g.label}</p>}
          {g.items.map((p) => link(p, compact))}
        </div>
      ))}

      <div className="flex-1" />

      {!compact && best && (
        <div className="mb-3 rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
          <p className="flex items-center gap-2 font-semibold text-white">
            <span className="size-2.5 rounded-full bg-green-400" aria-hidden /> Protection is on
          </p>
          <p className="mt-1 text-sm text-maroon-200">
            Safety rules stopped {Math.round(best.attack_stop_rate * best.attacks)} of {best.attacks} attacks in our tests.
          </p>
        </div>
      )}

      <div className="border-t border-white/15 pt-2">
        {link(HELP, compact)}
        <button type="button" onClick={replayIntro}
          className={`flex w-full items-center rounded-xl text-maroon-50 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white ${
            compact ? "flex-col gap-1 px-1 py-3 text-xs" : "gap-4 px-4 py-3 text-base"}`}>
          <Info className="size-5 shrink-0" aria-hidden />
          <span className={compact ? "text-center leading-tight" : ""}>About SentinelAgent</span>
        </button>
      </div>
    </nav>
  );

  return (
    <ToastProvider>
    <div className="min-h-screen">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 bg-maroon-900 px-4 text-white">
        <button type="button" aria-label="Show or hide the menu"
          onClick={() => (innerWidth >= 1024 ? setMini(!mini) : setDrawer(true))}
          className="rounded-full p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">
          <Menu className="size-6" />
        </button>
        <a href="#start" className="flex items-center gap-2 text-lg font-bold">
          <ShieldCheck className="size-7 text-maroon-200" aria-hidden />
          SentinelAgent
        </a>
      </header>

      <aside className={`fixed bottom-0 left-0 top-16 z-20 hidden overflow-y-auto bg-maroon-900 lg:block ${mini ? "w-24" : "w-64"}`}>
        {nav(mini)}
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close the menu" className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-maroon-900 shadow-xl">
            <div className="flex h-16 items-center gap-3 px-4 text-lg font-bold text-white">
              <button type="button" aria-label="Close the menu" onClick={() => setDrawer(false)} className="rounded-full p-2 hover:bg-white/10">
                <X className="size-6" />
              </button>
              SentinelAgent
            </div>
            {nav(false)}
          </aside>
        </div>
      )}

      <main className={`px-4 pb-20 pt-24 sm:px-8 ${mini ? "lg:pl-32" : "lg:pl-72"}`}>
        {error ? (
          <div role="alert" className="mx-auto max-w-4xl rounded-2xl bg-white p-6 ring-1 ring-red-200">
            <p className="text-lg font-semibold text-red-700">The page could not load its data.</p>
            <p className="mt-2 text-slate-600">{error}</p>
            <p className="mt-3 text-slate-600">
              The SentinelAgent server may not be running. Start it with{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5">python -m uvicorn src.api:app --port 8000</code>
            </p>
          </div>
        ) : data ? (
          <page.Page key={hash} data={data} />
        ) : (
          <p className="flex items-center gap-2 text-slate-600"><LoaderCircle className="size-5 animate-spin" aria-hidden /> Loading…</p>
        )}
      </main>

      {/* Start and Try already show their own "Ask your assistant" entry point */}
      {page.id !== "try" && page.id !== "start" && !intro && (
        <a href="#try" aria-label="Ask your assistant"
          className="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-maroon-700 py-3 pl-4 pr-5 font-semibold text-white shadow-lg transition hover:bg-maroon-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700">
          <MessageCircle className="size-6" aria-hidden />
          <span className="hidden sm:inline">Ask your assistant</span>
        </a>
      )}

      {intro && !error && <Intro data={data} onEnter={enter} />}
    </div>
    </ToastProvider>
  );
}
