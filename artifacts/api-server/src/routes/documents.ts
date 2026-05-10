import { Router, type IRouter } from "express";
import { db, documentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListDocumentsQueryParams,
  CreateDocumentBody,
  GetDocumentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/documents", async (req, res) => {
  const query = ListDocumentsQueryParams.parse(req.query);
  let results = await db.select().from(documentsTable);
  if (query.applicationId) {
    results = results.filter((d) => d.applicationId === Number(query.applicationId));
  }
  if (query.type) {
    results = results.filter((d) => d.type === query.type);
  }
  res.json(results.map((d) => ({ ...d, uploadedAt: d.uploadedAt.toISOString() })));
});

router.post("/documents", async (req, res) => {
  const body = CreateDocumentBody.parse(req.body);
  const [doc] = await db.insert(documentsTable).values(body).returning();
  res.status(201).json({ ...doc, uploadedAt: doc.uploadedAt.toISOString() });
});

router.get("/documents/:id", async (req, res) => {
  const { id } = GetDocumentParams.parse({ id: Number(req.params.id) });
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) return res.status(404).json({ error: "Document not found" });
  res.json({ ...doc, uploadedAt: doc.uploadedAt.toISOString() });
});

export default router;
