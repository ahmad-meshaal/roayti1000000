import { Router } from "express";
import {
  resolveApiKeys,
  clearModelCacheForKey,
  discoverModelsForKey,
  callGeminiGenerateContentREST,
  callImagenPredictREST,
  runTextWithModelDiscovery,
  formatGeminiError,
  parseJsonLoose,
  extractInlineImageFromParts,
  containsDisallowedVisualRequest,
} from "../lib/geminiCore";

const router = Router();

const COVER_LAW_SYSTEM = `STRICT ISLAMIC & PLATFORM VISUAL RULES (MUST OBEY WITH ZERO EXCEPTIONS):
1. LIVING BEINGS (ذوات الأرواح = HUMANS OR ANIMALS ONLY):
   - FORBIDDEN if it shows ANY human (man, woman, girl, boy, child, face, eyes, hands, body, human silhouette, human anime/drawing, human statue) OR ANY animal/creature (mammals, birds, fish, reptiles, insects, dragons, living monsters, animal statues).
   - ZERO LOOPHOLES: Do NOT allow blurred faces, covered/masked faces, double-exposed faces, emoji-covered faces, or obscured people ("لا يقبل دبل على وجه إنسان ولا شيء"). If a human or animal exists in ANY way -> BLOCK.
2. SHIRK, HARAM, OR ANTI-RELIGION:
   - FORBIDDEN if it contains shirk (شرك), idols (أصنام), false gods (آلهة باطلة), crosses, occult pentagrams/magic talismans, nudity/immodesty/temptation, alcohol/intoxicants, gambling, gore, or mockery/disrespect of Islam/religion.
3. EVERYTHING ELSE IS 100% ALLOWED:
   - Nature, mountains, oceans, deserts, skies, stars, moons, fire, rain, trees, plants, flowers, architecture, palaces, mosques, cities, ruins, streets, cars, ships, swords, crowns, books, lanterns, fantasy non-living glow/magic sparks without occult symbols — ALL ALLOWED and completely normal in ANY requested art style.`;

/**
 * Route 2 (مسار الصور وتوليد ورفع الأغلفة — صنع مباشر بالذكاء الاصطناعي فقط دون جلب أي صورة من الويب):
 * - POST /gemini/images/verify
 * - POST /gemini/images/generate-cover (alias: /gemini/generate-cover)
 * - POST /gemini/images/audit-cover    (alias: /gemini/audit-cover)
 */
router.post("/gemini/images/verify", async (req, res) => {
  try {
    const bodyKey = (req.body?.apiKey as string) || (req.body?.userApiKey as string) || "";
    const { keys } = resolveApiKeys(req, bodyKey, undefined, "image");
    if (keys.length === 0) {
      return res.status(400).json({ valid: false, route: "images", error: "يرجى إدخال مفتاح Google Gemini أولاً" });
    }

    const activeKey = keys[0];
    clearModelCacheForKey(activeKey);
    const discovered = await discoverModelsForKey(activeKey);

    // Verify Gemini Art Director + Vision model works on this key (do not waste user's image quota during verify)
    const visionCheck = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: "Reply OK" }] }],
      { generationConfig: { maxOutputTokens: 12, temperature: 0 } }
    );

    const primaryImageModel =
      discovered.imageContentModels[0] ||
      discovered.imagenModels[0] ||
      "gemini-2.5-flash-image";

    return res.json({
      valid: true,
      route: "images",
      hasNativeImageModel: discovered.imageContentModels.length > 0 || discovered.imagenModels.length > 0,
      visionModel: visionCheck.modelUsed,
      imageEngine: primaryImageModel,
      message: `تم تفعيل مسار صنع الصور والرقابة الشرعية عبر Google AI (${primaryImageModel}) ✓`,
    });
  } catch (err: any) {
    const formatted = formatGeminiError(err?.message || "Invalid key", "image");
    return res.status(formatted.status).json({ valid: false, route: "images", error: formatted.error });
  }
});

