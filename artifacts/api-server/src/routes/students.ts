import { Router, type IRouter } from "express";
import { db, studentsTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";
import {
  ListStudentsQueryParams,
  CreateStudentBody,
  GetStudentParams,
  UpdateStudentParams,
  UpdateStudentBody,
  DeleteStudentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/students", async (req, res) => {
  const query = ListStudentsQueryParams.parse(req.query);
  let results = await db.select().from(studentsTable);
  if (query.search) {
    results = await db
      .select()
      .from(studentsTable)
      .where(
        or(
          ilike(studentsTable.name, `%${query.search}%`),
          ilike(studentsTable.email, `%${query.search}%`),
          ilike(studentsTable.university, `%${query.search}%`)
        )
      );
  }
  if (query.status) {
    results = results.filter((s) => s.status === query.status);
  }
  res.json(
    results.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    }))
  );
});

router.post("/students", async (req, res) => {
  const body = CreateStudentBody.parse(req.body);
  const [student] = await db.insert(studentsTable).values({ ...body, status: "active" }).returning();
  res.status(201).json({ ...student, createdAt: student.createdAt.toISOString() });
});

router.get("/students/:id", async (req, res) => {
  const { id } = GetStudentParams.parse({ id: Number(req.params.id) });
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id));
  if (!student) return res.status(404).json({ error: "Student not found" });
  res.json({ ...student, createdAt: student.createdAt.toISOString() });
});

router.patch("/students/:id", async (req, res) => {
  const { id } = UpdateStudentParams.parse({ id: Number(req.params.id) });
  const body = UpdateStudentBody.parse(req.body);
  const [student] = await db.update(studentsTable).set(body).where(eq(studentsTable.id, id)).returning();
  if (!student) return res.status(404).json({ error: "Student not found" });
  res.json({ ...student, createdAt: student.createdAt.toISOString() });
});

router.delete("/students/:id", async (req, res) => {
  const { id } = DeleteStudentParams.parse({ id: Number(req.params.id) });
  await db.delete(studentsTable).where(eq(studentsTable.id, id));
  res.status(204).send();
});

export default router;
