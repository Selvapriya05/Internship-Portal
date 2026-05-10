import { Router, type IRouter } from "express";
import { db, milestonesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListMilestonesQueryParams,
  CreateMilestoneBody,
  UpdateMilestoneParams,
  UpdateMilestoneBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/milestones", async (req, res) => {
  const query = ListMilestonesQueryParams.parse(req.query);
  let results = await db.select().from(milestonesTable);
  if (query.applicationId) {
    results = results.filter((m) => m.applicationId === Number(query.applicationId));
  }
  res.json(results.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })));
});

router.post("/milestones", async (req, res) => {
  const body = CreateMilestoneBody.parse(req.body);
  const [milestone] = await db.insert(milestonesTable).values({ ...body, status: "pending" }).returning();
  res.status(201).json({ ...milestone, createdAt: milestone.createdAt.toISOString() });
});

router.patch("/milestones/:id", async (req, res) => {
  const { id } = UpdateMilestoneParams.parse({ id: Number(req.params.id) });
  const body = UpdateMilestoneBody.parse(req.body);
  const [milestone] = await db.update(milestonesTable).set(body).where(eq(milestonesTable.id, id)).returning();
  if (!milestone) return res.status(404).json({ error: "Milestone not found" });
  res.json({ ...milestone, createdAt: milestone.createdAt.toISOString() });
});

export default router;
