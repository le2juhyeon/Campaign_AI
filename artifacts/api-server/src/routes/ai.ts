import { Router, type IRouter } from "express";
import { db, qaHistoryTable, wbsHistoryTable } from "@workspace/db";
import { AnalyzeQABody, GenerateWBSBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { eq } from "drizzle-orm";
import {
  isNonWorkingDay,
  nextBusinessDay,
  previousBusinessDay,
  listHolidaysInRange,
} from "../utils/koreanHolidays";

const router: IRouter = Router();

router.post("/ai/qa-analyze", async (req, res) => {
  const parsed = AnalyzeQABody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url, context, checks } = parsed.data;
  const pageContent: string | undefined = (req.body as any).pageContent;
  const hasContent = pageContent && pageContent.trim().length > 10;

  const contentSection = hasContent
    ? `\n\n[페이지 실제 텍스트/HTML 내용 — 이 내용을 기반으로 오탈자, 문구, 기능을 정밀 분석하세요]\n${pageContent!.slice(0, 8000)}`
    : `\n\n[페이지 내용 미제공 — URL 구조·도메인·경로 패턴과 컨텍스트를 바탕으로 전문가적 추론으로 분석]`;

  const prompt = `당신은 디지털 마케팅 랜딩페이지 QA 전문가 + 한국어 카피라이팅 에디터입니다.

URL: ${url}
컨텍스트: ${context || "없음"}
체크항목: ${checks.join(", ")}
${contentSection}

===== 분석 지침 =====

1. 선택된 체크항목 각각에 대해 섹션을 생성하세요.

2. "오탈자/문구" 항목이 선택된 경우:
   - 텍스트가 제공되면 실제 오타·맞춤법·띄어쓰기·어색한 표현을 직접 찾아 typos 배열에 담으세요.
   - 텍스트 미제공 시에도 마케팅 랜딩페이지에서 흔한 문구 오류 패턴을 경고로 제시하세요.
   - typos 배열: { original, corrected, context(주변문장), type("오타"|"띄어쓰기"|"문법"|"어색한표현") }

3. "기능 동작" 항목이 선택된 경우:
   - CTA 버튼 클릭 흐름, 폼 제출 프로세스, 에러 핸들링, 모달/팝업 동작을 점검하세요.
   - 필수 기능 누락(감사 페이지, 입력 유효성, 이중 제출 방지 등)을 실패로 표시하세요.

4. "전환 최적화" 항목이 선택된 경우:
   - 히어로 섹션 메시지 명확성, CTA 문구 강도, 사회적 증거(리뷰/수치) 유무를 평가하세요.
   - A/B 테스트 권장사항을 info로 제시하세요.

5. "링크 유효성" 항목이 선택된 경우:
   - 깨진 링크 가능성, 외부 링크 rel 속성, 앵커 링크 정합성을 점검하세요.

6. 기타 항목(SEO, 성능, 모바일, 트래킹 등)도 세부적으로 20개 이상 항목 포함.

===== 출력 형식 =====
아래 JSON만 반환 (코드블록·설명 없이):
{"score":85,"summary":"전체 요약","pass_count":10,"fail_count":2,"warn_count":3,"priority_fixes":["즉시 수정 항목1","항목2","항목3"],"typos":[{"original":"잘못된표현","corrected":"올바른표현","context":"주변 문장","type":"오타"}],"sections":[{"title":"섹션명","emoji":"🎯","items":[{"status":"pass","label":"항목명","detail":"구체적 설명"}]}]}

- status: pass/fail/warn/info
- typos는 오탈자 항목 선택 시에만 채우고, 없으면 빈 배열 []
- priority_fixes는 최대 5개, 가장 임팩트 큰 것부터
- 각 항목 detail은 구체적으로 (예: "버튼 클릭 후 감사 페이지 없음 → 전환 확인 불가")`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.choices[0]?.message?.content ?? "";
    const jsonText = text.replace(/```json\n?|```\n?/g, "").trim();
    const result = JSON.parse(jsonText);

    const [saved] = await db
      .insert(qaHistoryTable)
      .values({
        url,
        context: context ?? null,
        checks: checks.join(","),
        score: result.score,
        summary: result.summary,
        resultJson: JSON.stringify(result),
      })
      .returning({ id: qaHistoryTable.id });

    res.json({ ...result, savedId: saved?.id });
  } catch (err) {
    req.log.error({ err }, "QA analyze error");
    res.status(500).json({ error: "AI 분석 중 오류가 발생했습니다" });
  }
});

