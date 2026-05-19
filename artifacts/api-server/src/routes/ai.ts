import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

router.post("/ai/scan-food", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { imageBase64 } = req.body as { imageBase64?: string };
  if (!imageBase64) {
    res.status(400).json({ error: "imageBase64 is required" });
    return;
  }

  const dataUrl = imageBase64.startsWith("data:")
    ? imageBase64
    : `data:image/jpeg;base64,${imageBase64}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are a nutrition expert. Analyze this food photo and return ONLY valid JSON (no markdown, no explanation) with this exact structure:
{
  "name": "English food name",
  "nameRo": "Romanian food name",
  "calories": <number per serving>,
  "protein": <grams per serving>,
  "carbs": <grams per serving>,
  "fat": <grams per serving>,
  "servingSize": <number>,
  "servingUnit": "g" or "ml" or "piece",
  "confidence": <0.0 to 1.0>
}
Estimate a realistic typical serving size. If multiple foods are visible, estimate the total meal. Be as accurate as possible with the nutrition values.`,
            },
            {
              type: "image_url",
              image_url: { url: dataUrl, detail: "high" },
            },
          ],
        },
      ],
      max_tokens: 300,
    });

    const text = response.choices[0]?.message?.content ?? "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.status(500).json({ error: "Could not parse AI response" });
      return;
    }

    const parsed = JSON.parse(jsonMatch[0]);

    res.json({
      name: String(parsed.name ?? "Unknown food"),
      nameRo: parsed.nameRo ? String(parsed.nameRo) : undefined,
      calories: Number(parsed.calories ?? 0),
      protein: Number(parsed.protein ?? 0),
      carbs: Number(parsed.carbs ?? 0),
      fat: Number(parsed.fat ?? 0),
      servingSize: Number(parsed.servingSize ?? 100),
      servingUnit: String(parsed.servingUnit ?? "g"),
      confidence: Math.min(1, Math.max(0, Number(parsed.confidence ?? 0.5))),
    });
  } catch (err) {
    req.log.error({ err }, "AI food scan failed");
    res.status(500).json({ error: "AI analysis failed" });
  }
});

export default router;
