import crypto from "crypto";
import { Router } from "express";
import { sanitizeIslamicContent, containsShirkOrProhibited } from "../lib/sanitizer";

const router = Router();

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

interface DiscoveredModels {
  fetchedAt: number;
  textModels: string[];
  imageContentModels: string[];
  imagenModels: string[];
}

const modelDiscoveryCache = new Map<string, DiscoveredModels>();
const DISCOVERY_TTL_MS = 10 * 60 * 1000;

function cleanKey(k?: string | null): string {
  return (k || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\r\n\t]/g, "");
}

function keyCacheId(apiKey: string): string {
  return crypto.createHash("sha256").update(apiKey).digest("hex").slice(0, 16);
}

function resolveApiKeys(req: any, bodyUserKey?: string, configUserKey?: string): { keys: string[]; userProvided: boolean } {
  const headerKey = cleanKey(req.headers?.["x-gemini-api-key"] as string);
  const clientKey = cleanKey(bodyUserKey || configUserKey || headerKey);
  const serverKey = cleanKey(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
  const keys = [clientKey, serverKey].filter((k, i, arr) => k && k.length > 10 && arr.indexOf(k) === i);
  return { keys, userProvided: clientKey.length > 10 };
}

function extractRawGoogleError(errMsg: string): string {
  try {
    const idx = errMsg.indexOf("{");
    if (idx !== -1) {
      const parsed = JSON.parse(errMsg.slice(idx));
      if (parsed?.error?.message) return String(parsed.error.message);
    }
  } catch {}
  return errMsg;
}

function formatGeminiError(errMsg: string): { status: number; error: string } {
  const cleanDetail = extractRawGoogleError(errMsg);
  const lower = cleanDetail.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("invalid api key")) {
    return {
      status: 400,
      error: `⚠️ مفتاح Gemini المدخل غير صالح. يرجى التأكد من نسخه بشكل صحيح من Google AI Studio.\n(${cleanDetail})`,
    };
  }
  if (lower.includes("limit: 0")) {
    return {
      status: 429,
      error: `⚠️ Google AI Studio أعاد حد استخدام (limit: 0) لهذا النموذج على هذا المفتاح/المشروع — هذا لا يعني أنك استهلكت حصتك، بل أن هذا النموذج غير مفعّل مجاناً لهذا المشروع أو المنطقة في Google Cloud. جرّب إنشاء مفتاح جديد في مشروع جديد (New Project) من Google AI Studio.\n(رد Google الفعلي: ${cleanDetail})`,
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("quota") || lower.includes("429")) {
    return {
      status: 429,
      error: `⚠️ حدّ الطلبات المؤقت من Google Gemini (429): انتظر بضع ثوانٍ ثم أعد المحاولة.\n(رد Google الفعلي: ${cleanDetail})`,
    };
  }
  return {
    status: 500,
    error: `⚠️ تعذر إتمام الطلب عبر الذكاء الاصطناعي: ${cleanDetail}`,
  };
}

function stripModelPrefix(name: string): string {
  return name.replace(/^models\//, "").trim();
}

function rankTextModel(id: string): number {
  const m = id.toLowerCase();
  // Prefer stable Flash & Flash-Lite models that have generous free-tier quotas first
  if (m === "gemini-2.5-flash") return 0;
  if (m === "gemini-2.5-flash-lite") return 5;
  if (m === "gemini-3.8-flash") return 10;
  if (m === "gemini-3-flash-preview" || m === "gemini-3.0-flash") return 12;
  if (m.startsWith("gemini-2.5") && m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 15;
  if (m.startsWith("gemini-3") && m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 20;
  if (m === "gemini-2.0-flash-lite" || m === "gemini-2.0-flash") return 30;
  if (m.includes("flash-lite") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 35;
  if (m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio") && !m.includes("live")) return 40;
  if (m === "gemini-2.5-pro") return 55;
  if (m.includes("pro") && !m.includes("image") && !m.includes("vision") && !m.includes("exp")) return 60;
  if (m.startsWith("gemma-3") && !m.includes("1b")) return 80;
  return 100;
}

function rankImageModel(id: string): number {
  const m = id.toLowerCase();
  if (m === "gemini-2.5-flash-image") return 5;
  if (m.startsWith("gemini-3") && m.includes("flash") && m.includes("image")) return 10;
  if (m.startsWith("gemini-3") && m.includes("image")) return 15;
  if (m.includes("image")) return 25;
  if (m.startsWith("imagen-4")) return 35;
  if (m.startsWith("imagen-3")) return 40;
  return 60;
}

async function fetchGoogleModelsList(apiKey: string): Promise<{ ok: boolean; status: number; errorDetail?: string; models: any[] }> {
  const resp = await fetch(`${GEMINI_BASE}/models?key=${encodeURIComponent(apiKey)}&pageSize=100`);
  const raw = await resp.text();
  let data: any = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, status: resp.status, errorDetail: raw.slice(0, 200), models: [] };
  }
  if (!resp.ok || data?.error) {
    return {
      ok: false,
      status: resp.status,
      errorDetail: data?.error?.message || `HTTP ${resp.status}`,
      models: [],
    };
  }
  return {
    ok: true,
    status: resp.status,
    models: Array.isArray(data?.models) ? data.models : [],
  };
}

async function discoverModelsForKey(apiKey: string): Promise<DiscoveredModels> {
  const cid = keyCacheId(apiKey);
  const cached = modelDiscoveryCache.get(cid);
  if (cached && Date.now() - cached.fetchedAt < DISCOVERY_TTL_MS) {
    return cached;
  }

  const fallback: DiscoveredModels = {
    fetchedAt: Date.now(),
    textModels: ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-3-flash-preview", "gemma-3-27b-it"],
    imageContentModels: ["gemini-2.5-flash-image", "gemini-3.1-flash-image-preview", "gemini-2.0-flash-exp-image-generation"],
    imagenModels: ["imagen-3.0-generate-002", "imagen-4.0-generate-001"],
  };

  try {
    const listed = await fetchGoogleModelsList(apiKey);
    if (!listed.ok) {
      if (listed.errorDetail && (listed.errorDetail.toLowerCase().includes("api_key_invalid") || listed.errorDetail.toLowerCase().includes("api key not valid"))) {
        throw new Error(listed.errorDetail);
      }
      return fallback;
    }

    const textList: string[] = [];
    const imgContentList: string[] = [];
    const imagenList: string[] = [];

    for (const item of listed.models) {
      const id = stripModelPrefix(String(item?.name || ""));
      if (!id) continue;
      const methods: string[] = Array.isArray(item?.supportedGenerationMethods) ? item.supportedGenerationMethods : [];
      const lower = id.toLowerCase();

      if (lower.startsWith("imagen") && (methods.includes("predict") || methods.includes("generateImages"))) {
        imagenList.push(id);
        continue;
      }

      if (methods.includes("generateContent")) {
        if (lower.includes("image") || lower.includes("nano-banana")) {
          imgContentList.push(id);
        } else if (
          (lower.includes("gemini") || lower.includes("gemma")) &&
          !lower.includes("embedding") &&
          !lower.includes("tts") &&
          !lower.includes("native-audio") &&
          !lower.includes("live") &&
          !lower.includes("robotics") &&
          !lower.includes("computer-use") &&
          !lower.includes("deep-research")
        ) {
          textList.push(id);
        }
      }
    }

    textList.sort((a, b) => rankTextModel(a) - rankTextModel(b));
    imgContentList.sort((a, b) => rankImageModel(a) - rankImageModel(b));
    imagenList.sort((a, b) => rankImageModel(a) - rankImageModel(b));

    const result: DiscoveredModels = {
      fetchedAt: Date.now(),
      textModels: textList.length > 0 ? textList : fallback.textModels,
      imageContentModels: imgContentList.length > 0 ? imgContentList : fallback.imageContentModels,
      imagenModels: imagenList.length > 0 ? imagenList : fallback.imagenModels,
    };

    modelDiscoveryCache.set(cid, result);
    return result;
  } catch (err: any) {
    if (String(err?.message || "").toLowerCase().includes("api key") || String(err?.message || "").toLowerCase().includes("api_key")) {
      throw err;
    }
    return fallback;
  }
}

async function callGeminiGenerateContentREST(
  apiKey: string,
  modelId: string,
  contents: any[],
  generationConfig?: Record<string, unknown>,
  safetySettings?: any[]
): Promise<{ text: string; candidates: any[]; parts: any[] }> {
  const cleanId = stripModelPrefix(modelId);
  const url = `${GEMINI_BASE}/models/${encodeURIComponent(cleanId)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload: Record<string, unknown> = { contents };
  if (generationConfig && Object.keys(generationConfig).length > 0) {
    payload.generationConfig = generationConfig;
  }
  if (safetySettings && safetySettings.length > 0 && !cleanId.toLowerCase().includes("gemma")) {
    payload.safetySettings = safetySettings;
  }

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const rawText = await resp.text();
  let json: any;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${resp.status}: ${rawText.slice(0, 200)}`);
  }

  if (!resp.ok || json?.error) {
    const errDetail = json?.error?.message || JSON.stringify(json?.error || rawText);
    const err: any = new Error(`[${cleanId}] ${errDetail}`);
    err.statusCode = resp.status;
    err.rawMessage = errDetail;
    throw err;
  }

  const candidates = Array.isArray(json?.candidates) ? json.candidates : [];
  const parts = Array.isArray(candidates[0]?.content?.parts) ? candidates[0].content.parts : [];
  const text = parts
    .filter((p: any) => typeof p?.text === "string" && !p?.thought)
    .map((p: any) => p.text)
    .join("");

  return { text, candidates, parts };
}

async function callImagenPredictREST(
  apiKey: string,
  modelId: string,
  prompt: string,
  aspectRatio: string = "3:4"
): Promise<{ mimeType: string; data: string } | null> {
  const cleanId = stripModelPrefix(modelId);
  const url = `${GEMINI_BASE}/models/${encodeURIComponent(cleanId)}:predict?key=${encodeURIComponent(apiKey)}`;

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: 1, aspectRatio },
    }),
  });

  const rawText = await resp.text();
  let json: any;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${resp.status}: ${rawText.slice(0, 200)}`);
  }

  if (!resp.ok || json?.error) {
    throw new Error(json?.error?.message || `Imagen HTTP ${resp.status}`);
  }

  const pred = Array.isArray(json?.predictions) ? json.predictions[0] : null;
  if (pred?.bytesBase64Encoded) {
    return {
      mimeType: pred.mimeType || "image/png",
      data: pred.bytesBase64Encoded,
    };
  }
  return null;
}

async function runTextWithModelDiscovery(
  apiKey: string,
  contents: any[],
  opts?: {
    preferredModel?: string;
    generationConfig?: Record<string, unknown>;
    safetySettings?: any[];
  }
): Promise<{ text: string; candidates: any[]; modelUsed: string }> {
  const discovered = await discoverModelsForKey(apiKey);
  const pref = opts?.preferredModel ? stripModelPrefix(opts.preferredModel) : "";
  const ordered = [
    ...(pref && discovered.textModels.includes(pref) ? [pref] : []),
    ...discovered.textModels,
  ].filter((m, i, arr) => m && arr.indexOf(m) === i);

  let firstQuotaErr: any = null;
  let lastErr: any = null;

  for (const currentModel of ordered.slice(0, 12)) {
    try {
      const res = await callGeminiGenerateContentREST(
        apiKey,
        currentModel,
        contents,
        opts?.generationConfig,
        opts?.safetySettings
      );
      if (res.text && res.text.trim()) {
        return { text: res.text, candidates: res.candidates, modelUsed: currentModel };
      }
    } catch (err: any) {
      lastErr = err;
      const msg = (err?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        throw err;
      }
      // Track rate-limit/quota errors ONLY after checking all candidate models
      if (!firstQuotaErr && (err?.statusCode === 429 || msg.includes("quota"))) {
        firstQuotaErr = err;
      }
    }
  }

  throw lastErr || firstQuotaErr || new Error("No working Gemini text model found for this API key");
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

function sanitizeSvgArtwork(rawSvg: string): string | null {
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0];
  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<image[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, "")
    .replace(/javascript:/gi, "");
  return svg;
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
    modelDiscoveryCache.delete(keyCacheId(activeKey));

    // Step 1: Check key authenticity against official Google /models directory first
    const listed = await fetchGoogleModelsList(activeKey);
    if (!listed.ok) {
      const formatted = formatGeminiError(listed.errorDetail || `HTTP ${listed.status}`);
      return res.status(formatted.status).json({ valid: false, error: formatted.error });
    }

    // Step 2: Try a quick generation across discovered text models
    try {
      const result = await runTextWithModelDiscovery(
        activeKey,
        [{ role: "user", parts: [{ text: "Reply with OK" }] }],
        { generationConfig: { maxOutputTokens: 16, temperature: 0 } }
      );

      return res.json({
        valid: true,
        modelUsed: result.modelUsed,
        message: `تم التحقق من المفتاح بنجاح (${result.modelUsed}) ✓`,
      });
    } catch (genErr: any) {
      const formatted = formatGeminiError(genErr?.message || "Generation check failed");
      return res.status(formatted.status).json({ valid: false, error: formatted.error });
    }
  } catch (err: any) {
    const formatted = formatGeminiError(err?.message || "Invalid key");
    return res.status(formatted.status).json({ valid: false, error: formatted.error });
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
    typeof configUserKey === "string" ? configUserKey : undefined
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
      return res.json({ text: sanitizedText, candidates: result.candidates, modelUsed: result.modelUsed });
    } catch (err: any) {
      lastError = err;
      const msg = (err?.message || "").toLowerCase();
      req.log.warn({ err: err?.message }, "Gemini generation failed on key");
      if (userProvided && (msg.includes("api_key_invalid") || msg.includes("api key not valid"))) {
        const formatted = formatGeminiError(err?.message || "");
        return res.status(formatted.status).json({ error: formatted.error });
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
    const discovered = await discoverModelsForKey(activeKey);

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
- Explicitly instructs the image model to render the exact book title text "${cleanTitle}" clearly and legibly in bold, elegant literary book-cover typography centered near the top or upper half.

Respond with valid JSON ONLY:
{"allowed": true, "imagePrompt": "..."}`;

    let safeImagePrompt = "";
    try {
      const reviewResp = await runTextWithModelDiscovery(
        activeKey,
        [{ role: "user", parts: [{ text: reviewPrompt }] }],
        { generationConfig: { temperature: 0.2, maxOutputTokens: 1024 } }
      );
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
      for (const imgModel of discovered.imageContentModels) {
        for (const useImageConfig of [true, false]) {
          try {
            const genCfg: Record<string, unknown> = useImageConfig
              ? { responseModalities: ["IMAGE", "TEXT"], imageConfig: { aspectRatio: "3:4" } }
              : { responseModalities: ["IMAGE", "TEXT"] };
            const res = await callGeminiGenerateContentREST(
              activeKey,
              imgModel,
              [{ role: "user", parts: [{ text: promptToUse }] }],
              genCfg
            );
            const imagePart = res.parts.find((p: any) => p?.inlineData?.data);
            if (imagePart?.inlineData?.data) {
              return {
                mimeType: imagePart.inlineData.mimeType || "image/png",
                data: imagePart.inlineData.data,
              };
            }
          } catch (err: any) {
            req.log.warn({ imgModel, useImageConfig, err: err?.message }, "Gemini image generation attempt failed");
            if (!String(err?.message || "").toLowerCase().includes("imageconfig")) {
              break;
            }
          }
        }
      }

      for (const imagenModel of discovered.imagenModels) {
        try {
          const img = await callImagenPredictREST(activeKey, imagenModel, promptToUse, "3:4");
          if (img) return img;
        } catch (err: any) {
          req.log.warn({ imagenModel, err: err?.message }, "Imagen generation attempt failed");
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
    if (generated) {
      let check = await verifyGeneratedCoverSafe(generated.mimeType, generated.data);
      if (!check.safe) {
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
    }

    // Fallback when Google's raster image models return limit:0 / unavailable on free-tier keys:
    // Use the customer's active Gemini text model to design high-art bespoke SVG book cover artwork + exact novel title!
    const svgPrompt = `You are a master book cover designer and SVG vector artist.
Create a rich, layered, atmospheric vertical book cover SVG artwork (exact viewBox="0 0 800 1066", width="800", height="1066") matching:
- Novel Title: "${cleanTitle}"
- Genre: "${genre}"
- Scene Description: "${cleanDesc}"

STRICT VISUAL & ISLAMIC RULES (ZERO EXCEPTIONS):
1. ZERO living beings with souls (ذوات أرواح): NO humans, faces, eyes, silhouettes of people, animals, birds, insects, creatures, or statues.
2. ZERO shirk, idols, crosses, pentagrams, witchcraft symbols, or religious mockery.
3. Depict ONLY atmospheric inanimate scenery matching the description using layered <defs> (<linearGradient>, <radialGradient>, <filter>), dramatic skies/moons/stars/lighting, mountains/dunes/ocean waves/architecture/arches/trees/lanterns/open books/paths/geometric borders/arabesque frames.
4. Render the exact novel title "${cleanTitle}" boldly, legibly, and artistically near the upper-center of the cover inside the SVG (using clean <text font-family="Amiri, Cairo, serif" font-weight="700" text-anchor="middle" x="400" ...>, wrapping across 2 <text> lines if the title is long, with a subtle dark/light contrast backing or shadow so it's crystal clear).
5. Include clean bottom watermark/label "روايتي" subtly near y="1015".
6. Output ONLY valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1066" width="800" height="1066">...</svg> with NO markdown code fences and NO <script> or external URLs.`;

    const svgResult = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: svgPrompt }] }],
      { generationConfig: { temperature: 0.7, maxOutputTokens: 4096 } }
    );

    const safeSvg = sanitizeSvgArtwork(svgResult.text || "");
    if (!safeSvg) {
      return res.status(500).json({ error: "⚠️ تعذر توليد تصميم الغلاف. يرجى إعادة المحاولة بوصف أوضح." });
    }

    return res.json({
      svgArtwork: safeSvg,
      title: cleanTitle,
      promptUsed: safeImagePrompt,
      modelUsed: svgResult.modelUsed,
    });
  } catch (err: any) {
    req.log.error({ err }, "Generate cover failed");
    const formatted = formatGeminiError(err?.message || String(err || "Unknown error"));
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
