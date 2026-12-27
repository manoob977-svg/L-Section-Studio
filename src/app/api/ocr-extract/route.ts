import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitClientIp } from "@/lib/rate-limit";
import { getCurrentAccessContext } from "@/lib/server-access";
import { OcrExtractionResponseSchema } from "@/types/l-section";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const EXTRACTION_SYSTEM_PROMPT = `You are a Principal Civil & Irrigation Engineer specializing in Punjab Irrigation Department L-Section (Longitudinal Section) design drawings and hydraulic statements.

Extract the canal / distributary / drain design table from the provided PDF or image into STRICT JSON matching this exact structure:
{
  "title": "string (channel/distributary name if visible, else 'Extracted L-Section Design')",
  "channel_type": "string (e.g. 'Distributary', 'Minor', 'Branch Canal', 'Main Canal', 'Surface Drain')",
  "begin_rd": number,
  "finish_rd": number,
  "default_interval": 250,
  "notes": "string (brief extraction caveats if any)",
  "reaches": [
    {
      "reach_no": integer (1, 2, 3...),
      "from_rd": number (convert RD notation like '11+400' or '11,400' to plain feet number 11400),
      "to_rd": number (convert RD notation like '13+884' to 13884),
      "q_cusecs": number (discharge Q in cusecs),
      "bed_level": number (starting Bed Level / RL at from_rd in ft),
      "slope_per_1000ft": number (bed slope per 1000 ft; if written as '1 in 5000' or '1:5000', convert to 1000/5000 = 0.2; if written as '0.20 per 1000' or '0.20‰', use 0.20),
      "bed_width": number (in ft),
      "fsd": number (Full Supply Depth in ft),
      "free_board": number (Free Board in ft),
      "bank_width": "string (e.g. '12 / 12' or '10 ft')",
      "side_slope": "string (e.g. '1.5:1' or '1:1')",
      "confidence_score": number between 0 and 1,
      "cell_confidences": {
        "from_rd": number between 0 and 1,
        "to_rd": number between 0 and 1,
        "q_cusecs": number between 0 and 1,
        "bed_level": number between 0 and 1,
        "slope_per_1000ft": number between 0 and 1,
        "bed_width": number between 0 and 1,
        "fsd": number between 0 and 1,
        "free_board": number between 0 and 1,
        "bank_width": number between 0 and 1,
        "side_slope": number between 0 and 1
      }
    }
  ]
}

Rules:
1. Return ONLY valid JSON (no markdown fences, no commentary).
2. Convert RD formats like "0+000" -> 0, "11+400" -> 11400, "13+884" -> 13884.
3. Flag any blurry, smudged, handwritten, or ambiguous cell with a confidence < 0.85 in cell_confidences and lower confidence_score accordingly.
4. Preserve reach ordering from upstream (head) to downstream (tail).`;

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Vision model did not return valid JSON.");
  }
}

async function callGeminiVision(
  base64Data: string,
  mimeType: string
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: EXTRACTION_SYSTEM_PROMPT },
            {
              inline_data: {
                mime_type: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini Vision API failed (${res.status}): ${errBody}`);
  }

  const payload = await res.json();
  const text = payload?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? "")
    .join("\n");

  if (!text) {
    throw new Error("Gemini Vision API returned an empty response.");
  }

  return extractJsonObject(text);
}

async function callOpenAiVision(
  base64Data: string,
  mimeType: string
): Promise<unknown> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  if (mimeType === "application/pdf") {
    throw new Error(
      "OpenAI Vision fallback supports JPEG/PNG/WEBP images. Use GEMINI_API_KEY for direct PDF extraction."
    );
  }

  const model = process.env.OPENAI_VISION_MODEL || "gpt-4o";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extract the L-Section design table into the strict JSON schema.",
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`OpenAI Vision API failed (${res.status}): ${errBody}`);
  }

  const payload = await res.json();
  const text = payload?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI Vision API returned an empty response.");
  }

  return extractJsonObject(text);
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getCurrentAccessContext();
    if (!ctx.authenticated) {
      return NextResponse.json(
        { error: "Please sign in to use AI Vision OCR." },
        { status: 401 }
      );
    }

    const rl = checkRateLimit(
      `ocr:${ctx.userEmail || getRateLimitClientIp(request.headers)}`,
      15,
      10 * 60 * 1000
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `OCR rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing 'file' upload in multipart form data." },
        { status: 400 }
      );
    }

    const mimeType = file.type.toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        {
          error: `Unsupported file type '${mimeType || "unknown"}'. Upload PDF, JPEG, PNG, or WEBP.`,
        },
        { status: 400 }
      );
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 25 MB limit." },
        { status: 400 }
      );
    }

    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasOpenAi = Boolean(process.env.OPENAI_API_KEY);

    if (!hasGemini && !hasOpenAi) {
      return NextResponse.json(
        {
          error:
            "No Vision LLM API key configured. Set GEMINI_API_KEY or OPENAI_API_KEY in Vercel/env settings.",
        },
        { status: 503 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");

    const rawParsed = hasGemini
      ? await callGeminiVision(base64Data, mimeType)
      : await callOpenAiVision(base64Data, mimeType);

    const validated = OcrExtractionResponseSchema.safeParse(rawParsed);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "OCR extraction returned data that failed schema validation.",
          issues: validated.error.flatten(),
        },
        { status: 422 }
      );
    }

    const data = validated.data;
    const reaches = data.reaches.map((r, idx) => ({
      id: `ocr-${Date.now()}-${idx + 1}`,
      ...r,
      sort_order: idx + 1,
    }));

    return NextResponse.json({
      title: data.title,
      channel_type: data.channel_type,
      begin_rd: data.begin_rd ?? reaches[0].from_rd,
      finish_rd: data.finish_rd ?? reaches[reaches.length - 1].to_rd,
      default_interval: data.default_interval,
      notes: data.notes,
      source_type: mimeType === "application/pdf" ? "ocr_pdf" : "ocr_image",
      reaches,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected OCR extraction failure.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
