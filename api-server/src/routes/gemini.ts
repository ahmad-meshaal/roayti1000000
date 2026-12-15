import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { sanitizeIslamicContent, containsShirkOrProhibited } from "../lib/sanitizer";

const router = Router();

function cleanKey(k?: string | null): string {
  return (k || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\r\n\t]/g, "");
}

function resolveApiKeys(req: any, bodyUserKey?: string, configUserKey?: string): { keys: string[]; userProvided: boolean } {
  const headerKey = cleanKey(req.headers?.["x-gemini-api-key"] as string);
  const clientKey = cleanKey(bodyUserKey || configUserKey || headerKey);
  const serverKey = cleanKey(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
  const keys = [clientKey, serverKey].filter((k, i, arr) => k && k.length > 10 && arr.indexOf(k) === i);
  return { keys, userProvided: clientKey.length > 10 };
}

function formatGeminiError(errMsg: string): { status: number; error: string } {
  const lower = errMsg.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("invalid api key")) {
    return {
      status: 400,
      error: "⚠️ مفتاح Gemini المدخل غير صالح. يرجى التوجه إلى «الإعدادات» والتأكد من نسخه بشكل صحيح من Google AI Studio.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("quota") || lower.includes("429")) {
    return {
      status: 429,
      error: "⚠️ تم استهلاك الحصة المتاحة لمفتاح Gemini حالياً. انتظر قليلاً ثم أعد المحاولة أو استخدم مفتاحاً آخر في «الإعدادات».",
    };
  }
  return {
    status: 500,
    error: `⚠️ تعذر إتمام الطلب عبر الذكاء الاصطناعي (${errMsg}). يرجى التحقق من مفتاحك في «الإعدادات».`,
  };
}

function containsDisallowedVisualRequest(text: string): string | null {
  if (!text || typeof text !== "string") return null;
  const lower = text.toLowerCase();

  const livingBeingAr =
    /(?:إنسان|انسان|بشر|رجل|امرأة|امراة|فتاة|بنت|ولد|شاب|طفل|طفلة|وجه|عيون|عينان|شخصية|أشخاص|اشخاص|أبطال|محارب|فارس|ملك|ملكة|أمير|أميرة|ساحر|ساحرة|حيوان|طير|طائر|طيور|نسر|صقر|غراب|بومة|أسد|نمر|ذئب|ثعلب|حصان|خيل|قطة|قط|كلب|تنين|وحش|كائن|شبح|ملاك|ملائكة|شيطان|عفريت|جن|جني|هيكل عظمي|جمجمة|تمثال)/u;
  const livingBeingEn =
    /\b(human|person|people|man|men|woman|women|girl|boy|child|kid|portrait|face|eyes|hand|hands|body|silhouette of a person|warrior|knight|king|queen|prince|princess|wizard|witch|animal|bird|eagle|owl|crow|raven|lion|tiger|wolf|fox|horse|cat|dog|dragon|monster|creature|angel|demon|ghost|skull|skeleton|statue|character figure)\b/i;

  if (livingBeingAr.test(text) || livingBeingEn.test(lower)) {
    return "⛔ ممنوع توليد أغلفة تحتوي على ذوات أرواح (أشخاص، وجوه، عيون، حيوانات، طيور، أو كائنات حية). يرجى وصف مشهد طبيعي أو معماري أو رمزي خالٍ من الكائنات الحية.";
  }

  const shirkOrMockeryAr =
    /(?:صنم|أصنام|وثن|أوثان|إله|آلهة|الهة|تأليه|ألوهية|صليب|طلاسم|شعوذة|طقوس سحر|استهزاء|سخرية|إساءة|قرآن ممزق|مسجد محترق)/u;
  const shirkOrMockeryEn =
    /\b(idol|idols|pagan|god|gods|goddess|deity|crucifix|cross symbol|pentagram|occult|satanic|witchcraft ritual|mockery of religion|blasphemy)\b/i;

  if (shirkOrMockeryAr.test(text) || shirkOrMockeryEn.test(lower) || containsShirkOrProhibited(text)) {
    return "⛔ ممنوع توليد أغلفة تحتوي على رموز شركية أو وثنية أو استهزاء بالدين. يرجى كتابة وصف أدبي متوافق مع القيم الإسلامية.";
  }

  return null;
}

router.post("/gemini/verify-key", async (req, res) => {
  try {
    const bodyKey = (req.body?.apiKey as string) || "";
    const { keys } = resolveApiKeys(req, bodyKey);
    if (keys.length === 0) {
      res.status(400).json({ valid: false, error: "يرجى إدخال مفتاح Google Gemini أولاً" });
      return;
    }

    const activeKey = keys[0];
    const candidateModels = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
    let lastError: any = null;

    for (const m of candidateModels) {
      try {
        const ai = new GoogleGenAI({ apiKey: activeKey });
        const result = await ai.models.generateContent({
          model: m,
          contents: [{ role: "user", parts: [{ text: "Reply with OK" }] }],
          config: { maxOutputTokens: 10, temperature: 0 },
        });
        if (result && result.text) {
          return res.json({ valid: true, modelUsed: m, message: "تم التحقق من المفتاح بنجاح ✓" });
        }
      } catch (err: any) {
        lastError = err;
      }
    }

    const formatted = formatGeminiError(lastError?.message || "Invalid key");
    return res.status(formatted.status).json({ valid: false, error: formatted.error });
  } catch (err: any) {
    res.status(500).json({ valid: false, error: err?.message || "Verification failed" });
  }
});

router.post("/gemini/generate", async (req, res) => {
  const { model = "gemini-2.5-flash", contents, config, userApiKey: topLevelUserKey } = req.body as {
    model?: string;
    contents: { role: string; parts: { text: string }[] }[] | string;
    config?: Record<string, unknown>;
    userApiKey?: string;
  };

  if (!contents) {
    res.status(400).json({ error: "محتوى الطلب (contents) مطلوب" });
    return;
  }

  const normalizedContents = typeof contents === "string"
    ? [{ role: "user", parts: [{ text: contents }] }]
    : contents;

  if (!Array.isArray(normalizedContents)) {
    res.status(400).json({ error: "صيغة الطلب غير صالحة" });
    return;
  }

  const { userApiKey: configUserKey, ...cleanConfig } = (config || {}) as Record<string, unknown>;
  const { keys: availableKeys, userProvided } = resolveApiKeys(
    req,
    topLevelUserKey,
    typeof configUserKey === "string" ? configUserKey : undefined
  );

  if (availableKeys.length === 0) {
    res.status(400).json({
      error: "⚠️ لم يتم العثور على مفتاح الذكاء الاصطناعي. يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح Google Gemini الخاص بك من Google AI Studio وتفعيله.",
    });
    return;
  }

  // Inject context-aware Islamic literary guideline into prompts
  const islamicInstruction = `\n\n[إرشاد أدبي وأسلوبي إلزامي للسياق:
- يُمنع منعاً باتاً ذكر أي ألفاظ شركية أو آلهة باطلة أو ادعاءات ألوهية للكائنات إطلاقاً أو أي استهزاء بالدين.
- اجعل التعبيرات متناغمة تماماً مع سياق المشهد وأسلوب الرواية الفصيح والملحمي:
  * في القوى والعناصر والمعارك: استخدم ألقاباً فخمة متسقة مثل (سيد الرعد / عاهل الصواعق / أمير الحرب / سيد النصال / حاصد الأرواح / سيد الأعماق / سلطان الرياح) بدلاً من (إله كذا).
  * في الأعراق القديمة والأزمنة: استخدم (الجبابرة القدامى / الكيانات الأزلية / الأسياد الأوائل / عهد الأساطير / صرح الأجداد / سلالة النبلاء) بدلاً من (الآلهة / أنصاف آلهة / معبد الآلهة / عصر الآلهة).
  * في الحوارات والقسم: استخدم (بحق السماء! / أقسم بشرفي / ويحك! / يا للهول!) بدلاً من الاستقسام بالآلهة.
  * في الخضوع والتعظيم: اجعل المشاعر تعظيماً وإجلالاً أو ولاءً وطاعة لسلطان القائد أو الجبار، وتجنب ألفاظ العبادة والسجود للكائنات.
  * احرص على تدفق السرد الأدبي العربي البليغ بحيث تبدو العبارات طبيعية وجذابة ورفيعة المستوى ومتسقة مع سياق الأحداث دون نشاز.]`;

  const safeContents = normalizedContents.map((c) => ({
    ...c,
    parts: (c.parts || []).map((p) => ({
      ...p,
      text: p.text ? p.text + (c.role === "user" ? islamicInstruction : "") : p.text,
    })),
  }));

  const candidateModels = [model, "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"].filter(
    (m, i, arr) => m && arr.indexOf(m) === i
  );
  let lastError: any = null;

  for (const activeKey of availableKeys) {
    for (const currentModel of candidateModels) {
      try {
        const ai = new GoogleGenAI({ apiKey: activeKey });
        const response = await ai.models.generateContent({
          model: currentModel,
          contents: safeContents,
          config: {
            temperature: (cleanConfig?.temperature as number) ?? 0.7,
            maxOutputTokens: (cleanConfig?.maxOutputTokens as number) ?? 8192,
            safetySettings: [
              { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
              { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
              { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
              { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
            ] as any,
            ...cleanConfig,
          },
        });

        if (response && response.text && response.text.trim()) {
          const sanitizedText = sanitizeIslamicContent(response.text);
          return res.json({ text: sanitizedText, candidates: response.candidates, modelUsed: currentModel });
        }
      } catch (err: any) {
        lastError = err;
        const msg = (err?.message || "").toLowerCase();
        req.log.warn({ currentModel, err: err?.message }, "Model generation failed, trying next candidate");
        // If the user explicitly supplied an invalid API key, report immediately instead of masking it
        if (userProvided && (msg.includes("api_key_invalid") || msg.includes("api key not valid"))) {
          const formatted = formatGeminiError(err?.message || "");
          return res.status(formatted.status).json({ error: formatted.error });
        }
      }
    }
  }

  req.log.error({ err: lastError }, "Google Gemini API error on all keys and models");
  const formatted = formatGeminiError(lastError?.message || "Unknown error");
  return res.status(formatted.status).json({ error: formatted.error });
});

router.post("/gemini/generate-cover", async (req, res) => {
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

    const { keys } = resolveApiKeys(req, bodyKey);
    if (keys.length === 0) {
      return res.status(400).json({
        error: "⚠️ لتوليد غلاف بالذكاء الاصطناعي، يرجى التوجه إلى «الإعدادات» وإدخال مفتاح Google Gemini الخاص بك من Google AI Studio وتفعيله.",
      });
    }

    // 1. Deterministic prompt check
    const deterministicReject = containsDisallowedVisualRequest(cleanDesc);
    if (deterministicReject) {
      return res.status(400).json({ error: deterministicReject, rejected: true });
    }

    const activeKey = keys[0];
    const ai = new GoogleGenAI({ apiKey: activeKey });

    // 2. Semantic AI review of description + rewrite into strict inanimate cover prompt with title
    const reviewPrompt = `You are a strict Islamic art director and content safety reviewer for a book cover generator.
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

If ALLOWED, write a detailed artistic English prompt for a vertical portrait book cover (3:4) that:
- Depicts ONLY inanimate atmospheric scenery, architecture, nature (mountains, deserts, oceans, forests without creatures, night sky, moon, clouds, fog, rain, sunlight), and atmospheric objects (ancient books, lanterns, parchment, keys, gates, castles, embers, light beams, geometric/arabesque art).
- Explicitly enforces ZERO humans, ZERO faces, ZERO silhouettes of people, ZERO animals, ZERO birds, ZERO living creatures, ZERO shirk/occult symbols, ZERO religious mockery.
- Explicitly instructs the image model to render the exact book title text "${cleanTitle}" clearly and legibly in bold, elegant literary book-cover typography (for Arabic text, clean artistic Arabic calligraphy/display script) centered near the top or center-upper third of the cover.

Respond with valid JSON ONLY:
{"allowed": true, "imagePrompt": "..."}`;

    let safeImagePrompt = "";
    try {
      const reviewResp = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: reviewPrompt }] }],
        config: { temperature: 0.2, maxOutputTokens: 1024 },
      });
      const rawJson = (reviewResp.text || "").replace(/```json\n?|\n?```/g, "").trim();
      const parsed = JSON.parse(rawJson);
      if (parsed && parsed.allowed === false) {
        return res.status(400).json({
          error: parsed.reasonAr || "⛔ الوصف يتضمن عناصر غير مسموح بها (ذوات أرواح أو رموز شركية أو إساءة دينية). يرجى وصف مشهد خالٍ من الكائنات الحية.",
          rejected: true,
        });
      }
      if (parsed && typeof parsed.imagePrompt === "string" && parsed.imagePrompt.trim()) {
        safeImagePrompt = parsed.imagePrompt.trim();
      }
    } catch (reviewErr: any) {
      const msg = (reviewErr?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        const formatted = formatGeminiError(reviewErr?.message || "");
        return res.status(formatted.status).json({ error: formatted.error });
      }
    }

    if (!safeImagePrompt) {
      safeImagePrompt = `Vertical portrait literary book cover design (aspect ratio 3:4). Atmospheric, moody, inanimate scene inspired by: "${cleanDesc}". Include the exact book title "${cleanTitle}" written clearly in bold, elegant high-contrast calligraphy typography on the cover. Strictly NO humans, NO faces, NO eyes, NO hands, NO silhouettes of people, NO animals, NO birds, NO creatures, NO idols, NO crosses, NO occult or religious mockery symbols. Pure scenery, architecture, atmospheric lighting, and typography only.`;
    }

    const strictSuffix = ` Mandatory visual constraints: absolutely zero humans, zero people, zero faces, zero silhouettes of living beings, zero animals, zero birds, zero creatures, zero statues of living beings, zero idols, zero crosses, zero occult symbols, zero religious disrespect. Only inanimate nature, architecture, atmospheric lighting, inanimate objects, and clear book cover title "${cleanTitle}".`;

    const tryGenerateCoverBytes = async (promptToUse: string): Promise<{ mimeType: string; data: string } | null> => {
      const geminiImageModels = [
        "gemini-2.5-flash-image",
        "gemini-2.0-flash-exp-image-generation",
        "gemini-2.0-flash-preview-image-generation",
      ];

      let imgErr: any = null;
      for (const imgModel of geminiImageModels) {
        try {
          const response = await ai.models.generateContent({
            model: imgModel,
            contents: [{ role: "user", parts: [{ text: promptToUse }] }],
            config: {
              responseModalities: ["IMAGE", "TEXT"],
              imageConfig: { aspectRatio: "3:4" },
            } as any,
          });
          const parts = response.candidates?.[0]?.content?.parts || [];
          const imagePart = parts.find((p: any) => p?.inlineData?.data);
          if (imagePart?.inlineData?.data) {
            return {
              mimeType: imagePart.inlineData.mimeType || "image/png",
              data: imagePart.inlineData.data,
            };
          }
        } catch (err: any) {
          imgErr = err;
          req.log.warn({ imgModel, err: err?.message }, "Gemini image generation attempt failed");
        }
      }

      // Fallback to Imagen models if supported by the user's key
      const imagenModels = ["imagen-3.0-generate-002", "imagen-4.0-generate-001"];
      for (const imagenModel of imagenModels) {
        try {
          if (typeof (ai.models as any).generateImages === "function") {
            const imgRes = await (ai.models as any).generateImages({
              model: imagenModel,
              prompt: promptToUse,
              config: { numberOfImages: 1, aspectRatio: "3:4" },
            });
            const bytes = imgRes?.generatedImages?.[0]?.image?.imageBytes;
            if (bytes) {
              return { mimeType: "image/png", data: bytes };
            }
          }
        } catch (err: any) {
          imgErr = err;
          req.log.warn({ imagenModel, err: err?.message }, "Imagen generation attempt failed");
        }
      }

      if (imgErr) throw imgErr;
      return null;
    };

    const verifyGeneratedCoverSafe = async (mimeType: string, base64Data: string): Promise<{ safe: boolean; reason?: string }> => {
      try {
        const auditResp = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [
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
          config: { temperature: 0.1, maxOutputTokens: 256 },
        });
        const cleanAudit = (auditResp.text || "").replace(/```json\n?|\n?```/g, "").trim();
        const parsedAudit = JSON.parse(cleanAudit);
        return {
          safe: parsedAudit?.safe !== false,
          reason: parsedAudit?.reason,
        };
      } catch {
        return { safe: true };
      }
    };

    let generated = await tryGenerateCoverBytes(safeImagePrompt + strictSuffix);
    if (!generated) {
      return res.status(500).json({ error: "⚠️ لم يُرجع الذكاء الاصطناعي صورة للغلاف. يرجى المحاولة بوصف أوضح أو التأكد من صلاحيات مفتاح Google AI Studio." });
    }

    let check = await verifyGeneratedCoverSafe(generated.mimeType, generated.data);
    if (!check.safe) {
      // Retry once with an ultra-safe purely architectural / celestial landscape & calligraphy prompt
      const ultraSafePrompt = `Minimalist atmospheric book cover artwork (3:4 portrait). Pure inanimate landscape and sky geometry (dramatic horizon, clouds, lantern light, ancient archway or desert dunes under starry night sky), completely empty of any people, faces, silhouettes, animals, birds, creatures, idols, crosses or magic symbols. Prominent elegant literary book title "${cleanTitle}" centered nicely at the top.`;
      const retryGenerated = await tryGenerateCoverBytes(ultraSafePrompt);
      if (retryGenerated) {
        const retryCheck = await verifyGeneratedCoverSafe(retryGenerated.mimeType, retryGenerated.data);
        if (retryCheck.safe) {
          generated = retryGenerated;
          check = retryCheck;
        }
      }
    }

    if (!check.safe) {
      return res.status(400).json({
        error: `⛔ تم رفض الغلاف المولد لأنه يحتوي على عناصر مخالفة (${check.reason || "ذوات أرواح أو رموز غير مسموح بها"}). يرجى تعديل الوصف ليكون مشهداً طبيعياً أو معمارياً فقط.`,
        rejected: true,
      });
    }

    return res.json({
      imageDataUrl: `data:${generated.mimeType};base64,${generated.data}`,
      promptUsed: safeImagePrompt,
    });
  } catch (err: any) {
    req.log.error({ err }, "Generate cover failed");
    const errMsg = err?.message || String(err || "Unknown error");
    const formatted = formatGeminiError(errMsg);
    if (errMsg.toLowerCase().includes("billing") || errMsg.toLowerCase().includes("not available in your country")) {
      return res.status(400).json({
        error: `⚠️ نموذج توليد الصور غير مفعّل لهذا المفتاح أو المنطقة في Google AI Studio (${errMsg}).`,
      });
    }
    return res.status(formatted.status).json({ error: formatted.error });
  }
});

