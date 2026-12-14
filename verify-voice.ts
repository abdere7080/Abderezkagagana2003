import { Router, type IRouter, type RequestHandler } from "express";
import multer from "multer";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  VerifyVoiceBody,
  VerifyVoiceResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});
const firebaseSigningKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

const requireFirebaseUser: RequestHandler = async (req, res, next) => {
  const projectId = process.env["FIREBASE_PROJECT_ID"];
  const authorization = req.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token) {
    res.status(401).json({ error: "Sign in to verify a recording." });
    return;
  }
  if (!projectId) {
    req.log.error("FIREBASE_PROJECT_ID is not configured");
    res.status(503).json({ error: "Authentication is not configured." });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, firebaseSigningKeys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      maxTokenAge: "1 hour",
    });
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      res.status(401).json({ error: "Invalid sign-in token." });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: "Your session expired. Please sign in again." });
  }
};

function normalizeWords(value: string): string[] {
  return value
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function similarity(expected: string, actual: string): number {
  const expectedWords = normalizeWords(expected);
  const actualWords = normalizeWords(actual);
  if (expectedWords.length === 0 || actualWords.length === 0) return 0;

  let previous = Array.from(
    { length: actualWords.length + 1 },
    (_value, index) => index,
  );

  for (let row = 1; row <= expectedWords.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= actualWords.length; column += 1) {
      const substitutionCost =
        expectedWords[row - 1] === actualWords[column - 1] ? 0 : 1;
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + substitutionCost,
      );
    }
    previous = current;
  }

  const distance = previous[actualWords.length];
  return Math.max(
    0,
    1 - distance / Math.max(expectedWords.length, actualWords.length),
  );
}

router.post(
  "/voice/verify",
  requireFirebaseUser,
  (req, res, next) => {
    upload.single("audio")(req, res, (error: unknown) => {
      if (error instanceof multer.MulterError) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        res.status(status).json({
          error:
            status === 413
              ? "Recording must be 8 MB or smaller."
              : "A single audio recording is required.",
        });
        return;
      }
      if (error) {
        next(error);
        return;
      }
      next();
    });
  },
  async (req, res): Promise<void> => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "Audio recording is required." });
      return;
    }

    const fileBytes = Uint8Array.from(file.buffer);
    const parsed = VerifyVoiceBody.safeParse({
      audio: new Blob([fileBytes], { type: file.mimetype }),
      expectedText: req.body.expectedText,
    });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const apiKey = process.env["GROQ_API_KEY"];
    if (!apiKey) {
      req.log.error("GROQ_API_KEY is not configured");
      res.status(503).json({ error: "Voice verification is not configured." });
      return;
    }

    const form = new FormData();
    form.append(
      "file",
      new Blob([fileBytes], { type: file.mimetype }),
      file.originalname || "recording.webm",
    );
    form.append("model", "whisper-large-v3");
    form.append("response_format", "json");
    form.append("temperature", "0");

    const upstream = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      },
    );

    if (!upstream.ok) {
      req.log.error(
        { status: upstream.status },
        "Speech transcription provider rejected the recording",
      );
      res.status(502).json({ error: "Could not transcribe this recording." });
      return;
    }

    const transcription = (await upstream.json()) as { text?: unknown };
    const transcript =
      typeof transcription.text === "string" ? transcription.text.trim() : "";
    if (!transcript) {
      res.status(502).json({ error: "No speech was detected in the recording." });
      return;
    }

    const score = similarity(parsed.data.expectedText, transcript);
    const result = VerifyVoiceResponse.parse({
      transcript,
      similarity: Math.round(score * 100) / 100,
      matched: score >= 0.8,
    });
    res.json(result);
  },
);

export default router;
