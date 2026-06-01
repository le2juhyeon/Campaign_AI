import React, { useState } from "react";
import { motion } from "framer-motion";
import { Copy, CheckCircle2, AlertCircle, XCircle, Info, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Typo {
  original: string;
  corrected: string;
  context?: string;
  type: "오타" | "띄어쓰기" | "문법" | "어색한표현";
}

interface CheckItem {
  status: "pass" | "fail" | "warn" | "info";
  label: string;
  detail: string;
}

interface Section {
  title: string;
  emoji: string;
  items: CheckItem[];
}

interface QAData {
  score: number;
  summary: string;
  pass_count: number;
  fail_count: number;
  warn_count: number;
  priority_fixes?: string[];
  typos?: Typo[];
  sections: Section[];
  savedId?: number;
}

const TYPE_BADGE: Record<string, string> = {
  오타: "bg-red-500/15 text-red-400 border-red-500/20",
  띄어쓰기: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  문법: "bg-orange-500/15 text-orange-400 border-orange-500/20",
  어색한표현: "bg-blue-500/15 text-blue-400 border-blue-500/20",
};

export function QAResult({ data, url }: { data: QAData; url: string }) {
  const [activeSection, setActiveSection] = useState<number | null>(null);

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-accent-2";
    if (score >= 60) return "text-amber-400";
    return "text-destructive";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return "최우수";
    if (score >= 80) return "우수";
    if (score >= 70) return "양호";
    if (score >= 60) return "보통";
    return "개선 필요";
  };

  const copyToClipboard = () => {
    let text = `QA 리포트 - ${url}\n종합 점수: ${data.score}/100 (${getScoreLabel(data.score)})\n\n[요약]\n${data.summary}\n`;
    if (data.typos && data.typos.length > 0) {
      text += `\n[오탈자 목록]\n`;
      data.typos.forEach((t, i) => {
        text += `${i + 1}. [${t.type}] "${t.original}" → "${t.corrected}"\n`;
        if (t.context) text += `   문맥: ${t.context}\n`;
      });
    }
    if (data.priority_fixes?.length) {
      text += `\n[즉시 수정 필요]\n`;
      data.priority_fixes.forEach((f, i) => { text += `${i + 1}. ${f}\n`; });
    }
    data.sections.forEach((s) => {
      text += `\n${s.emoji} ${s.title}\n`;
      s.items.forEach((i) => { text += `[${i.status.toUpperCase()}] ${i.label}: ${i.detail}\n`; });
    });
    navigator.clipboard.writeText(text);
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case "pass": return <CheckCircle2 className="w-4 h-4 text-accent-2 shrink-0 mt-0.5" />;
      case "warn": return <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case "fail": return <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />;
      default: return <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />;
    }
  };

  const hasTypos = data.typos && data.typos.length > 0;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

      {/* ── 스코어 카드 ── */}
      <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h2 className="text-xl font-bold font-display">QA 분석 리포트</h2>
            <p className="text-muted-foreground text-sm mt-1 truncate max-w-sm">{url}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={copyToClipboard} leftIcon={<Copy className="w-4 h-4" />}>
            리포트 복사
          </Button>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-8 mb-6 p-5 bg-background/50 rounded-xl border border-border/50">
          <div className="flex flex-col items-center justify-center min-w-[110px]">
            <div className={`text-5xl font-extrabold font-display ${getScoreColor(data.score)}`}>{data.score}</div>
            <div className="text-xs text-muted-foreground mt-1 font-medium">/ 100</div>
            <div className={cn("text-xs font-bold mt-1 px-2 py-0.5 rounded-full",
              data.score >= 80 ? "bg-accent-2/15 text-accent-2" :
              data.score >= 60 ? "bg-amber-500/15 text-amber-400" :
              "bg-destructive/15 text-destructive"
            )}>{getScoreLabel(data.score)}</div>
          </div>
          <div className="flex-1 space-y-3">
            <p className="text-sm leading-relaxed text-foreground/90">{data.summary}</p>
            <div className="flex flex-wrap gap-3">
              <span className="flex items-center gap-1.5 text-sm"><span className="w-2.5 h-2.5 rounded-full bg-accent-2 inline-block" />{data.pass_count} 통과</span>
              <span className="flex items-center gap-1.5 text-sm"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />{data.warn_count} 경고</span>
              <span className="flex items-center gap-1.5 text-sm"><span className="w-2.5 h-2.5 rounded-full bg-destructive inline-block" />{data.fail_count} 실패</span>
              {hasTypos && (
                <span className="flex items-center gap-1.5 text-sm"><span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block" />{data.typos!.length} 오탈자</span>
              )}
            </div>
          </div>
        </div>

        {/* ── 즉시 수정 필요 ── */}
        {data.priority_fixes && data.priority_fixes.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-bold text-destructive flex items-center gap-2 mb-3 uppercase tracking-wider">
              <AlertCircle className="w-4 h-4" /> 즉시 수정 필요
            </h3>
            <div className="space-y-2">
              {data.priority_fixes.map((fix, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-destructive/5 border border-destructive/10 rounded-lg p-3">
                  <Badge variant="danger" className="shrink-0">{idx + 1}순위</Badge>
                  <span className="text-sm font-medium">{fix}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── 오탈자 섹션 ── */}
      {hasTypos && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="glass-panel rounded-2xl p-6">
          <h3 className="text-base font-bold flex items-center gap-2 mb-4">
            <span>✏️</span>
            <span>오탈자 / 문구 개선</span>
            <span className="ml-auto text-xs bg-orange-500/15 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded-full font-medium">
              {data.typos!.length}건 발견
            </span>
          </h3>
          <div className="space-y-3">
            {data.typos!.map((typo, idx) => (
              <div key={idx} className="rounded-xl border border-border/50 bg-surface p-4 space-y-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className={cn("text-[11px] font-bold px-2 py-0.5 rounded border", TYPE_BADGE[typo.type] ?? TYPE_BADGE["오타"])}>
                    {typo.type}
                  </span>
                  <div className="flex items-center gap-2 text-sm font-mono">
                    <span className="bg-red-500/10 text-red-400 px-2 py-0.5 rounded line-through decoration-red-400">{typo.original}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="bg-accent-2/10 text-accent-2 px-2 py-0.5 rounded font-bold">{typo.corrected}</span>
                  </div>
                </div>
                {typo.context && (
                  <p className="text-xs text-muted-foreground leading-relaxed pl-1 border-l-2 border-border/50 ml-1">
                    {typo.context}
                  </p>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── 섹션별 상세 ── */}
      <div className="space-y-3">
        {data.sections.map((section, sIdx) => {
          const failCount = section.items.filter((i) => i.status === "fail").length;
          const warnCount = section.items.filter((i) => i.status === "warn").length;
          const isOpen = activeSection === sIdx;

          return (
            <motion.div key={sIdx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * sIdx }}
              className="glass-panel rounded-2xl overflow-hidden">
              <button
                onClick={() => setActiveSection(isOpen ? null : sIdx)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-surface-2/30 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{section.emoji}</span>
                  <span className="font-bold text-sm">{section.title}</span>
                  <div className="flex gap-1.5 ml-2">
                    {failCount > 0 && <span className="text-[10px] bg-destructive/15 text-destructive px-1.5 py-0.5 rounded font-bold">{failCount} 실패</span>}
                    {warnCount > 0 && <span className="text-[10px] bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded font-bold">{warnCount} 경고</span>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {section.items.map((item, i) => (
                      <span key={i} className={cn("w-2 h-2 rounded-full",
                        item.status === "pass" ? "bg-accent-2" :
                        item.status === "warn" ? "bg-amber-400" :
                        item.status === "fail" ? "bg-destructive" : "bg-blue-400"
                      )} />
                    ))}
                  </div>
                  <span className={cn("text-muted-foreground transition-transform", isOpen && "rotate-180")}>▾</span>
                </div>
              </button>

              {isOpen && (
                <div className="px-6 pb-5 border-t border-border/30">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4">
                    {section.items.map((item, iIdx) => (
                      <div key={iIdx} className={cn(
                        "flex items-start gap-3 p-4 rounded-xl border transition-colors",
                        item.status === "fail" ? "bg-destructive/5 border-destructive/20" :
                        item.status === "warn" ? "bg-amber-500/5 border-amber-500/20" :
                        item.status === "pass" ? "bg-accent-2/5 border-accent-2/20" :
                        "bg-blue-500/5 border-blue-500/20"
                      )}>
                        <StatusIcon status={item.status} />
                        <div>
                          <div className="text-sm font-bold text-foreground mb-1">{item.label}</div>
                          <div className="text-xs text-muted-foreground leading-relaxed">{item.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
