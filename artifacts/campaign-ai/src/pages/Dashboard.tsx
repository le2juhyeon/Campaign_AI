import React, { useState } from "react";
import { QAAnalyzer } from "@/components/qa/QAAnalyzer";
import { WBSGenerator } from "@/components/wbs/WBSGenerator";
import { HistoryPanel } from "@/components/history/HistoryPanel";
import { Search, Calendar, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"qa" | "wbs">("qa");
  const [restoredQA, setRestoredQA] = useState<any>(null);
  const [restoredWBS, setRestoredWBS] = useState<any>(null);

  const handleSelectQA = async (id: number) => {
    const res = await fetch(`${BASE_URL}/api/history/qa/${id}/result`);
    if (!res.ok) return;
    const data = await res.json();
    setRestoredQA(data);
    setActiveTab("qa");
  };

  const handleSelectWBS = async (id: number) => {
    const res = await fetch(`${BASE_URL}/api/history/wbs/${id}/result`);
    if (!res.ok) return;
    const data = await res.json();
    setRestoredWBS(data);
    setActiveTab("wbs");
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-background">
      <img
        src={`${import.meta.env.BASE_URL}images/hero-glow.png`}
        alt=""
        className="fixed inset-0 w-full h-full object-cover opacity-30 mix-blend-screen pointer-events-none"
      />

      <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-xl border-b border-border shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent-2 flex items-center justify-center shadow-lg shadow-primary/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-foreground">Campaign <span className="text-primary">AI</span></span>
          </div>

          <div className="flex gap-1 bg-surface-2/50 p-1 rounded-xl border border-border/50">
            <button
              onClick={() => setActiveTab("qa")}
              className={cn(
                "flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all",
                activeTab === "qa" ? "bg-primary text-white shadow-md shadow-primary/20" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Search className="w-4 h-4" /> QA 분석
            </button>
            <button
              onClick={() => setActiveTab("wbs")}
              className={cn(
                "flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all",
                activeTab === "wbs" ? "bg-primary text-white shadow-md shadow-primary/20" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Calendar className="w-4 h-4" /> WBS 생성
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden max-w-screen-2xl mx-auto w-full">
        <aside className="hidden lg:block w-80 shrink-0 relative z-10 border-r border-border bg-background/50">
          <HistoryPanel onSelectQA={handleSelectQA} onSelectWBS={handleSelectWBS} />
        </aside>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 relative z-10 custom-scrollbar">
          {activeTab === "qa"
            ? <QAAnalyzer key={restoredQA?.savedId} restored={restoredQA} />
            : <WBSGenerator key={restoredWBS?.savedId} restored={restoredWBS} />
          }
        </main>
      </div>
    </div>
  );
}
