import { Router, type IRouter } from "express";
import { db, sharedQuizzesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

router.post("/share", async (req, res): Promise<void> => {
  const { subjectName, questions, chapters = [] } = req.body;

  if (
    !subjectName ||
    typeof subjectName !== "string" ||
    !Array.isArray(questions) ||
    questions.length === 0
  ) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }

  let accessCode = "";
  for (let attempts = 0; attempts < 10; attempts++) {
    accessCode = generateCode();
    const existing = await db
      .select({ id: sharedQuizzesTable.id })
      .from(sharedQuizzesTable)
      .where(eq(sharedQuizzesTable.accessCode, accessCode));
    if (existing.length === 0) break;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const [record] = await db
    .insert(sharedQuizzesTable)
    .values({
      accessCode,
      subjectName: subjectName.slice(0, 255),
      questions,
      chapters: Array.isArray(chapters) ? chapters : [],
      expiresAt,
    })
    .returning();

  req.log.info({ accessCode }, "Shared quiz created");
  res.status(201).json({ accessCode, id: record.id });
});

router.get("/share/:code", async (req, res): Promise<void> => {
  const rawCode = Array.isArray(req.params.code)
    ? req.params.code[0]
    : req.params.code;
  const code = rawCode.toUpperCase().trim();

  if (!/^[A-Z0-9]{4,8}$/.test(code)) {
    res.status(400).json({ error: "Mã không hợp lệ" });
    return;
  }

  const [record] = await db
    .select()
    .from(sharedQuizzesTable)
    .where(eq(sharedQuizzesTable.accessCode, code));

  if (!record) {
    res.status(404).json({ error: "Không tìm thấy đề thi với mã này" });
    return;
  }

  if (record.expiresAt && record.expiresAt < new Date()) {
    res.status(410).json({ error: "Đề thi đã hết hạn" });
    return;
  }

  res.json({
    subjectName: record.subjectName,
    questions: record.questions,
    chapters: record.chapters,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
  });
});

export default router;
