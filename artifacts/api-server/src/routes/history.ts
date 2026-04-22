import { Router, type IRouter } from "express";
import { db, qaHistoryTable, wbsHistoryTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/history/qa", async (req, res) => {
  try {
    const items = await db
      .select({
        id: qaHistoryTable.id,
        url: qaHistoryTable.url,
        score: qaHistoryTable.score,
        summary: qaHistoryTable.summary,
        createdAt: qaHistoryTable.createdAt,
      })
      .from(qaHistoryTable)
      .orderBy(desc(qaHistoryTable.createdAt))
      .limit(50);

    res.json(items);
  } catch (err) {
    req.log.error({ err }, "List QA history error");
    res.status(500).json({ error: "히스토리를 불러오는 중 오류가 발생했습니다" });
  }
});

router.get("/history/wbs", async (req, res) => {
  try {
    const items = await db
      .select({
        id: wbsHistoryTable.id,
        title: wbsHistoryTable.title,
        period: wbsHistoryTable.period,
        createdAt: wbsHistoryTable.createdAt,
      })
      .from(wbsHistoryTable)
      .orderBy(desc(wbsHistoryTable.createdAt))
      .limit(50);

    res.json(items);
  } catch (err) {
    req.log.error({ err }, "List WBS history error");
    res.status(500).json({ error: "히스토리를 불러오는 중 오류가 발생했습니다" });
  }
});

router.get("/history/qa/:id/result", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const [item] = await db
      .select()
      .from(qaHistoryTable)
      .where(eq(qaHistoryTable.id, id))
      .limit(1);

    if (!item) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({ ...JSON.parse(item.resultJson), savedId: item.id, url: item.url, input: JSON.parse(item.inputJson ?? "{}") });
  } catch (err) {
    req.log.error({ err }, "Get QA history result error");
    res.status(500).json({ error: "데이터를 불러오는 중 오류가 발생했습니다" });
  }
});

router.get("/history/wbs/:id/result", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const [item] = await db
      .select()
      .from(wbsHistoryTable)
      .where(eq(wbsHistoryTable.id, id))
      .limit(1);

    if (!item) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({ ...JSON.parse(item.resultJson), savedId: item.id, input: JSON.parse(item.inputJson ?? "{}") });
  } catch (err) {
    req.log.error({ err }, "Get WBS history result error");
    res.status(500).json({ error: "데이터를 불러오는 중 오류가 발생했습니다" });
  }
});

router.delete("/history/qa/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const result = await db
      .delete(qaHistoryTable)
      .where(eq(qaHistoryTable.id, id))
      .returning({ id: qaHistoryTable.id });

    if (result.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Delete QA history error");
    res.status(500).json({ error: "삭제 중 오류가 발생했습니다" });
  }
});

router.delete("/history/wbs/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const result = await db
      .delete(wbsHistoryTable)
      .where(eq(wbsHistoryTable.id, id))
      .returning({ id: wbsHistoryTable.id });

    if (result.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Delete WBS history error");
    res.status(500).json({ error: "삭제 중 오류가 발생했습니다" });
  }
});

export default router;
