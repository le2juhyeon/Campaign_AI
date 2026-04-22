import React, { useState, useEffect } from "react";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Sparkles, ChevronDown, ChevronUp, FileText } from "lucide-react";
import { useAnalyzeQA } from "@workspace/api-client-react";
import { QAResult } from "./QAResult";
import { cn } from "@/lib/utils";

const CHECK_GROUPS = [
  {
    label: "구조 / UI",
    items: ["페이지 구조", "CTA 버튼", "폼/입력", "UX/접근성"],
  },
  {
    label: "기능 / 전환",
    items: ["기능 동작", "전환 최적화", "링크 유효성", "모바일 최적화"],
  },
  {
    label: "기술 / 마케팅",
    items: ["트래킹/GA", "SEO 기본", "성능/속도", "보안/HTTPS"],
  },
  {
    label: "콘텐츠",
    items: ["오탈자/문구", "이미지/Alt", "카피 메시지", "법적고지"],
  },
];

const ALL_CHECKS = CHECK_GROUPS.flatMap((g) => g.items);
const DEFAULT_CHECKS = ["페이지 구조", "CTA 버튼", "기능 동작", "오탈자/문구", "전환 최적화", "트래킹/GA"];

interface Props {
  restored?: any;
}

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

export function QAAnalyzer({ restored }: Props) {
  const [url, setUrl] = useState("");
  const [context, setContext] = useState("");
  const [selectedChecks, setSelectedChecks] = useState<string[]>(DEFAULT_CHECKS);
  const [pageContent, setPageContent] = useState("");
  const [showContent, setShowContent] = useState(false);
  const [restoredResult, setRestoredResult] = useState<any>(null);

  const { mutate: analyze, data: freshResult, isPending } = useAnalyzeQA();

  useEffect(() => {
    if (!restored) return;
    const input = restored.input ?? {};
    setUrl(input.url ?? restored.url ?? "");
    setContext(input.context ?? "");
    setSelectedChecks(Array.isArray(input.checks) && input.checks.length ? input.checks : DEFAULT_CHECKS);
    setRestoredResult(restored);
  }, [restored]);

  const result = freshResult ?? restoredResult;

  const toggleCheck = (check: string) => {
    setSelectedChecks((prev) =>
      prev.includes(check) ? prev.filter((c) => c !== check) : [...prev, check]
    );
  };

  const selectAll = () => setSelectedChecks([...ALL_CHECKS]);
  const clearAll = () => setSelectedChecks([]);

  const handleAnalyze = () => {
    if (!url || selectedChecks.length === 0) return;
    setRestoredResult(null);

    // pageContent is extra field — pass via custom fetch instead of hook
    // We use the hook for simplicity but inject pageContent in the body
    analyze(
      { data: { url, context, checks: selectedChecks } },
      {
        // The hook uses the generated client; we need to pass pageContent too.
        // We'll handle this via a custom wrapper below.
      }
    );
  };

  // Custom submit that includes pageContent
  const [customPending, setCustomPending] = useState(false);
  const [customResult, setCustomResult] = useState<any>(null);

  const handleSubmit = async () => {
    if (!url || selectedChecks.length === 0) return;
    setRestoredResult(null);
    setCustomResult(null);
    setCustomPending(true);
    try {
      const res = await fetch(`${BASE_URL}/api/ai/qa-analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, context, checks: selectedChecks, pageContent }),
      });
      const data = await res.json();
      setCustomResult(data);
    } catch {
      /* ignore */
    } finally {
      setCustomPending(false);
    }
  };

  const displayResult = customResult ?? restoredResult;
  const isLoading = customPending;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="glass-panel p-8 rounded-2xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-accent-2/10 rounded-full blur-3xl pointer-events-none" />

        <div className="mb-8">
          <h2 className="text-2xl font-bold font-display mb-2 text-foreground flex items-center gap-2">
            <Search className="w-6 h-6 text-primary" /> 랜딩페이지 QA 분석
          </h2>
          <p className="text-muted-foreground">URL·컨텍스트·페이지 내용을 입력하면 AI가 기능, 오탈자, 전환까지 정밀 분석합니다.</p>
        </div>

        <div className="space-y-6 relative z-10">
          {/* URL */}
          <div>
            <Label>분석할 랜딩페이지 URL</Label>
            <Input
              placeholder="https://example.com/landing"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              icon={<Search className="w-5 h-5" />}
            />
          </div>

          {/* Context */}
          <div>
            <Label>캠페인 컨텍스트 (선택)</Label>
            <Textarea
              placeholder="타겟 고객, 주요 전환 목표(회원가입·구매), 업종 등을 입력하면 더 정확히 분석합니다."
              value={context}
              onChange={(e) => setContext(e.target.value)}
            />
          </div>

          {/* Check groups */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="mb-0">분석 항목 선택</Label>
              <div className="flex gap-2 text-xs">
                <button onClick={selectAll} className="text-primary hover:underline">전체 선택</button>
                <span className="text-border">|</span>
                <button onClick={clearAll} className="text-muted-foreground hover:underline">전체 해제</button>
              </div>
            </div>
            <div className="space-y-3">
              {CHECK_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">{group.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((check) => {
                      const isSelected = selectedChecks.includes(check);
                      const isNew = ["기능 동작", "전환 최적화", "링크 유효성", "오탈자/문구", "보안/HTTPS", "카피 메시지", "법적고지", "이미지/Alt"].includes(check);
                      return (
                        <button
                          key={check}
                          onClick={() => toggleCheck(check)}
                          className={cn(
                            "relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border-2 outline-none",
                            isSelected
                              ? "bg-primary/10 border-primary text-primary shadow-[0_0_15px_rgba(108,99,255,0.15)]"
                              : "bg-surface border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground"
                          )}
                        >
                          {check}
                          {isNew && (
                            <span className="absolute -top-1.5 -right-1.5 text-[9px] bg-accent-2 text-black font-bold px-1 rounded-full leading-4">NEW</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Page content collapsible */}
          <div className="border border-border/50 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowContent(!showContent)}
              className="w-full flex items-center justify-between px-4 py-3 bg-surface-2/50 hover:bg-surface-2 transition-colors text-left"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">페이지 텍스트/HTML 붙여넣기</span>
                <span className="text-xs text-muted-foreground">(오탈자 정밀 감지 시 권장)</span>
                {pageContent && (
                  <span className="text-[10px] bg-accent-2/20 text-accent-2 px-2 py-0.5 rounded-full font-medium">입력됨</span>
                )}
              </div>
              {showContent ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>
            {showContent && (
              <div className="p-4 space-y-2 bg-surface/30">
                <p className="text-xs text-muted-foreground">페이지 소스(Ctrl+U) 전체 또는 보이는 텍스트만 붙여넣어도 됩니다. AI가 실제 내용 기반으로 오탈자·문구를 점검합니다.</p>
                <Textarea
                  placeholder="페이지 HTML 또는 텍스트 내용을 여기 붙여넣으세요..."
                  value={pageContent}
                  onChange={(e) => setPageContent(e.target.value)}
                  className="min-h-[120px] font-mono text-xs"
                />
              </div>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              size="lg"
              onClick={handleSubmit}
              disabled={!url || selectedChecks.length === 0 || isLoading}
              isLoading={isLoading}
              leftIcon={<Sparkles className="w-5 h-5" />}
              className="w-full sm:w-auto"
            >
              {isLoading ? "AI 분석 중..." : "AI QA 분석 시작"}
            </Button>
          </div>
        </div>
      </div>

      {displayResult && (
        <div className="animate-slide-up">
          <QAResult data={displayResult} url={url} />
        </div>
      )}
    </div>
  );
}
