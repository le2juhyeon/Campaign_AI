import React, { useState } from "react";
import { X, Copy, Check, Loader2, LayoutList, Kanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Apps Script — 표 / 간트 차트 둘 다 지원                              */
/* ------------------------------------------------------------------ */
const APPS_SCRIPT_CODE = `/* ===================================================
   Campaign AI — 구글 시트 내보내기 스크립트 v2
   표 형식과 간트차트 형식을 모두 지원합니다.
=================================================== */

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.format === 'gantt') return exportGantt(data);
    return exportTable(data);
  } catch(err) {
    return ok({ success: false, error: err.toString() });
  }
}

function ok(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(name);
  if (!s) s = ss.insertSheet(name);
  s.clearContents(); s.clearFormats();
  return s;
}

/* ──────────────── 표 형식 ──────────────── */
function exportTable(data) {
  var sheet = getSheet(data.title || 'WBS');
  sheet.appendRow(['No','카테고리','메인태스크','서브태스크','담당자','시작일','종료일','우선순위','단계']);
  var hdr = sheet.getRange(1,1,1,9);
  hdr.setBackground('#6c63ff'); hdr.setFontColor('#fff'); hdr.setFontWeight('bold');
  (data.categories||[]).forEach(function(cat) {
    (cat.tasks||[]).forEach(function(t) {
      sheet.appendRow([t.id,cat.name,t.main,t.sub,t.owner,t.start,t.end,t.priority,t.phase]);
    });
  });
  sheet.autoResizeColumns(1,9);
  return ok({ success: true });
}

/* ──────────────── 간트차트 형식 ──────────────── */
var CAT_COLORS = ['#6c63ff','#00b894','#e17055','#fdcb6e','#0984e3','#a29bfe','#fd79a8','#55efc4'];
var CAT_LIGHT  = ['#f0efff','#e8faf5','#fdf0ed','#fefaf0','#e8f4fd','#f5f4ff','#fef0f6','#edfdf8'];

function exportGantt(data) {
  var sheet = getSheet((data.title || 'WBS') + ' 간트차트');
  var FIXED = 3;

  /* 날짜 범위 계산 */
  var minD = null, maxD = null;
  (data.categories||[]).forEach(function(cat) {
    (cat.tasks||[]).forEach(function(t) {
      if (!t.start || !t.end) return;
      var s = new Date(t.start), e = new Date(t.end);
      if (isNaN(s)||isNaN(e)) return;
      if (!minD || s < minD) minD = new Date(s);
      if (!maxD || e > maxD) maxD = new Date(e);
    });
  });
  if (!minD) return ok({ success: false, error: '유효한 날짜가 없습니다.' });

  /* 날짜 배열 생성 */
  var dates = [];
  var cur = new Date(minD);
  while (cur <= maxD) { dates.push(new Date(cur)); cur.setDate(cur.getDate()+1); }

  var totalCols = FIXED + dates.length;

  /* ── 행 1: 주차 헤더 ── */
  var weekRow = ['메인 태스크','서브 태스크','담당자'];
  var weekGroups = buildWeekGroups(dates);
  weekGroups.forEach(function(wg) {
    weekRow.push(wg.label);
    for (var k=1;k<wg.count;k++) weekRow.push('');
  });
  sheet.appendRow(weekRow);

  /* ── 행 2: 날짜 헤더 ── */
  var dateRow = ['','',''];
  dates.forEach(function(d) { dateRow.push((d.getMonth()+1)+'.'+(d.getDate())); });
  sheet.appendRow(dateRow);

  /* 주차 셀 병합 & 스타일 */
  var colOff = FIXED+1;
  weekGroups.forEach(function(wg) {
    var r = sheet.getRange(1, colOff, 1, wg.count);
    if (wg.count>1) r.merge();
    r.setBackground('#3d3d5c').setFontColor('#fff').setFontWeight('bold').setHorizontalAlignment('center');
    colOff += wg.count;
  });
  sheet.getRange(1,1,1,FIXED).setBackground('#2d2d4a').setFontColor('#fff').setFontWeight('bold');
  sheet.getRange(2,1,1,FIXED).setBackground('#2d2d4a').setFontColor('#aaa').setFontWeight('bold');
  sheet.getRange(2,FIXED+1,1,dates.length)
    .setBackground('#4a4a6a').setFontColor('#ccd').setFontWeight('bold').setHorizontalAlignment('center');

  /* 열 너비 */
  sheet.setColumnWidth(1,180); sheet.setColumnWidth(2,160); sheet.setColumnWidth(3,80);
  for (var di=0;di<dates.length;di++) sheet.setColumnWidth(FIXED+1+di, 32);
  sheet.setRowHeight(1,28); sheet.setRowHeight(2,22);

  /* 데이터 행 */
  var row = 3;
  (data.categories||[]).forEach(function(cat, ci) {
    var cc = CAT_COLORS[ci % CAT_COLORS.length];
    var cl = CAT_LIGHT[ci % CAT_LIGHT.length];

    /* 카테고리 헤더 */
    var catArr = [(cat.emoji||'')+' '+(cat.name||''),'',''];
    for (var d=0;d<dates.length;d++) catArr.push('');
    sheet.appendRow(catArr);
    sheet.getRange(row,1,1,totalCols).setBackground(cc).setFontColor('#fff').setFontWeight('bold');
    sheet.setRowHeight(row,22);
    row++;

    (cat.tasks||[]).forEach(function(t) {
      var taskArr = [t.main||'', t.sub||'', t.owner||''];
      for (var d=0;d<dates.length;d++) taskArr.push('');
      sheet.appendRow(taskArr);
      sheet.setRowHeight(row,20);

      /* 텍스트 셀 배경 */
      sheet.getRange(row,1,1,FIXED).setBackground(cl);

      /* 간트 셀 색칠 */
      if (t.start && t.end) {
        var ts=new Date(t.start), te=new Date(t.end);
        ts.setHours(0,0,0,0); te.setHours(0,0,0,0);
        if (!isNaN(ts)&&!isNaN(te)) {
          dates.forEach(function(d,di) {
            var dc=new Date(d); dc.setHours(0,0,0,0);
            if (dc>=ts&&dc<=te) sheet.getRange(row,FIXED+1+di,1,1).setBackground(cc);
          });
        }
      }
      row++;
    });
  });

  /* 틀 고정 */
  sheet.setFrozenRows(2); sheet.setFrozenColumns(3);
  return ok({ success: true });
}

function buildWeekGroups(dates) {
  var groups = [], wStart = 0, prevKey = null;
  dates.forEach(function(d, i) {
    var key = d.getFullYear()+'-'+getWeekNo(d);
    if (key !== prevKey) {
      if (prevKey!==null) groups.push({ label: weekLabel(dates[wStart]), count: i-wStart });
      wStart=i; prevKey=key;
    }
    if (i===dates.length-1) groups.push({ label: weekLabel(dates[wStart]), count: i-wStart+1 });
  });
  return groups;
}

function weekLabel(d) {
  var first = new Date(d.getFullYear(), d.getMonth(), 1);
  var wn = Math.ceil((d.getDate() + first.getDay()) / 7);
  return (d.getMonth()+1) + '월 ' + wn + '주차';
}

function getWeekNo(d) {
  var date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  var day = date.getUTCDay()||7; date.setUTCDate(date.getUTCDate()+4-day);
  var y = new Date(Date.UTC(date.getUTCFullYear(),0,1));
  return Math.ceil((((date-y)/86400000)+1)/7);
}`;

/* ------------------------------------------------------------------ */

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

interface Props {
  data: unknown;
  onClose: () => void;
}

type ExportFormat = "table" | "gantt";

export function SheetsExportModal({ data, onClose }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [copied, setCopied] = useState(false);
  const [webAppUrl, setWebAppUrl] = useState("");
  const [format, setFormat] = useState<ExportFormat>("gantt");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const copyScript = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = async () => {
    const trimmedUrl = webAppUrl.trim();
    if (!trimmedUrl) return;
    if (!trimmedUrl.includes("script.google.com") || !trimmedUrl.includes("/exec")) {
      setStatus("error");
      setErrorMsg("URL 형식이 올바르지 않습니다. 'script.google.com/.../.../exec' 형태여야 합니다.");
      return;
    }
    setStatus("loading");
    setErrorMsg("");
    try {
      const res = await fetch(`${BASE_URL}/api/wbs/export-sheets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webAppUrl: trimmedUrl, data: { ...(data as object), format } }),
      });
      const json = await res.json();
      if (res.ok && json.success !== false) {
        setStatus("success");
      } else {
        setStatus("error");
        setErrorMsg(json.error || "내보내기에 실패했습니다.");
      }
    } catch {
      setStatus("error");
      setErrorMsg("서버 연결에 실패했습니다.");
    }
  };

  const SheetIcon = () => (
    <svg viewBox="0 0 24 24" className="w-5 h-5 text-green-400" fill="currentColor">
      <path d="M19.188 2H7.063A1.063 1.063 0 006 3.063V5H4.812A1.813 1.813 0 003 6.813v14.374A1.813 1.813 0 004.812 23h12.376A1.813 1.813 0 0019 21.187V19h1.188A1.063 1.063 0 0021.25 17.937V3.063A1.063 1.063 0 0020.188 2zM17.25 21.188a.063.063 0 01-.063.062H4.813a.063.063 0 01-.063-.063V6.813a.063.063 0 01.063-.062H6v11.124A1.063 1.063 0 007.063 19H17.25zm2-3.25H7.25V3.75h12v14.188z"/>
    </svg>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-surface rounded-2xl border border-border/50 shadow-2xl overflow-hidden">
        <div className="absolute top-0 left-0 w-48 h-48 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/4 pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-green-500/15 flex items-center justify-center">
              <SheetIcon />
            </div>
            <div>
              <h2 className="font-bold text-base">구글 시트로 내보내기</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Apps Script 연동 (계정 연결 불필요)</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-2 text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step tabs */}
        <div className="flex border-b border-border/30">
          {([1, 2] as const).map((s) => (
            <button key={s} onClick={() => setStep(s)}
              className={cn("flex-1 py-3 text-sm font-medium transition-colors",
                step === s ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
              )}>
              {s === 1 ? "① 스크립트 등록" : "② 형식 선택 & 내보내기"}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* ─── Step 1 ─── */}
          {step === 1 && (
            <>
              <p className="text-sm text-muted-foreground leading-relaxed">
                WBS를 받을 <span className="text-foreground font-medium">구글 스프레드시트</span>를 열고, 아래 스크립트를 한 번만 등록해두세요.
              </p>

              <ol className="space-y-3 text-sm">
                {[
                  "구글 시트 메뉴 → 확장 프로그램 → Apps Script 클릭",
                  "기존 코드를 전부 지우고 아래 코드를 붙여넣기 후 저장(💾)",
                  "배포 → 새 배포 클릭",
                  "유형: 웹 앱 / 실행 계정: 나 / 액세스 권한: 모든 사용자 (익명 포함) → 배포",
                  "웹 앱 URL 복사 — URL이 /exec로 끝나는지 확인!",
                ].map((text, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">{i + 1}</span>
                    <span className={cn("text-muted-foreground", (i === 3 || i === 4) && "font-medium text-foreground/80")}>{text}</span>
                  </li>
                ))}
              </ol>

              <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-xs text-amber-400">
                ⚠️ 회사/학교 구글 계정(Workspace)은 액세스 권한을 반드시 <strong>"모든 사용자 (익명 포함)"</strong>으로 설정하세요.
              </div>

              <div className="relative">
                <div className="flex items-center justify-between px-3 py-2 bg-surface-2 rounded-t-lg border border-border/40 border-b-0">
                  <span className="text-xs text-muted-foreground font-mono">Apps Script 코드 (표 + 간트 통합)</span>
                  <button onClick={copyScript} className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium transition-colors">
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "복사됨!" : "코드 복사"}
                  </button>
                </div>
                <pre className="text-[10px] leading-relaxed bg-surface-2/50 border border-border/40 rounded-b-lg p-3 overflow-x-auto text-muted-foreground font-mono max-h-44">
                  {APPS_SCRIPT_CODE}
                </pre>
              </div>

              <Button onClick={() => setStep(2)} className="w-full mt-2">
                스크립트 등록했어요 →
              </Button>
            </>
          )}

          {/* ─── Step 2 ─── */}
          {step === 2 && (
            <>
              {status === "success" ? (
                <div className="flex flex-col items-center gap-4 py-8 text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Check className="w-8 h-8 text-green-400" />
                  </div>
                  <div>
                    <p className="font-bold text-lg">내보내기 완료!</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      구글 시트에서 <strong>"{format === "gantt" ? (data as any)?.title + " 간트차트" : (data as any)?.title}"</strong> 시트를 확인하세요.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => { setStatus("idle"); setErrorMsg(""); }}>다시 내보내기</Button>
                    <Button onClick={onClose}>닫기</Button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Format selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">내보내기 형식</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setFormat("gantt")}
                        className={cn(
                          "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-left",
                          format === "gantt"
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/50 hover:border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Kanban className="w-6 h-6" />
                        <div>
                          <p className="text-sm font-bold">간트차트</p>
                          <p className="text-xs opacity-70 mt-0.5">날짜별 컬럼 + 색상 블록</p>
                        </div>
                      </button>
                      <button
                        onClick={() => setFormat("table")}
                        className={cn(
                          "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-left",
                          format === "table"
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/50 hover:border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <LayoutList className="w-6 h-6" />
                        <div>
                          <p className="text-sm font-bold">표 형식</p>
                          <p className="text-xs opacity-70 mt-0.5">전체 태스크 목록</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">웹 앱 URL</label>
                    <Input
                      placeholder="https://script.google.com/macros/s/.../exec"
                      value={webAppUrl}
                      onChange={(e) => { setWebAppUrl(e.target.value); setStatus("idle"); setErrorMsg(""); }}
                      className="font-mono text-xs"
                    />
                  </div>

                  {errorMsg && (
                    <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-sm text-red-400">
                      {errorMsg}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1">← 뒤로</Button>
                    <Button onClick={handleExport} disabled={!webAppUrl.trim() || status === "loading"} className="flex-1 gap-2">
                      {status === "loading"
                        ? <><Loader2 className="w-4 h-4 animate-spin" /> 내보내는 중...</>
                        : <>구글 시트로 내보내기</>
                      }
                    </Button>
                  </div>

                  <p className="text-xs text-muted-foreground text-center">
                    URL은 저장되지 않아요. 매번 입력하거나 즐겨찾기 해두세요.
                  </p>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
