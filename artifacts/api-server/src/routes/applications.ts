import { Router, type IRouter } from "express";
import { db, applicationsTable, studentsTable, internshipsTable, companiesTable, activityTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListApplicationsQueryParams,
  CreateApplicationBody,
  GetApplicationParams,
  UpdateApplicationParams,
  UpdateApplicationBody,
  GetApplicationsByStatusResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichApplication(app: typeof applicationsTable.$inferSelect) {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, app.studentId));
  const rows = await db
    .select({ title: internshipsTable.title, companyName: companiesTable.name })
    .from(internshipsTable)
    .leftJoin(companiesTable, eq(internshipsTable.companyId, companiesTable.id))
    .where(eq(internshipsTable.id, app.internshipId));
  return {
    ...app,
    studentName: student?.name ?? "",
    internshipTitle: rows[0]?.title ?? "",
    companyName: rows[0]?.companyName ?? "",
    appliedAt: app.appliedAt.toISOString(),
    updatedAt: app.updatedAt.toISOString(),
  };
}

router.get("/applications/by-status", async (req, res) => {
  const apps = await db.select().from(applicationsTable);
  const counts: Record<string, number> = {};
  for (const app of apps) {
    counts[app.status] = (counts[app.status] || 0) + 1;
  }
  const result = Object.entries(counts).map(([status, count]) => ({ status, count }));
  res.json(result);
});

router.get("/applications", async (req, res) => {
  const query = ListApplicationsQueryParams.parse(req.query);
  let apps = await db.select().from(applicationsTable);
  if (query.studentId) apps = apps.filter((a) => a.studentId === Number(query.studentId));
  if (query.internshipId) apps = apps.filter((a) => a.internshipId === Number(query.internshipId));
  if (query.status) apps = apps.filter((a) => a.status === query.status);
  const enriched = await Promise.all(apps.map(enrichApplication));
  res.json(enriched);
});

router.post("/applications", async (req, res) => {
  const body = CreateApplicationBody.parse(req.body);
  const [app] = await db.insert(applicationsTable).values({ ...body, status: "submitted" }).returning();
  await db.insert(activityTable).values({
    type: "application_submitted",
    message: `New application submitted`,
    entityId: app.id,
    entityType: "application",
  });
  const enriched = await enrichApplication(app);
  res.status(201).json(enriched);
});

router.get("/applications/:id", async (req, res) => {
  const { id } = GetApplicationParams.parse({ id: Number(req.params.id) });
  const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));
  if (!app) return res.status(404).json({ error: "Application not found" });
  res.json(await enrichApplication(app));
});

router.patch("/applications/:id", async (req, res) => {
  const { id } = UpdateApplicationParams.parse({ id: Number(req.params.id) });
  const body = UpdateApplicationBody.parse(req.body);
  const [app] = await db
    .update(applicationsTable)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(applicationsTable.id, id))
    .returning();
  if (!app) return res.status(404).json({ error: "Application not found" });
  if (body.status) {
    await db.insert(activityTable).values({
      type: "status_changed",
      message: `Application status changed to ${body.status}`,
      entityId: app.id,
      entityType: "application",
    });
  }
  res.json(await enrichApplication(app));
});

export default router;
