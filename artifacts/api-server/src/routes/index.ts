import { Router, type IRouter } from "express";
import healthRouter from "./health";
import aiRouter from "./ai";
import historyRouter from "./history";

const router: IRouter = Router();

router.use(healthRouter);
router.use(aiRouter);
router.use(historyRouter);

export default router;
