import React, { useMemo } from "react";
import type { WBSGenerateResponse } from "@workspace/api-client-react";
import { format, addDays, differenceInDays, parseISO, isWeekend, isValid } from "date-fns";

function safeParseISO(str: string | null | undefined): Date | null {
  if (!str) return null;
  try {
    const d = parseISO(str);
    return isValid(d) ? d : null;
  } catch {
    return null;
  }
}

export function GanttChart({ data }: { data: WBSGenerateResponse }) {
  const colors = ['bg-primary', 'bg-accent-2', 'bg-amber-500', 'bg-blue-500', 'bg-purple-500', 'bg-pink-500'];

  const { allTasks, days, minDate } = useMemo(() => {
    const tasks: any[] = [];
    let earliest: Date | null = null;
    let latest: Date | null = null;

    data.categories.forEach((cat, cIdx) => {
      tasks.push({ isCat: true, name: `${cat.emoji ?? ''} ${cat.name}`, id: cat.id });
      cat.tasks.forEach(t => {
        const start = safeParseISO(t.start);
        const end = safeParseISO(t.end);
        if (start && (!earliest || start < earliest)) earliest = start;
        if (end && (!latest || end > latest)) latest = end;
        tasks.push({ ...t, isCat: false, colorIdx: cIdx % colors.length, parsedStart: start, parsedEnd: end });
      });
    });

    if (!earliest || !latest || tasks.length === 0) return { allTasks: [], days: [], minDate: new Date() };

    const paddedEarliest = addDays(earliest, -2);
    const paddedLatest = addDays(latest, 2);

    const totalDays = differenceInDays(paddedLatest, paddedEarliest) + 1;
    const daysArr = Array.from({ length: totalDays }).map((_, i) => addDays(paddedEarliest, i));

    return { allTasks: tasks, days: daysArr, minDate: paddedEarliest };
  }, [data]);

  if (allTasks.length === 0) return (
    <div className="p-8 text-center text-muted-foreground">날짜 정보가 없습니다.</div>
  );

  return (
    <div className="w-full overflow-x-auto border border-border/50 rounded-xl bg-surface">
      <div className="min-w-max">
        {/* Header */}
        <div className="flex border-b border-border bg-surface-2/50 sticky top-0 z-10">
          <div className="w-[280px] shrink-0 border-r border-border p-3 text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center bg-surface-2/50">
            태스크
          </div>
          <div className="flex">
            {days.map((day, i) => (
              <div
                key={i}
                className={`w-[36px] shrink-0 border-r border-border/30 p-2 text-center text-[10px] ${isWeekend(day) ? 'bg-destructive/5 text-destructive/80' : 'text-muted-foreground'}`}
              >
                <div className="font-bold">{format(day, 'd')}</div>
                <div className="opacity-50">{format(day, 'M')}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Rows */}
        <div className="relative">
          {allTasks.map((t, i) => {
            if (t.isCat) {
              return (
                <div key={`cat-${t.id}-${i}`} className="flex border-b border-border/50 bg-background/30">
                  <div className="w-[280px] shrink-0 border-r border-border p-3 text-sm font-bold text-foreground sticky left-0 bg-background/95 backdrop-blur z-10">
                    {t.name}
                  </div>
                  <div className="flex">
                    {days.map((day, di) => (
                      <div key={di} className={`w-[36px] shrink-0 border-r border-border/10 ${isWeekend(day) ? 'bg-destructive/5' : ''}`} />
                    ))}
                  </div>
                </div>
              );
            }

            const start: Date | null = t.parsedStart;
            const end: Date | null = t.parsedEnd;

            const startIdx = start ? differenceInDays(start, minDate) : -1;
            const duration = (start && end) ? Math.max(1, differenceInDays(end, start) + 1) : 1;

            const colorClass = colors[t.colorIdx] ?? 'bg-primary';
            const borderClass = colorClass.replace('bg-', 'border-');
            const textClass = colorClass.replace('bg-', 'text-');

            return (
              <div key={`task-${t.id}-${i}`} className="flex border-b border-border/30 hover:bg-surface-2/30 transition-colors group">
                <div
                  className="w-[280px] shrink-0 border-r border-border p-3 text-xs text-foreground/80 truncate pl-6 sticky left-0 bg-surface group-hover:bg-surface-2/50 z-10"
                  title={t.sub || t.main || ''}
                >
                  {t.sub || t.main || ''}
                </div>
                <div className="flex relative">
                  {days.map((day, di) => (
                    <div key={di} className={`w-[36px] shrink-0 border-r border-border/10 ${isWeekend(day) ? 'bg-destructive/5' : ''}`} />
                  ))}
                  {startIdx >= 0 && (
                    <div
                      className={`absolute top-2 bottom-2 rounded-md opacity-80 border ${borderClass} flex items-center px-2 overflow-hidden shadow-sm`}
                      style={{
                        left: `${startIdx * 36 + 4}px`,
                        width: `${duration * 36 - 8}px`,
                        backgroundColor: colorClass.includes('primary') ? 'rgba(108,99,255,0.15)'
                          : colorClass.includes('accent-2') ? 'rgba(0,212,170,0.15)'
                          : colorClass.includes('amber') ? 'rgba(245,158,11,0.15)'
                          : colorClass.includes('blue') ? 'rgba(59,130,246,0.15)'
                          : colorClass.includes('purple') ? 'rgba(168,85,247,0.15)'
                          : 'rgba(236,72,153,0.15)',
                      }}
                    >
                      <span className={`text-[10px] font-bold truncate ${textClass}`}>
                        {t.owner ?? ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
