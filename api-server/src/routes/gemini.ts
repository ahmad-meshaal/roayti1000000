import { Router } from "express";
import { sanitizeIslamicContent, containsShirkOrProhibited } from "../lib/sanitizer";
import {
  resolveApiKeys,
  clearModelCacheForKey,
  fetchGoogleModelsList,
  runTextWithModelDiscovery,
  formatGeminiError,
} from "../lib/geminiCore";

const router = Router();

/**
 * Route 1 (مسار النصوص وباقي ميزات الذكاء الاصطناعي):
 * - POST /gemini/text/verify
 * - POST /gemini/text/generate
 * - POST /gemini/text/sanitize
 * Backwards-compatible aliases (/gemini/verify-key, /gemini/generate, /gemini/sanitize) share the same handlers.
 */
async function handleVerifyTextRoute(req: any, res: any) {
  try {
    const bodyKey = (req.body?.apiKey as string) || (req.body?.userApiKey as string) || "";
    const { keys } = resolveApiKeys(req, bodyKey, undefined, "text");
    if (keys.length === 0) {
      res.status(400).json({ valid: false, route: "text", error: "يرجى إدخال مفتاح Google Gemini أولاً" });
      return;
    }

    const activeKey = keys[0];
    clearModelCacheForKey(activeKey);

    const listed = await fetchGoogleModelsList(activeKey);
    if (!listed.ok) {
      const formatted = formatGeminiError(listed.errorDetail || `HTTP ${listed.status}`, "text");
      return res.status(formatted.status).json({ valid: false, route: "text", error: formatted.error });
    }

    const result = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: "Reply with OK" }] }],
      { generationConfig: { maxOutputTokens: 256, temperature: 0 } }
    );

    return res.json({
      valid: true,
      route: "text",
      modelUsed: result.modelUsed,
      message: `تم تفعيل مسار النصوص والكتابة وباقي الميزات بنجاح (${result.modelUsed}) ✓`,
    });
  } catch (err: any) {
    const formatted = formatGeminiError(err?.message || "Invalid key", "text");
    return res.status(formatted.status).json({ valid: false, route: "text", error: formatted.error });
  }
}

router.post("/gemini/text/verify", handleVerifyTextRoute);
router.post("/gemini/verify-key", handleVerifyTextRoute);

async function handleTextGenerate(req: any, res: any) {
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

  const normalizedContents =
    typeof contents === "string" ? [{ role: "user", parts: [{ text: contents }] }] : contents;

  if (!Array.isArray(normalizedContents)) {
    res.status(400).json({ error: "صيغة الطلب غير صالحة" });
    return;
  }

  const { userApiKey: configUserKey, ...cleanConfig } = (config || {}) as Record<string, unknown>;
  const { keys: availableKeys, userProvided } = resolveApiKeys(
    req,
    topLevelUserKey,
    typeof configUserKey === "string" ? configUserKey : undefined,
    "text"
  );

  if (availableKeys.length === 0) {
    res.status(400).json({
      error: "⚠️ لم يتم العثور على مفتاح الذكاء الاصطناعي. يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح Google Gemini الخاص بك من Google AI Studio وتفعيله.",
    });
    return;
  }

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

  const generationConfig: Record<string, unknown> = {
    temperature: (cleanConfig?.temperature as number) ?? 0.7,
    maxOutputTokens: (cleanConfig?.maxOutputTokens as number) ?? 8192,
    ...cleanConfig,
  };
  delete generationConfig.safetySettings;

  const safetySettings = [
    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
  ];

  let lastError: any = null;
  for (const activeKey of availableKeys) {
    try {
      const result = await runTextWithModelDiscovery(activeKey, safeContents, {
        preferredModel: model,
        generationConfig,
        safetySettings,
      });
      const sanitizedText = sanitizeIslamicContent(result.text);
      return res.json({
        text: sanitizedText,
        candidates: result.candidates,
        modelUsed: result.modelUsed,
        route: "text",
      });
    } catch (err: any) {
      lastError = err;
      const msg = (err?.message || "").toLowerCase();
      req.log.warn({ err: err?.message }, "Gemini text generation failed on key");
      if (userProvided && (msg.includes("api_key_invalid") || msg.includes("api key not valid"))) {
        const formatted = formatGeminiError(err?.message || "");
        return res.status(formatted.status).json({ error: formatted.error });
      }
    }
  }

  req.log.error({ err: lastError }, "Google Gemini text API error on all keys and models");
  const formatted = formatGeminiError(lastError?.message || "Unknown error");
  return res.status(formatted.status).json({ error: formatted.error });
}

