import { Router, type IRouter } from "express";
import healthRouter from "./health";
import verifyVoiceRouter from "./verify-voice";

const router: IRouter = Router();

router.use(healthRouter);
router.use(verifyVoiceRouter);

export default router;
