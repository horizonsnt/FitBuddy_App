import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import foodsRouter from "./foods";
import diaryRouter from "./diary";
import exercisesRouter from "./exercises";
import weightRouter from "./weight";
import goalsRouter from "./goals";
import dashboardRouter from "./dashboard";
import activityRouter from "./activity";
import friendsRouter from "./friends";
import aiRouter from "./ai";
import favoritesRouter from "./favorites";
import achievementsRouter from "./achievements";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(foodsRouter);
router.use(diaryRouter);
router.use(exercisesRouter);
router.use(weightRouter);
router.use(goalsRouter);
router.use(dashboardRouter);
router.use(activityRouter);
router.use(friendsRouter);
router.use(aiRouter);
router.use(favoritesRouter);
router.use(achievementsRouter);

export default router;
