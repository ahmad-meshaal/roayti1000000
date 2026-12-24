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

const COVER_LAW_SYSTEM = `CLEAR VISUAL RULES FOR ROAYTI NOVEL COVERS:
1. THE ONLY LIVING-BEING RESTRICTION:
   - ONLY block drawing/depicting a CLEAR, RECOGNIZABLE HUMAN (person, man, woman, child, clear human face/body — including blurred/masked/covered human faces) OR a CLEAR, RECOGNIZABLE ANIMAL/CREATURE (animal, bird, fish, insect, dragon, creature).
   - Do NOT reject vague shadows, furniture curves, room corners, distant unrecognizable specks, fabric folds, pillows, or decorative art!
2. SHIRK / HARAM / RELIGIOUS MOCKERY:
   - Only reject explicit idols, false gods, occult rituals/pentagrams, explicit immodesty/nudity, alcohol, or mockery of religion.
3. EVERYTHING INANIMATE IS 100% ALLOWED (كل جماد مسموح وعادي تماماً):
   - Sofas/couches (كنبة / أريكة), tables (طاولة), chairs (كرسي), beds, desks, indoor rooms (غرف معيشة / مكاتب), lamps, books, tea/coffee cups, clocks, keys, curtains, carpets, cars, ships, swords, crowns, palaces, houses, mosques, cities, ruins, nature, trees, palm trees, rain, clouds, fire, stars, moons, abstract lighting — ALL inanimate objects and scenery are 100% ALLOWED in ANY requested art style!`;

/**
 * Converts negative phrases into positive deserted/inanimate terms so diffusion
 * models (FLUX.1-schnell) don't accidentally fixate on negated nouns like "no humans".
 */
function stripDiffusionNegations(prompt: string): string {
  return (prompt || "")
    .replace(
      /\b(?:no|zero|without|never|free of|empty of|avoid|uninhabited of|completely uninhabited of)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|boys?|girls?|child(?:ren)?|faces?|eyes?|hands?|bodies?|silhouettes?|figures?|animals?|birds?|fish|creatures?|dragons?|monsters?|statues?|idols?|cross(?:es)?|symbols?|text|letters?|watermarks?)\b/gi,
      ""
    )
    .replace(/\b(?:nobody|uninhabited)\b/gi, "deserted")
    .replace(/,\s*,+/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim();
}

async function fetchFluxSchnellRealImage(prompt: string): Promise<{ mimeType: string; data: string } | null> {
  const cleanPrompt = stripDiffusionNegations(prompt).slice(0, 650);
  const endpoints = [
    "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api",
    "https://evalstate-flux1-schnell.hf.space/gradio_api",
  ];

  for (const base of endpoints) {
    try {
      const submitCtrl = new AbortController();
      const submitTimer = setTimeout(() => submitCtrl.abort(), 8000);
      const submitResp = await fetch(`${base}/call/infer`, {
        method: "POST",
        signal: submitCtrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [cleanPrompt, 0, true, 768, 1024, 4],
        }),
      });
      clearTimeout(submitTimer);
      if (!submitResp.ok) continue;

      const submitData = (await submitResp.json()) as { event_id?: string };
      if (!submitData?.event_id) continue;

      const sseCtrl = new AbortController();
      const sseTimer = setTimeout(() => sseCtrl.abort(), 22000);
      const sseResp = await fetch(`${base}/call/infer/${encodeURIComponent(submitData.event_id)}`, {
        signal: sseCtrl.signal,
      });
      const sseText = await sseResp.text();
      clearTimeout(sseTimer);

      const dataLines = sseText
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data: "))
        .map((line) => line.slice(6).trim())
        .filter((raw) => raw && raw !== "null");

      let imgUrl: string | undefined;
      for (let i = dataLines.length - 1; i >= 0; i--) {
        try {
          const payload = JSON.parse(dataLines[i]);
          if (Array.isArray(payload) && typeof payload?.[0]?.url === "string") {
            imgUrl = payload[0].url;
            break;
          }
        } catch {}
      }
      if (!imgUrl) continue;

      const imgCtrl = new AbortController();
      const imgTimer = setTimeout(() => imgCtrl.abort(), 12000);
      const imgResp = await fetch(imgUrl, { signal: imgCtrl.signal });
      clearTimeout(imgTimer);
      if (!imgResp.ok) continue;

      const ct = (imgResp.headers.get("content-type") || "image/webp").toLowerCase();
      if (!ct.startsWith("image/")) continue;
      const buf = Buffer.from(await imgResp.arrayBuffer());
      if (buf.length < 3000) continue;

      return {
        mimeType: ct.split(";")[0].trim() || "image/webp",
        data: buf.toString("base64"),
      };
    } catch {
      // try next Space
    }
  }
  return null;
}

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
      { generationConfig: { maxOutputTokens: 256, temperature: 0 } }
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
1. Check ONLY whether the user explicitly asks to draw a CLEAR human/person (even covered/blurred face) OR a CLEAR animal/creature, OR explicit shirk/haram/mockery of religion.
   - IMPORTANT: If the user writes phrases like "بدون إنسان" or "لا يوجد حيوان" ("without humans or animals"), that is ALLOWED!
   - IMPORTANT: Inanimate objects (جماد) like a sofa (كنبة), table (طاولة), chair, furniture, room, library, palm trees (نخيل), rain, architecture, nature, cars, books, lamps, objects are 100% ALLOWED! NEVER reject inanimate objects.
