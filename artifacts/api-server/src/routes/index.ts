import { Router, type IRouter } from "express";
import healthRouter from "./health";
import studentsRouter from "./students";
import companiesRouter from "./companies";
import internshipsRouter from "./internships";
import applicationsRouter from "./applications";
import milestonesRouter from "./milestones";
import documentsRouter from "./documents";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(studentsRouter);
router.use(companiesRouter);
router.use(internshipsRouter);
router.use(applicationsRouter);
router.use(milestonesRouter);
router.use(documentsRouter);
router.use(dashboardRouter);

export default router;