router.post("/ai/wbs-generate", async (req, res) => {
  const parsed = GenerateWBSBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { name, brand, template, startDate, launchDate, endDate, team, channels, overview } = parsed.data;
  const excludeNonWorkingDays: boolean = (req.body as any).excludeNonWorkingDays !== false; // default true

  const holidaysInRange = excludeNonWorkingDays ? listHolidaysInRange(startDate, endDate) : [];
  const holidayBlock = excludeNonWorkingDays
    ? `\n\n[영업일 규칙 — 반드시 준수]\n- 모든 태스크의 start, end는 평일(월~금)이어야 하며, 토/일 및 한국 공휴일은 제외하세요.\n- 기간 내 한국 공휴일: ${holidaysInRange.length > 0 ? holidaysInRange.join(", ") : "없음"}\n- 공휴일/주말은 작업일에 포함하지 말고, 자연스럽게 다음 영업일로 미루세요.`
    : "";

  const prompt = `당신은 디지털 마케팅 캠페인 PM 전문가입니다.
캠페인명:${name} / 브랜드:${brand ?? ""} / 유형:${template ?? "신제품 런칭"}
기간: ${startDate} ~ ${endDate} / 런칭일: ${launchDate ?? "미정"}
팀원(역할포함):${team ?? ""} / 채널:${channels ?? ""}
개요:${overview ?? ""}${holidayBlock}

팀원 입력 형식 안내: "이름(역할)" 또는 "이름" 형태로 입력됩니다. 예) 민지(기획/PM), 준호(디자인), 수아(개발).
각 태스크의 owner는 해당 태스크의 성격에 맞는 역할을 가진 팀원 이름만 적어주세요 (역할 표기 없이 이름만).

1.캠페인기획, 2.랜딩페이지기획, 3.디자인, 4.개발, 5.CRM, 6.광고운영 카테고리로 구성하세요.

아래 JSON만 반환 (코드블록,설명 없이):
{"title":"WBS 제목","period":"기간 요약","categories":[{"id":"1","name":"카테고리명","emoji":"🚀","tasks":[{"id":"1-1","main":"메인태스크","sub":"서브태스크","owner":"담당자이름","start":"YYYY-MM-DD","end":"YYYY-MM-DD","priority":"high","phase":"프리런칭"}]}]}

규칙: 날짜는 ${startDate}~${endDate} 범위, 각 태스크 owner는 이름만(역할 제외), 최소 6카테고리 25태스크 이상, priority는 high/medium/low, phase는 기획/프리런칭/본런칭/마무리 중 하나.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.choices[0]?.message?.content ?? "";
    const jsonText = text.replace(/```json\n?|```\n?/g, "").trim();
    const raw = JSON.parse(jsonText);

    // 영업일 보정: 시작일은 다음 영업일로, 종료일은 이전 영업일로 이동
    const fixStart = (d: string) => (excludeNonWorkingDays && isNonWorkingDay(d) ? nextBusinessDay(d) : d);
    const fixEnd = (s: string, e: string) => {
      if (!excludeNonWorkingDays || !isNonWorkingDay(e)) return e;
      const adjusted = previousBusinessDay(e);
      // 종료일이 시작일보다 빨라지면 시작일로 맞춤
      return adjusted < s ? s : adjusted;
    };

    // Sanitize - ensure all required fields exist and have correct types
    const result = {
      title: String(raw.title ?? name),
      period: String(raw.period ?? `${startDate} ~ ${endDate}`),
      categories: (Array.isArray(raw.categories) ? raw.categories : []).map((cat: any, ci: number) => ({
        id: String(cat.id ?? ci + 1),
        name: String(cat.name ?? `카테고리 ${ci + 1}`),
        emoji: String(cat.emoji ?? "📋"),
        tasks: (Array.isArray(cat.tasks) ? cat.tasks : []).map((t: any, ti: number) => {
          const rawStart = String(t.start ?? startDate);
          const rawEnd = String(t.end ?? endDate);
          const fixedStart = fixStart(rawStart);
          const fixedEnd = fixEnd(fixedStart, rawEnd);
          return {
            id: String(t.id ?? `${ci + 1}-${ti + 1}`),
            main: String(t.main ?? ""),
            sub: String(t.sub ?? ""),
            owner: String(t.owner ?? ""),
            start: fixedStart,
            end: fixedEnd,
            priority: ["high", "medium", "low"].includes(String(t.priority).toLowerCase())
              ? String(t.priority).toLowerCase()
              : "medium",
            phase: String(t.phase ?? "기획"),
          };
        }),
      })),
    };

    const [saved] = await db
      .insert(wbsHistoryTable)
      .values({
        title: result.title,
        period: result.period,
        inputJson: JSON.stringify(parsed.data),
        resultJson: JSON.stringify(result),
      })
      .returning({ id: wbsHistoryTable.id });

    res.json({ ...result, savedId: saved?.id });
  } catch (err) {
    req.log.error({ err }, "WBS generate error");
    res.status(500).json({ error: "WBS 생성 중 오류가 발생했습니다" });
  }
});

router.post("/wbs/export-sheets", async (req, res) => {
  const { webAppUrl, data } = req.body as { webAppUrl: string; data: unknown };
  if (!webAppUrl || typeof webAppUrl !== "string") {
    res.status(400).json({ error: "webAppUrl이 필요합니다" });
    return;
  }
  try {
    const upstream = await fetch(webAppUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      redirect: "follow",
    });

    const text = await upstream.text();

    // Google redirected to auth page → HTML returned
    if (text.trimStart().startsWith("<!") || text.trimStart().startsWith("<html")) {
      res.status(403).json({
        success: false,
        error: "구글 로그인 페이지로 리다이렉트됐습니다. 배포 시 '액세스 권한'을 '모든 사용자 (익명 포함)'로 설정해주세요.",
      });
      return;
    }

    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      json = { success: false, error: `예상치 못한 응답 형식입니다 (HTTP ${upstream.status}).` };
    }

    if (!upstream.ok && !json.error) {
      json = { success: false, error: `서버 오류 (HTTP ${upstream.status}). URL과 배포 설정을 확인해주세요.` };
    }

    res.status(upstream.ok ? 200 : 502).json(json);
  } catch (err: any) {
    req.log.error({ err }, "Google Sheets export error");
    const msg = err?.cause?.code === "ENOTFOUND" || err?.cause?.code === "ECONNREFUSED"
      ? "URL에 연결할 수 없습니다. 올바른 웹 앱 URL인지 확인해주세요."
      : "구글 시트 연결에 실패했습니다. 웹 앱 URL을 확인해주세요.";
    res.status(502).json({ success: false, error: msg });
  }
});

export default router;