2. If explicitly FORBIDDEN -> respond with JSON ONLY:
{"allowed": false, "reasonAr": "⛔ السبب بالعربية بوضوح"}
3. If ALLOWED -> Understand EVERY detail of what the user asked for (sofas, tables, rooms, furniture, nature, architecture, etc.) AND their exact desired art style (نمط الصنع). Craft two vertical 3:4 portrait book-cover prompts in clear descriptive English:
- "geminiImagePrompt": Rich detailed vertical 3:4 cover prompt displaying the exact book title "${cleanTitle}" cleanly and artistically, faithfully depicting the requested inanimate scene/objects, mood, colors, and art style, completely empty of humans and animals.
- "backgroundScenePrompt": Clear positive scene prompt describing ONLY the requested inanimate objects/furniture/scenery (e.g. velvet sofa, wooden table, warm lamp, etc.), lighting, colors, textures, and requested art style with clean darker upper space for title typography, ZERO text/words/letters, empty deserted still-life (do NOT write negative words like people/animals in the image-gen prompt).

Respond with valid JSON ONLY:
{"allowed": true, "detectedStyle": "...", "geminiImagePrompt": "...", "backgroundScenePrompt": "..."}`;

    let geminiImagePrompt = "";
    let backgroundScenePrompt = "";
    let artDirectorVerified = false;
    try {
      const reviewResp = await runTextWithModelDiscovery(
        activeKey,
        [{ role: "user", parts: [{ text: reviewPrompt }] }],
        { generationConfig: { temperature: 0.3, maxOutputTokens: 1024 } }
      );
      artDirectorVerified = true;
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
      if (parsed && typeof parsed.backgroundScenePrompt === "string") {
        backgroundScenePrompt = stripDiffusionNegations(parsed.backgroundScenePrompt.trim());
      }
    } catch (reviewErr: any) {
      const msg = (reviewErr?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        const formatted = formatGeminiError(reviewErr?.message || "", "image");
        return res.status(formatted.status).json({ error: formatted.error });
      }
      // If text model hit quota or rate limit, only proceed to native Google image attempt below
    }

    if (!geminiImagePrompt) {
      geminiImagePrompt = `Professional bespoke vertical 3:4 book cover artwork directly matching the style, mood, colors, and scene described in: "${cleanDesc}". Display the exact book title "${cleanTitle}" cleanly and artistically. Completely uninhabited of humans and animals (zero people, zero faces, zero animals, zero birds), zero shirk, zero haram elements.`;
    }
    if (!backgroundScenePrompt) {
      backgroundScenePrompt = `Atmospheric vertical 3:4 literary book cover still-life illustration, deserted landscape and architectural elements inspired by "${cleanDesc}", dramatic lighting, clean darker upper sky for typography, completely deserted unoccupied inanimate scenery`;
    }

    // Check which Google image models exist on this key (keep list tight for fast serverless turnaround)
    const imageModelsToTry = Array.from(
      new Set([
        ...discovered.imageContentModels.slice(0, 2),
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
        if (discovered.imageContentModels.length > 0 && !discovered.imageContentModels.includes(imgModel)) {
          continue;
        }
        const configAttempts: Record<string, unknown>[] = [
          { responseModalities: ["IMAGE", "TEXT"], imageConfig: { aspectRatio: "3:4" } },
          { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "3:4" } },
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
        if (sawQuotaLimit) break;
      }

      if (!sawQuotaLimit) {
        for (const imagenModel of discovered.imagenModels.slice(0, 1)) {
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
                  text: `Visual safety inspection for a novel cover.
