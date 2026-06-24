import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

router.post("/ocr", async (req, res) => {
  if (!process.env.OPENAI_API_KEY) {
    res.status(503).json({ error: "Tính năng OCR chưa được cấu hình. Vui lòng thêm OPENAI_API_KEY." });
    return;
  }
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const { imageBase64, mimeType } = req.body as {
    imageBase64?: string;
    mimeType?: string;
  };

  if (!imageBase64 || !mimeType) {
    res.status(400).json({ error: "imageBase64 và mimeType là bắt buộc" });
    return;
  }

  const validMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!validMimes.includes(mimeType)) {
    res.status(400).json({ error: "Định dạng ảnh không được hỗ trợ. Dùng JPG, PNG, WebP." });
    return;
  }

  const prompt = `Bạn là công cụ nhận dạng đề thi trắc nghiệm. Hãy đọc ảnh này và trích xuất TẤT CẢ câu hỏi trắc nghiệm có trong ảnh.

Trả về JSON array với định dạng sau, KHÔNG kèm markdown hay text giải thích:
[
  {
    "question": "Nội dung câu hỏi",
    "A": "Nội dung đáp án A",
    "B": "Nội dung đáp án B",
    "C": "Nội dung đáp án C",
    "D": "Nội dung đáp án D",
    "correctAnswer": "A",
    "explanation": ""
  }
]

Lưu ý:
- correctAnswer chỉ được là "A", "B", "C" hoặc "D"
- Nếu không xác định được đáp án đúng, để correctAnswer là "A"
- explanation để trống ""
- Nếu không tìm thấy câu hỏi nào, trả về []
- Giữ nguyên tiếng Việt, không dịch hay thay đổi nội dung`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`,
                detail: "high",
              },
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "[]";

    let questions: unknown[];
    try {
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      questions = JSON.parse(cleaned);
    } catch {
      req.log.error({ content }, "Failed to parse OCR response");
      res.status(500).json({ error: "Không thể phân tích kết quả từ AI. Vui lòng thử lại." });
      return;
    }

    if (!Array.isArray(questions)) {
      res.status(500).json({ error: "Kết quả AI không đúng định dạng" });
      return;
    }

    const valid = questions.filter((q: unknown) => {
      if (typeof q !== "object" || q === null) return false;
      const obj = q as Record<string, unknown>;
      return (
        typeof obj.question === "string" &&
        typeof obj.A === "string" &&
        typeof obj.B === "string" &&
        typeof obj.C === "string" &&
        typeof obj.D === "string" &&
        ["A", "B", "C", "D"].includes(obj.correctAnswer as string)
      );
    });

    res.json({ questions: valid, total: valid.length });
  } catch (err) {
    req.log.error({ err }, "OCR request failed");
    res.status(500).json({ error: "Lỗi khi gọi AI. Vui lòng thử lại." });
  }
});

export default router;
