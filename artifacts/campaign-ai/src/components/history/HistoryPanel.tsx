import React, { useState } from "react";
import { useListQAHistory, useListWBSHistory, useDeleteQAHistory, useDeleteWBSHistory } from "@workspace/api-client-react";
import { format, parseISO } from "date-fns";
import { Clock, Trash2, Search, Calendar, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onSelectQA?: (id: number) => Promise<void>;
  onSelectWBS?: (id: number) => Promise<void>;
}

export function HistoryPanel({ onSelectQA, onSelectWBS }: Props) {
  const [tab, setTab] = useState<"qa" | "wbs">("qa");
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const { data: qaHistory, isLoading: isLoadingQA } = useListQAHistory();
  const { data: wbsHistory, isLoading: isLoadingWBS } = useListWBSHistory();

  const { mutate: deleteQA } = useDeleteQAHistory();
  const { mutate: deleteWBS } = useDeleteWBSHistory();

  const formatDate = (dateStr: string) => {
    try { return format(parseISO(dateStr), "yyyy.MM.dd HH:mm"); }
    catch { return dateStr; }
  };

  const handleSelectQA = async (id: number) => {
    if (!onSelectQA || loadingId !== null) return;
    setLoadingId(id);
    try { await onSelectQA(id); } finally { setLoadingId(null); }
  };

  const handleSelectWBS = async (id: number) => {
    if (!onSelectWBS || loadingId !== null) return;
    setLoadingId(id);
    try { await onSelectWBS(id); } finally { setLoadingId(null); }
  };

  return (
    <div className="flex flex-col h-full bg-surface-2/30 border-r border-border backdrop-blur-md">
      <div className="p-6 border-b border-border/50">
        <h2 className="text-xl font-bold font-display flex items-center gap-2 text-foreground">
          <Clock className="w-5 h-5 text-primary" /> 작업 히스토리
        </h2>
      </div>

      <div className="flex p-2 gap-1 bg-surface-2 border-b border-border/50">
        <button
          onClick={() => setTab("qa")}
          className={cn(
            "flex-1 py-2 text-sm font-medium rounded-lg transition-all",
            tab === "qa" ? "bg-surface shadow text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          QA 분석
        </button>
        <button
          onClick={() => setTab("wbs")}
          className={cn(
            "flex-1 py-2 text-sm font-medium rounded-lg transition-all",
            tab === "wbs" ? "bg-surface shadow text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          WBS 생성
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {tab === "qa" && (
          <>
            {isLoadingQA ? (
              <div className="text-center p-4 text-muted-foreground text-sm">로딩 중...</div>
            ) : qaHistory?.length === 0 ? (
              <EmptyState type="qa" />
            ) : (
              qaHistory?.map(item => {
                const isLoading = loadingId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectQA(item.id)}
                    className={cn(
                      "group p-4 rounded-xl bg-surface border border-border/50 hover:border-primary/50 transition-all cursor-pointer relative overflow-hidden",
                      isLoading && "opacity-70 pointer-events-none"
                    )}
                  >
                    {isLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-surface/60 rounded-xl z-10">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      </div>
                    )}
                    <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteQA({ id: item.id }); }}
                        className="p-1.5 bg-destructive/10 text-destructive rounded-md hover:bg-destructive hover:text-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mb-2 pr-8">
                      <span className={cn(
                        "text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1",
                        item.score >= 80 ? "bg-accent-2/10 text-accent-2" :
                        item.score >= 60 ? "bg-amber-500/10 text-amber-500" :
                        "bg-destructive/10 text-destructive"
                      )}>
                        {item.score}점
                      </span>
                      <span className="text-xs text-muted-foreground truncate flex-1" title={item.url}>{item.url}</span>
                    </div>
                    <p className="text-sm text-foreground/90 line-clamp-2 leading-relaxed mb-3">
                      {item.summary}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] text-muted-foreground">{formatDate(item.createdAt)}</div>
                      <span className="text-[10px] text-primary/60 opacity-0 group-hover:opacity-100 transition-opacity">클릭하여 불러오기</span>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {tab === "wbs" && (
          <>
            {isLoadingWBS ? (
              <div className="text-center p-4 text-muted-foreground text-sm">로딩 중...</div>
            ) : wbsHistory?.length === 0 ? (
              <EmptyState type="wbs" />
            ) : (
              wbsHistory?.map(item => {
                const isLoading = loadingId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectWBS(item.id)}
                    className={cn(
                      "group p-4 rounded-xl bg-surface border border-border/50 hover:border-primary/50 transition-all cursor-pointer relative",
                      isLoading && "opacity-70 pointer-events-none"
                    )}
                  >
                    {isLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-surface/60 rounded-xl z-10">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      </div>
                    )}
                    <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteWBS({ id: item.id }); }}
                        className="p-1.5 bg-destructive/10 text-destructive rounded-md hover:bg-destructive hover:text-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h4 className="font-bold text-sm text-foreground pr-8 mb-2 line-clamp-1">{item.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-primary mb-3 font-medium bg-primary/5 p-2 rounded-lg border border-primary/10">
                      <Calendar className="w-3.5 h-3.5" />
                      {item.period}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] text-muted-foreground">{formatDate(item.createdAt)}</div>
                      <span className="text-[10px] text-primary/60 opacity-0 group-hover:opacity-100 transition-opacity">클릭하여 불러오기</span>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>
    </div>
  );
}

function EmptyState({ type }: { type: 'qa' | 'wbs' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-2 flex items-center justify-center mb-4 text-muted-foreground">
        {type === 'qa' ? <Search className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
      </div>
      <p className="text-sm font-medium text-foreground">저장된 기록이 없습니다</p>
      <p className="text-xs text-muted-foreground mt-1">새로운 작업을 시작해보세요</p>
    </div>
  );
}
