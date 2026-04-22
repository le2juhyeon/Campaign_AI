import React, { useState, useEffect } from "react";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, LayoutList, Kanban, FileSpreadsheet, Sparkles, CalendarOff } from "lucide-react";
import { GanttChart } from "./GanttChart";
import { SheetsExportModal } from "./SheetsExportModal";
import { cn } from "@/lib/utils";

const TEMPLATES = ["신제품 런칭", "프로모션/할인", "브랜드 캠페인", "CRM 캠페인", "이벤트 캠페인"];

interface Props {
  restored?: any;
}

export function WBSGenerator({ restored }: Props) {
  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [startDate, setStartDate] = useState("");
  const [launchDate, setLaunchDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [team, setTeam] = useState("");
  const [channels, setChannels] = useState("");
  const [overview, setOverview] = useState("");

  const [excludeNonWorkingDays, setExcludeNonWorkingDays] = useState(true);
  const [view, setView] = useState<"table" | "gantt">("table");
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [restoredResult, setRestoredResult] = useState<any>(null);
  const [freshResult, setFreshResult] = useState<any>(null);
  const [isPending, setIsPending] = useState(false);

  const BASE_URL = (import.meta.env.BASE_URL?.replace(/\/$/, "") || "");

  useEffect(() => {
    if (!restored) return;
    const inp = restored.input ?? {};
    setName(inp.name ?? "");
    setBrand(inp.brand ?? "");
    setTemplate(inp.template ?? TEMPLATES[0]);
    setStartDate(inp.startDate ?? "");
    setLaunchDate(inp.launchDate ?? "");
    setEndDate(inp.endDate ?? "");
    setTeam(inp.team ?? "");
    setChannels(inp.channels ?? "");
    setOverview(inp.overview ?? "");
    setRestoredResult(restored);
    setView("table");
  }, [restored]);

  const result = freshResult ?? restoredResult;

  const handleFillSample = () => {
    setName("24SS 썸머 베이직 컬렉션 런칭");
    setBrand("에어로쿨 랩");
    setTemplate("신제품 런칭");
    setStartDate(new Date().toISOString().split('T')[0]);
    
    const lDate = new Date(); lDate.setDate(lDate.getDate() + 14);
    setLaunchDate(lDate.toISOString().split('T')[0]);
    
    const eDate = new Date(); eDate.setDate(eDate.getDate() + 28);
    setEndDate(eDate.toISOString().split('T')[0]);
    
    setTeam("김마케터(기획/PM), 이디자인(디자인), 박개발(랜딩페이지), 최CRM(이메일/SMS)");
    setChannels("인스타그램, 카카오톡, 자사몰 메인");
    setOverview("여름 시즌 대비 신제품 라인업 출시. 사전 알림 신청자 대상 특별 혜택 및 본런칭 후 퍼포먼스 마케팅 집중.");
  };

  const handleGenerate = async () => {
    if (!name || !startDate || !endDate) return;
    setRestoredResult(null);
    setFreshResult(null);
    setIsPending(true);
    try {
      const res = await fetch(`${BASE_URL}/api/ai/wbs-generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, brand, template, startDate, launchDate, endDate, team, channels, overview,
          excludeNonWorkingDays,
        }),
      });
      const data = await res.json();
      setFreshResult(data);
    } catch {
      /* ignore */
    } finally {
      setIsPending(false);
    }
  };

  const copyCSV = () => {
    if (!result) return;
    let csv = 'No,카테고리,메인태스크,서브태스크,담당자,시작일,종료일,우선순위,단계\n';
    (result.categories ?? []).forEach(cat => {
      (cat.tasks ?? []).forEach(t => {
        csv += `${t.id ?? ''},${cat.name ?? ''},${t.main ?? ''},${t.sub ?? ''},${t.owner ?? ''},${t.start ?? ''},${t.end ?? ''},${t.priority ?? ''},${t.phase ?? ''}\n`;
      });
    });
    navigator.clipboard.writeText(csv);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 animate-fade-in pb-12">
      <div className="glass-panel p-6 md:p-8 rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/4 pointer-events-none" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold font-display text-foreground flex items-center gap-2">
              <Calendar className="w-6 h-6 text-primary" /> AI WBS 생성기
            </h2>
            <p className="text-muted-foreground mt-2">캠페인 정보를 입력하면 AI가 마케팅 실무에 최적화된 일정표를 생성합니다.</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleFillSample}>샘플 데이터 채우기</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 relative z-10">
          <div className="md:col-span-2">
            <Label className="mb-3">캠페인 템플릿</Label>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map(tpl => (
                <button
                  key={tpl}
                  onClick={() => setTemplate(tpl)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border-2 outline-none",
                    template === tpl 
                      ? "bg-primary/10 border-primary text-primary" 
                      : "bg-surface border-border text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  {tpl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label>캠페인명 <span className="text-destructive">*</span></Label>
              <Input placeholder="예: 24SS 신제품 런칭" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>시작일 <span className="text-destructive">*</span></Label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div>
                <Label>종료일 <span className="text-destructive">*</span></Label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>본런칭일 (선택)</Label>
              <Input type="date" value={launchDate} onChange={e => setLaunchDate(e.target.value)} />
            </div>
            <button
              type="button"
              onClick={() => setExcludeNonWorkingDays(!excludeNonWorkingDays)}
              className={cn(
                "w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left",
                excludeNonWorkingDays
                  ? "bg-accent-2/5 border-accent-2/30 text-foreground"
                  : "bg-surface border-border text-muted-foreground hover:border-muted-foreground"
              )}
            >
              <div className="flex items-center gap-3">
                <CalendarOff className={cn("w-5 h-5 shrink-0", excludeNonWorkingDays ? "text-accent-2" : "text-muted-foreground")} />
                <div>
                  <div className="text-sm font-bold">주말 / 한국 공휴일 제외</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    토·일 및 설날·추석 등 공휴일을 작업일에서 자동 제외
                  </div>
                </div>
              </div>
              <div className={cn(
                "relative w-10 h-5 rounded-full transition-colors shrink-0",
                excludeNonWorkingDays ? "bg-accent-2" : "bg-border"
              )}>
                <div className={cn(
                  "absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform",
                  excludeNonWorkingDays ? "translate-x-5" : "translate-x-0.5"
                )} />
              </div>
            </button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>브랜드/상품 (선택)</Label>
                <Input placeholder="예: 에어로쿨" value={brand} onChange={e => setBrand(e.target.value)} />
              </div>
              <div>
                <Label>팀원/담당자 <span className="text-muted-foreground font-normal normal-case">(이름(역할) 형식)</span></Label>
                <Input placeholder="예: 민지(기획), 준호(디자인), 수아(개발)" value={team} onChange={e => setTeam(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>주요 채널</Label>
              <Input placeholder="예: 인스타, 카카오톡" value={channels} onChange={e => setChannels(e.target.value)} />
            </div>
            <div>
              <Label>캠페인 개요</Label>
              <Textarea 
                placeholder="목적, 타겟, 주요 메시지 등..." 
                value={overview} 
                onChange={e => setOverview(e.target.value)}
                className="min-h-[114px]"
              />
            </div>
          </div>

          <div className="md:col-span-2 pt-4 flex justify-end border-t border-border/50">
            <Button 
              size="lg" 
              onClick={handleGenerate} 
              disabled={!name || !startDate || !endDate || isPending}
              isLoading={isPending}
              leftIcon={<Sparkles className="w-5 h-5" />}
              className="w-full sm:w-auto min-w-[200px]"
            >
              {isPending ? "AI가 일정 생성 중..." : "WBS 생성하기"}
            </Button>
          </div>
        </div>
      </div>

      {result && (
        <div className="glass-panel rounded-2xl p-6 md:p-8 animate-slide-up">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div>
              <h3 className="text-xl font-bold font-display">{result.title ?? 'WBS'}</h3>
              <p className="text-sm text-primary font-medium mt-1">{result.period ?? ''}</p>
            </div>
            <div className="flex items-center gap-2 bg-surface-2 p-1 rounded-xl">
              <button 
                onClick={() => setView('table')}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  view === 'table' ? "bg-surface shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutList className="w-4 h-4" /> 표
              </button>
              <button 
                onClick={() => setView('gantt')}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  view === 'gantt' ? "bg-surface shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Kanban className="w-4 h-4" /> 간트차트
              </button>
              <div className="w-px h-6 bg-border mx-2" />
              <button onClick={copyCSV} className="p-2 text-muted-foreground hover:text-foreground transition-colors" title="CSV 복사">
                <FileSpreadsheet className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowSheetsModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors"
                title="구글 시트로 내보내기"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                  <path d="M19.188 2H7.063A1.063 1.063 0 006 3.063V5H4.812A1.813 1.813 0 003 6.813v14.374A1.813 1.813 0 004.812 23h12.376A1.813 1.813 0 0019 21.187V19h1.188A1.063 1.063 0 0021.25 17.937V3.063A1.063 1.063 0 0020.188 2zM17.25 21.188a.063.063 0 01-.063.062H4.813a.063.063 0 01-.063-.063V6.813a.063.063 0 01.063-.062H6v11.124A1.063 1.063 0 007.063 19H17.25zm2-3.25H7.25V3.75h12v14.188z"/>
                </svg>
                시트 내보내기
              </button>
            </div>
          </div>

          {view === 'table' ? (
            <div className="overflow-x-auto rounded-xl border border-border/50 bg-surface">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface-2/50 text-muted-foreground font-medium border-b border-border/50">
                  <tr>
                    <th className="px-4 py-3 w-16">No</th>
                    <th className="px-4 py-3">메인 태스크</th>
                    <th className="px-4 py-3">서브 태스크</th>
                    <th className="px-4 py-3">담당자</th>
                    <th className="px-4 py-3">일정</th>
                    <th className="px-4 py-3">우선순위</th>
                    <th className="px-4 py-3">단계</th>
                  </tr>
                </thead>
                <tbody>
                  {(result.categories ?? []).map((cat) => (
                    <React.Fragment key={cat.id}>
                      <tr className="bg-surface-2/30 border-b border-border/30">
                        <td colSpan={7} className="px-4 py-3 font-bold text-primary">
                          {cat.emoji ?? ''} {cat.name}
                        </td>
                      </tr>
                      {(cat.tasks ?? []).map((t, ti) => (
                        <tr key={t.id ?? ti} className="border-b border-border/20 hover:bg-surface-2/20 transition-colors">
                          <td className="px-4 py-3 text-muted-foreground text-xs">{t.id ?? '-'}</td>
                          <td className="px-4 py-3 font-medium">{t.main ?? '-'}</td>
                          <td className="px-4 py-3 text-muted-foreground">{t.sub ?? '-'}</td>
                          <td className="px-4 py-3">
                            <span className="inline-block px-2 py-1 bg-surface-2 rounded-md text-xs font-medium">{t.owner ?? '-'}</span>
                          </td>
                          <td className="px-4 py-3 text-xs whitespace-nowrap">
                            <span className="text-muted-foreground">{t.start ?? '?'} ~ </span><br/>
                            <span className="font-medium">{t.end ?? '?'}</span>
                          </td>
                          <td className="px-4 py-3">
                            {(() => {
                              const p = (t.priority ?? '').toLowerCase();
                              if (p === 'high' || p === '높음') return <Badge variant="danger">높음</Badge>;
                              if (p === 'medium' || p === '중간' || p === '보통') return <Badge variant="warning">보통</Badge>;
                              if (p === 'low' || p === '낮음') return <Badge variant="success">낮음</Badge>;
                              return <Badge variant="default">{t.priority ?? '-'}</Badge>;
                            })()}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="text-[10px] text-accent-2 border-accent-2/30 bg-accent-2/5">{t.phase ?? '-'}</Badge>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <GanttChart data={result} />
          )}
        </div>
      )}

      {showSheetsModal && result && (
        <SheetsExportModal
          data={result}
          onClose={() => setShowSheetsModal(false)}
        />
      )}
    </div>
  );
}
