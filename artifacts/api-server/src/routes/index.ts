import { Router, type IRouter } from "express";
import healthRouter from "./health";
import runtimeRouter from "./runtime";
import botRouter from "./bot";
import setupRouter from "./setup";
import mt5Router from "./mt5";

const router: IRouter = Router();

router.use(healthRouter);
router.use(runtimeRouter);
router.use(botRouter);
router.use(setupRouter);
router.use(mt5Router);

export default router;