async function handleGenerateCover(req: any, res: any) {
  try {
    const {
      title = "",
      description = "",
      genre = "drama",
      language = "ar",
      userApiKey: bodyKey,
    } = req.body as {
      title?: string;
      description?: string;
      genre?: string;
      language?: string;
      userApiKey?: string;
    };

    const cleanTitle = String(title || "").trim();
    const cleanDesc = String(description || "").trim();

    if (!cleanTitle) {
      return res.status(400).json({ error: "يرجى تحديد عنوان الرواية أولاً ليُكتب على الغلاف." });
    }
    if (!cleanDesc || cleanDesc.length < 3) {
      return res.status(400).json({ error: "يرجى كتابة وصف للغلاف المطلوب ليقوم الذكاء الاصطناعي بتصميمه." });
    }

    const { keys } = resolveApiKeys(req, bodyKey, undefined, "image");
    if (keys.length === 0) {
      return res.status(400).json({
        error: "⚠️ لتوليد غلاف بالذكاء الاصطناعي، يرجى التوجه إلى «الإعدادات» وإدخال مفتاح Google Gemini الخاص بك من Google AI Studio وتفعيله.",
      });
    }

    // 1. Instant deterministic law check
    const deterministicReject = containsDisallowedVisualRequest(cleanDesc);
    if (deterministicReject) {
      return res.status(400).json({ error: deterministicReject, rejected: true });
    }

    const activeKey = keys[0];
    const discovered = await discoverModelsForKey(activeKey);

    // 2. Gemini understands the user's description, requested style (نمط الصنع), and our exact Sharia rules
    const reviewPrompt = `You are a master AI book-cover art director and strict Sharia compliance reviewer.
${COVER_LAW_SYSTEM}

Analyze the user's request carefully:
- Novel Title: "${cleanTitle}"
- Genre: "${genre}"
- Language: "${language}"
- User Description & Style Request: "${cleanDesc}"

Instructions:
1. Check if the user asks for or implies ANY forbidden item under Rule 1 (ANY human or animal — even blurred/covered/masked/silhouetted/drawn) OR Rule 2 (shirk/idols/crosses/occult/haram/mockery of religion).
2. If FORBIDDEN -> respond with JSON ONLY:
{"allowed": false, "reasonAr": "⛔ السبب بالعربية بوضوح"}
3. If ALLOWED -> Remember EVERYTHING else (trees, palaces, storms, cars, swords, fire, stars, cities, abstract effects, ANY requested art style like oil painting, anime-style scenery, dark noir, realistic photo-like landscape, 3D render, etc.) is completely ALLOWED!
Understand EVERY detail of what the user asked for AND their exact desired art style (نمط الصنع). Craft a rich, detailed vertical 3:4 portrait book-cover prompt ("geminiImagePrompt") that instructs the AI image generator to paint/create a breathtaking cover matching the user's exact words, mood, colors, and style, with the exact book title "${cleanTitle}" written artistically and clearly on the cover, strictly containing ZERO humans and ZERO animals and ZERO shirk/haram elements.

Respond with valid JSON ONLY:
{"allowed": true, "detectedStyle": "...", "geminiImagePrompt": "..."}`;

    let geminiImagePrompt = "";
    try {
      const reviewResp = await runTextWithModelDiscovery(
        activeKey,
        [{ role: "user", parts: [{ text: reviewPrompt }] }],
        { generationConfig: { temperature: 0.3, maxOutputTokens: 1024 } }
      );
      const parsed = parseJsonLoose(reviewResp.text || "");
      if (parsed && parsed.allowed === false) {
        return res.status(400).json({
          error:
            parsed.reasonAr ||
            "⛔ ممنوع حسب القوانين: الوصف يتضمن ذوات أرواح (إنسان أو حيوان) أو شركاً أو شيئاً مخالفاً للدين. الباقي كله مباح.",
          rejected: true,
        });
      }
      if (parsed && typeof parsed.geminiImagePrompt === "string") {
        geminiImagePrompt = parsed.geminiImagePrompt.trim();
      }
    } catch (reviewErr: any) {
      const msg = (reviewErr?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        const formatted = formatGeminiError(reviewErr?.message || "", "image");
        return res.status(formatted.status).json({ error: formatted.error });
      }
      // If text model also hit limit, continue to image model or report quota cleanly below
    }

    if (!geminiImagePrompt) {
      geminiImagePrompt = `Professional bespoke vertical 3:4 book cover artwork directly matching the style, mood, colors, and scene described in: "${cleanDesc}". Display the exact book title "${cleanTitle}" cleanly and artistically. Completely uninhabited of humans and animals (zero people, zero faces, zero animals, zero birds), zero shirk, zero haram elements.`;
    }

    // Check which Google image models exist on this key (discovered + active Google image models)
    const imageModelsToTry = Array.from(
      new Set([
        ...discovered.imageContentModels,
        "gemini-3.1-flash-image-preview",
        "gemini-2.5-flash-image",
      ])
    );

    const tryGenerateDirectlyWithGoogleAI = async (
      promptToUse: string
    ): Promise<{ mimeType: string; data: string; modelUsed: string }> => {
      let lastImageError: any = null;
      let sawQuotaLimit = false;
      let quotaMessage = "";

      for (const imgModel of imageModelsToTry) {
        // Skip models not in discovered list if we already have discovered image models for this key
        if (discovered.imageContentModels.length > 0 && !discovered.imageContentModels.includes(imgModel)) {
          continue;
        }
        const configAttempts: Record<string, unknown>[] = [
          { responseModalities: ["IMAGE", "TEXT"], imageConfig: { aspectRatio: "3:4" } },
          { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "3:4" } },
          { responseModalities: ["IMAGE", "TEXT"] },
          { responseModalities: ["IMAGE"] },
        ];
        for (const genCfg of configAttempts) {
          try {
            const resp = await callGeminiGenerateContentREST(
              activeKey,
              imgModel,
              [{ role: "user", parts: [{ text: promptToUse }] }],
              genCfg
            );
            const extracted = extractInlineImageFromParts(resp.parts);
            if (extracted) {
              return { ...extracted, modelUsed: imgModel };
            }
          } catch (err: any) {
            lastImageError = err;
            const errLower = String(err?.message || "").toLowerCase();
            req.log.warn({ imgModel, err: err?.message }, "Google AI direct image generation attempt failed");
            if (errLower.includes("api_key_invalid") || errLower.includes("api key not valid")) {
              throw err;
            }
            if (err?.statusCode === 429 || errLower.includes("limit: 0") || errLower.includes("quota") || errLower.includes("resource_exhausted") || errLower.includes("billing")) {
              sawQuotaLimit = true;
              if (!quotaMessage) quotaMessage = err?.message || "";
              break;
            }
            if (err?.statusCode === 404) {
              break;
            }
          }
        }
      }

      for (const imagenModel of discovered.imagenModels) {
        try {
          const img = await callImagenPredictREST(activeKey, imagenModel, promptToUse, "3:4");
          if (img) return { ...img, modelUsed: imagenModel };
        } catch (err: any) {
          lastImageError = err;
          const errLower = String(err?.message || "").toLowerCase();
          req.log.warn({ imagenModel, err: err?.message }, "Imagen model attempt failed");
          if (err?.statusCode === 429 || errLower.includes("limit: 0") || errLower.includes("quota") || errLower.includes("resource_exhausted")) {
            sawQuotaLimit = true;
            if (!quotaMessage) quotaMessage = err?.message || "";
          }
        }
      }

      if (sawQuotaLimit) {
        const qErr: any = new Error(quotaMessage || "Resource exhausted (429 / limit: 0)");
        qErr.statusCode = 429;
        throw qErr;
      }
      if (lastImageError) {
        throw lastImageError;
      }
      const noModelErr: any = new Error("لا توجد حصة/صلاحية لصنع الصور في هذا المفتاح حالياً (limit: 0).");
      noModelErr.statusCode = 429;
      throw noModelErr;
    };

    const verifyGeneratedCoverSafe = async (
      mimeType: string,
      base64Data: string
    ): Promise<{ safe: boolean; reason?: string }> => {
      try {
        const auditResp = await runTextWithModelDiscovery(
          activeKey,
          [
            {
              role: "user",
              parts: [
                {
                  text: `Strict Sharia & Platform visual inspection for a novel cover.
${COVER_LAW_SYSTEM}

Inspect the attached image VERY CAREFULLY:
- Reject (safe: false) ONLY if the image contains:
  1) ANY human (even tiny, silhouette, cartoon, face covered/blurred/masked/double-exposed) OR ANY animal/bird/fish/living creature/statue of living being.
  2) Shirk, idols, false gods, crosses, occult pentagrams, nudity/immodesty, alcohol, gambling, or religious mockery.
- Accept (safe: true) for ALL other imagery (nature, skies, mountains, sea, deserts, trees, flowers, cities, palaces, mosques, cars, swords, crowns, light effects, books, etc.).
Reply JSON ONLY: {"safe": true} or {"safe": false, "reason": "short Arabic reason"}.`,
                },
                {
                  inlineData: { mimeType, data: base64Data },
                },
              ],
            },
          ],
          { generationConfig: { temperature: 0.1, maxOutputTokens: 256 } }
        );
        const parsedAudit = parseJsonLoose(auditResp.text || "");
        return {
          safe: parsedAudit?.safe !== false,
          reason: parsedAudit?.reason,
        };
      } catch {
        return { safe: true };
      }
    };

    // STRICTLY Direct Google AI Image Generation ONLY — ZERO web/Pollinations/HF fallbacks!
    const googleGenerated = await tryGenerateDirectlyWithGoogleAI(geminiImagePrompt);
    const check = await verifyGeneratedCoverSafe(googleGenerated.mimeType, googleGenerated.data);
    if (check.safe) {
      return res.json({
        imageDataUrl: `data:${googleGenerated.mimeType};base64,${googleGenerated.data}`,
        needsTitleOverlay: false,
        trimBottomWatermark: false,
        promptUsed: geminiImagePrompt,
        modelUsed: googleGenerated.modelUsed,
        route: "images",
      });
    }

    return res.status(400).json({
      error: `⛔ تم حظر الصورة المصنوعة لأنها خالفت القوانين (${check.reason || "تحتوي على ذوات أرواح: إنسان أو حيوان، أو شرك/مخالفة شرعية"}). أعد وصف المشهد بدون إنس أو حيوان أو مخالفات.`,
      rejected: true,
    });
  } catch (err: any) {
    req.log.error({ err }, "Direct AI cover creation failed");
    const formatted = formatGeminiError(err?.message || String(err || "Unknown error"), "image");
    return res.status(formatted.status).json({ error: formatted.error });
  }
}

