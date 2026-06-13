import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import machinesRouter from "./machines";
import pricingRouter from "./pricing";
import printJobsRouter from "./printJobs";
import transactionsRouter from "./transactions";
import dashboardRouter from "./dashboard";
import referralCodesRouter from "./referralCodes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(machinesRouter);
router.use(pricingRouter);
router.use(printJobsRouter);
router.use(transactionsRouter);
router.use(dashboardRouter);
router.use(referralCodesRouter);

export default router;