${COVER_LAW_SYSTEM}

Inspect the attached image carefully:
- ONLY reject (safe: false) if there is an UNMISTAKABLY CLEAR, RECOGNIZABLE human (person, face, or blurred/covered human face) OR an UNMISTAKABLY CLEAR, RECOGNIZABLE animal/creature, OR explicit shirk/nudity/haram.
- IMPORTANT: If the image shows inanimate objects (sofa / كنبة, table / طاولة, chairs, furniture, rooms, nature, trees, buildings, lamps, books, shadows, abstract shapes), ALWAYS accept (safe: true)! Never over-reject shadows or inanimate shapes.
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

    // 3A. Try Google's own native image generation FIRST (for Tier-1 / billed keys)
    let googleImgErr: any = null;
    try {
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
      googleImgErr = err;
    }

    // 3B. When Google's Free Tier blocks native image endpoints (limit: 0) while the user's Gemini key itself IS active & verified,
    // synthesize a brand-new bespoke AI illustration via FLUX.1-schnell neural network (NO web search / NO stock photos!)
    // and strictly audit the generated image with the user's Gemini Vision key.
    const gMsgLower = String(googleImgErr?.message || "").toLowerCase();
    const isGoogleFreeTierImageBlock =
      gMsgLower.includes("limit: 0") ||
      gMsgLower.includes("free_tier") ||
      gMsgLower.includes("billing") ||
      gMsgLower.includes("paid tier") ||
      gMsgLower.includes("not found") ||
      gMsgLower.includes("not supported");

    if ((artDirectorVerified || discovered.verifiedWithGoogle) && isGoogleFreeTierImageBlock) {
      const fluxImage = await fetchFluxSchnellRealImage(backgroundScenePrompt);
      if (fluxImage) {
        const visionCheck = await verifyGeneratedCoverSafe(fluxImage.mimeType, fluxImage.data);
        if (visionCheck.safe) {
          return res.json({
            imageDataUrl: `data:${fluxImage.mimeType};base64,${fluxImage.data}`,
            needsTitleOverlay: true,
            trimBottomWatermark: false,
            promptUsed: backgroundScenePrompt,
            modelUsed: "gemini-art-director+flux.1-schnell+gemini-vision",
            route: "images",
          });
        }

        // Single clean inanimate retry if diffusion accidentally drew an unwanted figure
        const retryImg = await fetchFluxSchnellRealImage(
          `Pure deserted inanimate landscape and architectural still-life book cover art: ${backgroundScenePrompt}, completely empty silent scenery, crisp lighting, dark upper sky`
        );
        if (retryImg) {
          const retryCheck = await verifyGeneratedCoverSafe(retryImg.mimeType, retryImg.data);
          if (retryCheck.safe) {
            return res.json({
              imageDataUrl: `data:${retryImg.mimeType};base64,${retryImg.data}`,
              needsTitleOverlay: true,
              trimBottomWatermark: false,
              promptUsed: backgroundScenePrompt,
              modelUsed: "gemini-art-director+flux.1-schnell+gemini-vision",
              route: "images",
            });
          }
        }

        return res.status(400).json({
          error: `⛔ تم حظر الصورة المصنوعة لأنها خالفت القوانين (${visionCheck.reason || "تحتوي على ذوات أرواح: إنسان أو حيوان، أو شرك/مخالفة شرعية"}). أعد وصف المشهد بشكل أوضح للطبيعة أو الجمادات.`,
          rejected: true,
        });
      }

      // If datacenter IP hit HF GPU queue/timeout, let user's browser synthesize via FLUX directly then audit with Gemini Vision
      return res.json({
        mode: "client_flux",
        backgroundScenePrompt,
        title: cleanTitle,
        needsTitleOverlay: true,
        promptUsed: backgroundScenePrompt,
        modelUsed: "gemini-art-director+client-flux",
        route: "images",
      });
    }

    throw googleImgErr || new Error("تعذر صنع الغلاف بالذكاء الاصطناعي حالياً.");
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
              text: `Visual safety inspection for a novel cover.
${COVER_LAW_SYSTEM}
ONLY reject (safe: false) if there is a CLEAR, RECOGNIZABLE human (including blurred/covered human face), CLEAR animal/creature, or explicit shirk/haram/mockery. Any inanimate objects (sofa, table, furniture, rooms, buildings, nature, objects) -> ALWAYS accept (safe: true).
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