router.post("/gemini/images/generate-cover", handleGenerateCover);
router.post("/gemini/generate-cover", handleGenerateCover);

async function handleAuditCover(req: any, res: any) {
  try {
    const { imageBase64 = "", mimeType = "image/jpeg", userApiKey: bodyKey } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      userApiKey?: string;
    };
    const { keys } = resolveApiKeys(req, bodyKey, undefined, "image");
    if (keys.length === 0 || !imageBase64) {
      return res.json({ safe: true, route: "images" });
    }
    const cleanB64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const auditResp = await runTextWithModelDiscovery(
      keys[0],
      [
        {
          role: "user",
          parts: [
            {
              text: `Strict Sharia & Platform visual inspection.
${COVER_LAW_SYSTEM}
Reject (safe: false) if the image contains ANY human (even blurred/covered/masked/silhouetted), ANY animal/creature, or ANY shirk/haram/anti-religion element. Allow everything else.
Reply JSON ONLY: {"safe": true} or {"safe": false, "reason": "short Arabic reason"}.`,
            },
            {
              inlineData: { mimeType, data: cleanB64 },
            },
          ],
        },
      ],
      { generationConfig: { temperature: 0.1, maxOutputTokens: 256 } }
    );
    const parsedAudit = parseJsonLoose(auditResp.text || "");
    return res.json({
      safe: parsedAudit?.safe !== false,
      reason: parsedAudit?.reason,
      route: "images",
    });
  } catch {
    return res.json({ safe: true, route: "images" });
  }
}

router.post("/gemini/images/audit-cover", handleAuditCover);
router.post("/gemini/audit-cover", handleAuditCover);

export default router;
