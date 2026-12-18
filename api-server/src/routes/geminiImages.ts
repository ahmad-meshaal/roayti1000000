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

function stripDiffusionNegations(prompt: string): string {
  return (prompt || "")
    .replace(
      /\b(?:no|zero|without|never|free of|empty of|avoid)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|boys?|girls?|child(?:ren)?|faces?|eyes?|hands?|silhouettes?|figures?|animals?|birds?|insects?|dragons?|monsters?|creatures?|statues?|idols?|cross(?:es)?|symbols?|text|letters?|watermarks?)\b/gi,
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
    "https://evalstate-flux1-schnell.hf.space/gradio_api",
    "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api",
  ];

  for (const base of endpoints) {
    try {
      const submitCtrl = new AbortController();
      const submitTimer = setTimeout(() => submitCtrl.abort(), 15000);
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
      const sseTimer = setTimeout(() => sseCtrl.abort(), 40000);
      const sseResp = await fetch(`${base}/call/infer/${encodeURIComponent(submitData.event_id)}`, {
        signal: sseCtrl.signal,
      });
      const sseText = await sseResp.text();
      clearTimeout(sseTimer);

      const dataLine = sseText.split("\n").find((line) => line.startsWith("data: "));
      if (!dataLine || sseText.includes("event: error")) continue;

      const payload = JSON.parse(dataLine.slice(6));
      const imgUrl = payload?.[0]?.url as string | undefined;
      if (!imgUrl) continue;

      const imgCtrl = new AbortController();
      const imgTimer = setTimeout(() => imgCtrl.abort(), 20000);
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

async function fetchPollinationsRealImage(
  prompt: string,
  seedOffset: number = 0
): Promise<{ image: { mimeType: string; data: string } | null; retryAfterSeconds?: number }> {
  const seed = Math.floor(Date.now() % 100000) + seedOffset;
  const cleanPrompt = stripDiffusionNegations(prompt).slice(0, 650);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=768&height=1024&model=flux&nologo=true&seed=${seed}`;

  const tryOnce = async (): Promise<{ image: { mimeType: string; data: string } | null; retryAfterSeconds?: number }> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);
    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RoaytiCoverGenerator/1.0)",
          Accept: "image/*,*/*;q=0.8",
        },
      });
      clearTimeout(timeout);

      const ct = (resp.headers.get("content-type") || "").toLowerCase();
      if (!resp.ok || !ct.startsWith("image/")) {
        const errText = await resp.text().catch(() => "");
        const match = errText.match(/retry after\s+(\d+)\s*s/i);
        const retrySec = match ? parseInt(match[1], 10) : undefined;
        return { image: null, retryAfterSeconds: retrySec };
      }

      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length < 3000) return { image: null };
      return {
        image: {
          mimeType: ct.split(";")[0].trim() || "image/jpeg",
          data: buf.toString("base64"),
        },
      };
    } catch {
      clearTimeout(timeout);
      return { image: null };
    }
  };

  const first = await tryOnce();
  if (first.image) return first;

  if (typeof first.retryAfterSeconds === "number" && first.retryAfterSeconds > 0 && first.retryAfterSeconds <= 16) {
    await new Promise((r) => setTimeout(r, (first.retryAfterSeconds! + 1) * 1000));
    return await tryOnce();
  }

  return first;
}

/**
 * Route 2 (مسار الصور وتوليد ورفع الأغلفة):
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

    let googleNativeImageSupported = false;
    let googleImageModel: string | null = null;
    if (discovered.imageContentModels.length > 0) {
      const candidateModel = discovered.imageContentModels[0];
      try {
        const probe = await callGeminiGenerateContentREST(
          activeKey,
          candidateModel,
          [{ role: "user", parts: [{ text: "Simple golden lantern on dark background" }] }],
          { responseModalities: ["IMAGE"] }
        );
        if (extractInlineImageFromParts(probe.parts)) {
          googleNativeImageSupported = true;
          googleImageModel = candidateModel;
        }
      } catch {
        googleNativeImageSupported = false;
      }
    }

    // Verify Gemini Vision / Art Director readiness on the image route
    const visionCheck = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: "Reply OK" }] }],
      { generationConfig: { maxOutputTokens: 12, temperature: 0 } }
    );

    const engine = googleNativeImageSupported ? googleImageModel : `flux.1-schnell+${visionCheck.modelUsed}`;

    return res.json({
      valid: true,
      route: "images",
      googleNativeImageSupported,
      visionModel: visionCheck.modelUsed,
      imageEngine: engine,
      message: googleNativeImageSupported
        ? `تم تفعيل مسار الصور عبر Google (${googleImageModel}) ✓`
        : `تم تفعيل مسار الصور والأغلفة بنجاح (${engine}) ✓`,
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
      allowClientRender = false,
      userApiKey: bodyKey,
    } = req.body as {
      title?: string;
      description?: string;
      genre?: string;
      language?: string;
      allowClientRender?: boolean;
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

    // 1. Deterministic prompt check (instant, 0 API calls)
    const deterministicReject = containsDisallowedVisualRequest(cleanDesc);
    if (deterministicReject) {
      return res.status(400).json({ error: deterministicReject, rejected: true });
    }

    const activeKey = keys[0];
    const discovered = await discoverModelsForKey(activeKey);

    // 2. Semantic Islamic review + cinematic prompt crafting via the customer's Gemini key
    const reviewPrompt = `You are a strict Islamic art director and content safety reviewer for a novel cover generator.
Analyze this user cover description:
Novel Title: "${cleanTitle}"
Genre: "${genre}"
Language: "${language}"
User Description: "${cleanDesc}"

STRICT RULES (NO EXCEPTIONS):
1. REJECT if the description asks for or implies ANY living being with a soul (ذوات أرواح): humans, men, women, boys, girls, children, faces, eyes, hands, body parts, human silhouettes, shadows of people, animals, birds, insects, dragons, monsters, mythical creatures, angels, demons, ghosts, skulls, skeletons, or statues/figurines of living beings.
2. REJECT if it contains or asks for shirk (شرك), polytheism, pagan gods, idols, crosses, occult/witchcraft/magic pentagrams or talismans.
3. REJECT if it mocks or disrespects religion, Islam, Quran, prophets, or sacred religious concepts.

If REJECTED, respond with JSON only:
{"allowed": false, "reasonAr": "سبب الرفض بالعربية بشكل واضح ومهذب"}

If ALLOWED, translate EVERY visual object, color, weather, lighting, and atmosphere from User Description faithfully into two vivid English prompts for a vertical portrait book cover (3:4):
- "geminiImagePrompt": Stylized digital oil painting and cinematic book cover illustration depicting the exact inanimate scene, architecture, nature, or inanimate objects described by the user, with the exact book title "${cleanTitle}" artistically lettered, NOT a stock photograph, painted fantasy/literary cover art style, strictly ZERO humans/animals/birds/living creatures/shirk/religious mockery.
- "backgroundScenePrompt": Detailed stylized digital oil painting book cover background illustration (painterly concept art brushwork, dramatic chiaroscuro lighting, literary cover art — NOT a realistic photograph) faithfully depicting every visual detail in the user description in clear English ONLY (zero Arabic letters), with clean darker upper sky/space. CRITICAL PROMPT RULE FOR IMAGE DIFFUSION: describe ONLY concrete inanimate scenery, architecture, weather, light, or inanimate objects using positive framing (such as "deserted", "unoccupied", "empty silent setting", "pure architectural landscape", "still life"). NEVER include negation words naming beings or objects to avoid (do NOT write words like "human", "people", "animal", "bird", "face", "creature", "cross", "idol", "text" anywhere in backgroundScenePrompt, because diffusion models render nouns even after "no").

Respond with valid JSON ONLY:
{"allowed": true, "geminiImagePrompt": "...", "backgroundScenePrompt": "..."}`;

    let geminiImagePrompt = "";
    let backgroundScenePrompt = "";
    try {
      const reviewResp = await runTextWithModelDiscovery(
        activeKey,
        [{ role: "user", parts: [{ text: reviewPrompt }] }],
        { generationConfig: { temperature: 0.3, maxOutputTokens: 1024 } }
      );
      const parsed = parseJsonLoose(reviewResp.text || "");
      if (parsed && parsed.allowed === false) {
        return res.status(400).json({
          error: parsed.reasonAr || "⛔ الوصف يتضمن عناصر غير مسموح بها (ذوات أرواح أو رموز شركية أو إساءة دينية). يرجى وصف مشهد خالٍ من الكائنات الحية.",
          rejected: true,
        });
      }
      if (parsed && typeof parsed.geminiImagePrompt === "string") {
        geminiImagePrompt = parsed.geminiImagePrompt.trim();
      }
      if (parsed && typeof parsed.backgroundScenePrompt === "string") {
        backgroundScenePrompt = parsed.backgroundScenePrompt.trim();
      }
    } catch (reviewErr: any) {
      const msg = (reviewErr?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        const formatted = formatGeminiError(reviewErr?.message || "");
        return res.status(formatted.status).json({ error: formatted.error });
      }
    }

    if (!backgroundScenePrompt || /[\u0600-\u06FF]/.test(backgroundScenePrompt)) {
      try {
        const transResp = await runTextWithModelDiscovery(
          activeKey,
          [
            {
              role: "user",
              parts: [
                {
                  text: `Translate this book cover visual description into one concise, vivid English prompt (under 55 words) for a stylized digital oil painting literary book cover illustration (NOT a photograph). Keep EVERY specific inanimate object/place mentioned using purely positive inanimate framing: "${cleanDesc}"`,
                },
              ],
            },
          ],
          { generationConfig: { temperature: 0.25, maxOutputTokens: 200 } }
        );
        const translated = (transResp.text || "").replace(/["`\n\r]/g, " ").replace(/[\u0600-\u06FF]/g, "").trim();
        if (translated.length >= 12) {
          backgroundScenePrompt = `${stripDiffusionNegations(translated)}, digital oil painting book cover illustration, painterly fantasy concept art, dramatic lighting, deserted unoccupied scenery, pure still life atmosphere`;
        }
      } catch {}
    }

    if (!geminiImagePrompt) {
      const englishScene = stripDiffusionNegations(backgroundScenePrompt) || `atmospheric inanimate literary scene inspired by ${cleanDesc}`;
      geminiImagePrompt = `Stylized digital oil painting literary book cover artwork (vertical 3:4 portrait): ${englishScene}, displaying the exact book title "${cleanTitle}" clearly and artistically. Empty uninhabited scene, strictly no humans, no faces, no animals, no birds, no living creatures, no idols, no crosses, no occult symbols.`;
    }
    if (!backgroundScenePrompt) {
      backgroundScenePrompt = `Stylized digital oil painting literary book cover illustration, dramatic chiaroscuro atmosphere, glowing warm lanterns, misty nocturnal horizon, rich brushwork texture, pure architectural and landscape still life, completely deserted and unoccupied`;
    } else {
      backgroundScenePrompt = stripDiffusionNegations(backgroundScenePrompt);
    }

    const tryGenerateWithGoogleImageModels = async (
      promptToUse: string
    ): Promise<{ mimeType: string; data: string; modelUsed: string } | null> => {
      for (const imgModel of discovered.imageContentModels) {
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
            const errLower = String(err?.message || "").toLowerCase();
            req.log.warn({ imgModel, err: err?.message }, "Gemini image model attempt failed");
            if (errLower.includes("api_key_invalid") || errLower.includes("api key not valid")) {
              throw err;
            }
            if (err?.statusCode === 404 || err?.statusCode === 429 || errLower.includes("limit: 0") || errLower.includes("billing")) {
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
          req.log.warn({ imagenModel, err: err?.message }, "Imagen model attempt failed");
        }
      }

      return null;
    };

    const verifyGeneratedCoverSafe = async (mimeType: string, base64Data: string): Promise<{ safe: boolean; reason?: string }> => {
      try {
        const auditResp = await runTextWithModelDiscovery(
          activeKey,
          [
            {
              role: "user",
              parts: [
                {
                  text: `Strict Islamic visual safety check for a novel cover. Inspect this image carefully and reject if it contains ANY of:
1. Living beings with souls (ذوات أرواح): humans, faces, eyes, hands, body figures, person silhouettes, animals, birds, insects, dragons, monsters, creatures, or statues of living beings.
2. Shirk (شرك) or forbidden symbols: idols, pagan gods, crosses, pentagrams, witchcraft/magic circles, or polytheistic symbols.
3. Mockery or disrespect of religion (استهزاء بالدين).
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

    // Tier 1: Native Google AI image models on the customer's key (when billing/image tier is enabled)
    const googleGenerated = await tryGenerateWithGoogleImageModels(geminiImagePrompt);
    if (googleGenerated) {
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
      const ultraSafeGoogle = await tryGenerateWithGoogleImageModels(
        `Empty uninhabited atmospheric book cover illustration, misty landscape or ancient stone courtyard, warm lantern glow, zero humans, zero faces, zero animals, zero birds, zero idols, zero crosses, prominent book title "${cleanTitle}".`
      );
      if (ultraSafeGoogle) {
        const retryCheck = await verifyGeneratedCoverSafe(ultraSafeGoogle.mimeType, ultraSafeGoogle.data);
        if (retryCheck.safe) {
          return res.json({
            imageDataUrl: `data:${ultraSafeGoogle.mimeType};base64,${ultraSafeGoogle.data}`,
            needsTitleOverlay: false,
            trimBottomWatermark: false,
            promptUsed: geminiImagePrompt,
            modelUsed: ultraSafeGoogle.modelUsed,
            route: "images",
          });
        }
      }
      return res.status(400).json({
        error: `⛔ تم رفض الغلاف المولد لأنه يحتوي على عناصر مخالفة (${check.reason || "ذوات أرواح أو رموز غير مسموح بها"}). يرجى تعديل الوصف ليكون مشهداً طبيعياً أو معمارياً فقط.`,
        rejected: true,
      });
    }

    // Tier 2: High-Res FLUX.1-schnell neural painting + Gemini Vision Sharia safety check
    const fluxImage = await fetchFluxSchnellRealImage(backgroundScenePrompt);
    if (fluxImage) {
      const visionCheck = await verifyGeneratedCoverSafe(fluxImage.mimeType, fluxImage.data);
      if (!visionCheck.safe) {
        const retryPureLandscape = await fetchFluxSchnellRealImage(
          `Stylized digital oil painting book cover illustration of a deserted glowing lantern beside ancient stone archways under starry misty sky, painterly fantasy art, pure architectural still life, unoccupied, silent landscape`
        );
        if (retryPureLandscape) {
          const retryCheck = await verifyGeneratedCoverSafe(retryPureLandscape.mimeType, retryPureLandscape.data);
          if (retryCheck.safe) {
            return res.json({
              imageDataUrl: `data:${retryPureLandscape.mimeType};base64,${retryPureLandscape.data}`,
              needsTitleOverlay: true,
              trimBottomWatermark: false,
              title: cleanTitle,
              promptUsed: backgroundScenePrompt,
              modelUsed: "flux.1-schnell+gemini-vision",
              route: "images",
            });
          }
        }
        return res.status(400).json({
          error: `⛔ تم رفض الصورة المولدة لاحتوائها على عناصر غير مسموح بها (${visionCheck.reason || "ذوات أرواح أو رموز مخالفة"}). جرّب وصفاً طبيعياً أو معمارياً أوضح.`,
          rejected: true,
        });
      }
      return res.json({
        imageDataUrl: `data:${fluxImage.mimeType};base64,${fluxImage.data}`,
        needsTitleOverlay: true,
        trimBottomWatermark: false,
        title: cleanTitle,
        promptUsed: backgroundScenePrompt,
        modelUsed: "flux.1-schnell+gemini-vision",
        route: "images",
      });
    }

    // Tier 3 Backup: Pollinations server-side -> client_render fallback
    const aiRasterResult = await fetchPollinationsRealImage(backgroundScenePrompt, 0);
    if (!aiRasterResult.image) {
      if (allowClientRender) {
        return res.json({
          mode: "client_render",
          backgroundScenePrompt,
          trimBottomWatermark: true,
          title: cleanTitle,
          promptUsed: backgroundScenePrompt,
          modelUsed: "gemini-art-director+client-flux",
          route: "images",
        });
      }
      if (aiRasterResult.retryAfterSeconds) {
        return res.status(429).json({
          error: `⏳ خادم توليد الصور يسمح بصورة كل لحظات لتفادي الضغط. يرجى الانتظار ${aiRasterResult.retryAfterSeconds} ثانية ثم الضغط على إعادة التوليد.`,
          retryAfterSeconds: aiRasterResult.retryAfterSeconds,
        });
      }
      return res.status(503).json({
        error: "⚠️ تعذر الوصول إلى خادم توليد الصور الحقيقية حالياً. يرجى المحاولة مرة أخرى بعد لحظات.",
      });
    }

    const aiRaster = aiRasterResult.image;
    const visionCheck = await verifyGeneratedCoverSafe(aiRaster.mimeType, aiRaster.data);
    if (!visionCheck.safe) {
      return res.status(400).json({
        error: `⛔ تم رفض الصورة المولدة لاحتوائها على عناصر غير مسموح بها (${visionCheck.reason || "ذوات أرواح أو رموز مخالفة"}). جرّب وصفاً طبيعياً أو معمارياً أوضح.`,
        rejected: true,
      });
    }

    return res.json({
      imageDataUrl: `data:${aiRaster.mimeType};base64,${aiRaster.data}`,
      needsTitleOverlay: true,
      trimBottomWatermark: true,
      title: cleanTitle,
      promptUsed: backgroundScenePrompt,
      modelUsed: "ai-flux+gemini-vision",
      route: "images",
    });
  } catch (err: any) {
    req.log.error({ err }, "Generate real cover failed");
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
              text: `Strict Islamic visual safety check for a novel cover. Inspect this image carefully and reject if it contains ANY of:
1. Living beings with souls (ذوات أرواح): humans, faces, eyes, hands, body figures, person silhouettes, animals, birds, insects, dragons, monsters, creatures, or statues of living beings.
2. Shirk (شرك) or forbidden symbols: idols, pagan gods, crosses, pentagrams, witchcraft/magic circles, or polytheistic symbols.
3. Mockery or disrespect of religion (استهزاء بالدين).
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