router.post("/gemini/text/generate", handleTextGenerate);
router.post("/gemini/generate", handleTextGenerate);

async function handleSanitizeText(req: any, res: any) {
  try {
    const { text, customApiKey } = req.body as { text: string; customApiKey?: string };
    if (!text || typeof text !== "string") {
      return res.json({ sanitizedText: text || "", modified: false });
    }

    if (!containsShirkOrProhibited(text)) {
      return res.json({ sanitizedText: text, modified: false });
    }

    const directSanitized = sanitizeIslamicContent(text);
    const { keys } = resolveApiKeys(req, customApiKey, undefined, "text");
    const apiKey = keys[0] || "";

    if (apiKey && apiKey.length > 10) {
      try {
        const prompt = `أنت ناقد ومحرر أدبي وروائي محترف رفيع المستوى. هدفك تنقية النص الروائي التالي من أي ألفاظ شركية أو ادعاءات ألوهية أو مفاهيم مخالفة للشريعة الإسلامية، مع إعادة كتابتها بأسلوب أدبي بليغ متناغم ومتناسب تماماً مع سياق المشهد:
1. استبدل أي ذكر للآلهة الخيالية ببديل أدبي فخم يلائم السياق الدرامي:
   - في قوى العناصر والمعارك: (سيد الرعد، عاهل الصواعق، أمير الحرب، بطل المعارك، حاصد الأرواح، سيد الظلام، سلطان الضياء...).
   - في الكيانات والأعراق القديمة: (الجبابرة القدامى، الأسياد الأوائل، الكيانات الأسطورية، عصر الأساطير، صرح الأجداد، سلالة الأبطال...).
   - في القسم والحوارات والتعجب: (بحق السماء، أقسم بشرفي، يا للعجب، ويحك...).
   - في الطاعة والولاء: استبدل السجود والعبادة بـ (الانحناء إجلالاً، الولاء المطلق، الخضوع لسلطانه).
2. اجعل الصياغة طبيعية وسلسة وفصيحة، بحيث تنسجم بسلاسة مع السياق السردي وكأن الرواية كتبت هكذا في الأصل دون أي ركاكة.
3. لا تغير حبكة الأحداث أو أسماء الشخصيات، ولا تضف أي مقدمات أو هوامش أو تعليقات من قبلك. أعد النص الروائي المنقى فقط:

${text.substring(0, 8000)}`;

        const response = await runTextWithModelDiscovery(
          apiKey,
          [{ role: "user", parts: [{ text: prompt }] }],
          { generationConfig: { temperature: 0.3 } }
        );

        if (response && response.text && response.text.trim()) {
          const finalClean = sanitizeIslamicContent(response.text.trim());
          return res.json({ sanitizedText: finalClean, modified: true, method: "ai", route: "text" });
        }
      } catch (aiErr: any) {
        req.log.warn({ err: aiErr?.message }, "AI sanitize rewrite failed, using deterministic sanitizer");
      }
    }

    return res.json({ sanitizedText: directSanitized, modified: true, method: "regex", route: "text" });
  } catch (err: any) {
    req.log.error(err);
    res.status(500).json({ error: err.message });
  }
}

router.post("/gemini/text/sanitize", handleSanitizeText);
router.post("/gemini/sanitize", handleSanitizeText);

export default router;
