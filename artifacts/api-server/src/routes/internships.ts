import { Router, type IRouter } from "express";
import { db, internshipsTable, companiesTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import {
  ListInternshipsQueryParams,
  CreateInternshipBody,
  GetInternshipParams,
  UpdateInternshipParams,
  UpdateInternshipBody,
  DeleteInternshipParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/internships", async (req, res) => {
  const query = ListInternshipsQueryParams.parse(req.query);
  const rows = await db
    .select({
      id: internshipsTable.id,
      companyId: internshipsTable.companyId,
      companyName: companiesTable.name,
      title: internshipsTable.title,
      description: internshipsTable.description,
      location: internshipsTable.location,
      type: internshipsTable.type,
      duration: internshipsTable.duration,
      stipend: internshipsTable.stipend,
      skills: internshipsTable.skills,
      status: internshipsTable.status,
      deadline: internshipsTable.deadline,
      createdAt: internshipsTable.createdAt,
    })
    .from(internshipsTable)
    .leftJoin(companiesTable, eq(internshipsTable.companyId, companiesTable.id));

  let results = rows;
  if (query.search) {
    const s = query.search.toLowerCase();
    results = results.filter(
      (r) =>
        r.title.toLowerCase().includes(s) ||
        r.companyName?.toLowerCase().includes(s) ||
        r.description.toLowerCase().includes(s)
    );
  }
  if (query.companyId) {
    results = results.filter((r) => r.companyId === Number(query.companyId));
  }
  if (query.status) {
    results = results.filter((r) => r.status === query.status);
  }

  res.json(results.map((r) => ({ ...r, companyName: r.companyName ?? "", createdAt: r.createdAt.toISOString() })));
});

router.post("/internships", async (req, res) => {
  const body = CreateInternshipBody.parse(req.body);
  const [internship] = await db.insert(internshipsTable).values({ ...body, status: "open" }).returning();
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, internship.companyId));
  res.status(201).json({
    ...internship,
    companyName: company?.name ?? "",
    createdAt: internship.createdAt.toISOString(),
  });
});

router.get("/internships/:id", async (req, res) => {
  const { id } = GetInternshipParams.parse({ id: Number(req.params.id) });
  const rows = await db
    .select({
      id: internshipsTable.id,
      companyId: internshipsTable.companyId,
      companyName: companiesTable.name,
      title: internshipsTable.title,
      description: internshipsTable.description,
      location: internshipsTable.location,
      type: internshipsTable.type,
      duration: internshipsTable.duration,
      stipend: internshipsTable.stipend,
      skills: internshipsTable.skills,
      status: internshipsTable.status,
      deadline: internshipsTable.deadline,
      createdAt: internshipsTable.createdAt,
    })
    .from(internshipsTable)
    .leftJoin(companiesTable, eq(internshipsTable.companyId, companiesTable.id))
    .where(eq(internshipsTable.id, id));
  if (!rows[0]) return res.status(404).json({ error: "Internship not found" });
  res.json({ ...rows[0], companyName: rows[0].companyName ?? "", createdAt: rows[0].createdAt.toISOString() });
});

router.patch("/internships/:id", async (req, res) => {
  const { id } = UpdateInternshipParams.parse({ id: Number(req.params.id) });
  const body = UpdateInternshipBody.parse(req.body);
  const [internship] = await db.update(internshipsTable).set(body).where(eq(internshipsTable.id, id)).returning();
  if (!internship) return res.status(404).json({ error: "Internship not found" });
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, internship.companyId));
  res.json({ ...internship, companyName: company?.name ?? "", createdAt: internship.createdAt.toISOString() });
});

router.delete("/internships/:id", async (req, res) => {
  const { id } = DeleteInternshipParams.parse({ id: Number(req.params.id) });
  await db.delete(internshipsTable).where(eq(internshipsTable.id, id));
  res.status(204).send();
});

export default router;