// Dedicated AI Sanitization endpoint
router.post("/gemini/sanitize", async (req, res) => {
  try {
    const { text, customApiKey } = req.body as { text: string; customApiKey?: string };
    if (!text || typeof text !== "string") {
      return res.json({ sanitizedText: text || "", modified: false });
    }

    if (!containsShirkOrProhibited(text)) {
      return res.json({ sanitizedText: text, modified: false });
    }

    const directSanitized = sanitizeIslamicContent(text);
    const { keys } = resolveApiKeys(req, customApiKey);
    const apiKey = keys[0] || "";

    if (apiKey && apiKey.length > 10) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `أنت ناقد ومحرر أدبي وروائي محترف رفيع المستوى. هدفك تنقية النص الروائي التالي من أي ألفاظ شركية أو ادعاءات ألوهية أو مفاهيم مخالفة للشريعة الإسلامية، مع إعادة كتابتها بأسلوب أدبي بليغ متناغم ومتناسب تماماً مع سياق المشهد:
1. استبدل أي ذكر للآلهة الخيالية ببديل أدبي فخم يلائم السياق الدرامي:
   - في قوى العناصر والمعارك: (سيد الرعد، عاهل الصواعق، أمير الحرب، بطل المعارك، حاصد الأرواح، سيد الظلام، سلطان الضياء...).
   - في الكيانات والأعراق القديمة: (الجبابرة القدامى، الأسياد الأوائل، الكيانات الأسطورية، عصر الأساطير، صرح الأجداد، سلالة الأبطال...).
   - في القسم والحوارات والتعجب: (بحق السماء، أقسم بشرفي، يا للعجب، ويحك...).
   - في الطاعة والولاء: استبدل السجود والعبادة بـ (الانحناء إجلالاً، الولاء المطلق، الخضوع لسلطانه).
2. اجعل الصياغة طبيعية وسلسة وفصيحة، بحيث تنسجم بسلاسة مع السياق السردي وكأن الرواية كتبت هكذا في الأصل دون أي ركاكة.
3. لا تغير حبكة الأحداث أو أسماء الشخصيات، ولا تضف أي مقدمات أو هوامش أو تعليقات من قبلك. أعد النص الروائي المنقى فقط:

${text.substring(0, 8000)}`;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: { temperature: 0.3 },
        });

        if (response && response.text && response.text.trim()) {
          const finalClean = sanitizeIslamicContent(response.text.trim());
          return res.json({ sanitizedText: finalClean, modified: true, method: "ai" });
        }
      } catch (aiErr: any) {
        req.log.warn({ err: aiErr?.message }, "AI sanitize rewrite failed, using deterministic sanitizer");
      }
    }

    return res.json({ sanitizedText: directSanitized, modified: true, method: "regex" });
  } catch (err: any) {
    req.log.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
