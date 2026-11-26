import { useEffect, useState } from "react";
import { Icon } from "./components/Icon";
import { Logo } from "./components/Logo";
import { UiProvider } from "./components/ui";
import { MON_LONG, WD_LONG } from "./lib/dates";
import { More } from "./screens/More";
import { Stats } from "./screens/Stats";
import { Today } from "./screens/Today";

type Tab = "heute" | "statistik" | "mehr";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "heute", label: "Heute", icon: "sun" },
  { id: "statistik", label: "Statistik", icon: "chart-line" },
  { id: "mehr", label: "Mehr", icon: "ellipsis" },
];
const fromHash = (): Tab => {
  const h = location.hash.slice(1);
  return h === "statistik" || h === "mehr" ? h : "heute";
};

export function App() {
  const [tab, setTab] = useState<Tab>(fromHash);
  useEffect(() => {
    const onHash = () => setTab(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = (t: Tab) => {
    history.replaceState(null, "", "#" + t);
    setTab(t);
    window.scrollTo(0, 0);
  };
  const d = new Date();

  return (
    <UiProvider>
      <div className="app">
        <header className="top">
          <Logo />
          <div>
            <div className="brand">Moo<span className="l">d</span>Mi<span className="l">nd</span>Be<span className="l">havior</span></div>
            <div className="sub">{WD_LONG[d.getDay()]}, {d.getDate()}. {MON_LONG[d.getMonth()]}</div>
          </div>
        </header>
        <main>
          {tab === "heute" && <Today />}
          {tab === "statistik" && <Stats />}
          {tab === "mehr" && <More />}
        </main>
      </div>
      <nav className="bar" aria-label="Hauptmenü">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => go(t.id)} aria-current={tab === t.id ? "page" : undefined}>
            <span className="pill"><Icon name={t.icon} /></span>
            {t.label}
          </button>
        ))}
      </nav>
    </UiProvider>
  );
}
