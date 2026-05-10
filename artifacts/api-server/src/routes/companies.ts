import { Router, type IRouter } from "express";
import { db, companiesTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";
import {
  ListCompaniesQueryParams,
  CreateCompanyBody,
  GetCompanyParams,
  UpdateCompanyParams,
  UpdateCompanyBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/companies", async (req, res) => {
  const query = ListCompaniesQueryParams.parse(req.query);
  let results = await db.select().from(companiesTable);
  if (query.search) {
    results = await db
      .select()
      .from(companiesTable)
      .where(
        or(
          ilike(companiesTable.name, `%${query.search}%`),
          ilike(companiesTable.industry, `%${query.search}%`)
        )
      );
  }
  if (query.industry) {
    results = results.filter((c) => c.industry === query.industry);
  }
  res.json(results.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })));
});

router.post("/companies", async (req, res) => {
  const body = CreateCompanyBody.parse(req.body);
  const [company] = await db.insert(companiesTable).values({ ...body, status: "active" }).returning();
  res.status(201).json({ ...company, createdAt: company.createdAt.toISOString() });
});

router.get("/companies/:id", async (req, res) => {
  const { id } = GetCompanyParams.parse({ id: Number(req.params.id) });
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, id));
  if (!company) return res.status(404).json({ error: "Company not found" });
  res.json({ ...company, createdAt: company.createdAt.toISOString() });
});

router.patch("/companies/:id", async (req, res) => {
  const { id } = UpdateCompanyParams.parse({ id: Number(req.params.id) });
  const body = UpdateCompanyBody.parse(req.body);
  const [company] = await db.update(companiesTable).set(body).where(eq(companiesTable.id, id)).returning();
  if (!company) return res.status(404).json({ error: "Company not found" });
  res.json({ ...company, createdAt: company.createdAt.toISOString() });
});

export default router;
