import { Router, type IRouter } from "express";
import { db, studentsTable, companiesTable, internshipsTable, applicationsTable, activityTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/stats", async (req, res) => {
  const students = await db.select().from(studentsTable);
  const companies = await db.select().from(companiesTable);
  const internships = await db.select().from(internshipsTable);
  const applications = await db.select().from(applicationsTable);

  const activeApplications = applications.filter((a) =>
    ["submitted", "under_review", "approved"].includes(a.status)
  ).length;
  const completedApplications = applications.filter((a) => a.status === "completed").length;
  const approvedApplications = applications.filter((a) => a.status === "approved").length;
  const pendingApplications = applications.filter((a) =>
    ["submitted", "under_review"].includes(a.status)
  ).length;

  res.json({
    totalStudents: students.length,
    totalCompanies: companies.length,
    totalInternships: internships.length,
    totalApplications: applications.length,
    activeApplications,
    completedApplications,
    approvedApplications,
    pendingApplications,
  });
});

router.get("/dashboard/activity", async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const activity = await db
    .select()
    .from(activityTable)
    .orderBy(desc(activityTable.createdAt))
    .limit(limit);
  res.json(activity.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })));
});

export default router;
