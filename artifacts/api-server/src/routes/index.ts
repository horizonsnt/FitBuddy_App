import { Router, type IRouter } from "express";
import healthRouter from "./health";
import foodsRouter from "./foods";
import diaryRouter from "./diary";
import exercisesRouter from "./exercises";
import weightRouter from "./weight";
import goalsRouter from "./goals";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(foodsRouter);
router.use(diaryRouter);
router.use(exercisesRouter);
router.use(weightRouter);
router.use(goalsRouter);
router.use(dashboardRouter);

export default router;
