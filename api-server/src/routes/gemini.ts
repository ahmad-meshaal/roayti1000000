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

function formatGeminiError(errMsg: string, context: "text" | "image" = "text"): { status: number; error: string } {
  const cleanDetail = extractRawGoogleError(errMsg);
  const lower = cleanDetail.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("invalid api key")) {
    return {
      status: 400,
      error: `⚠️ مفتاح Gemini المدخل غير صالح. يرجى التأكد من نسخه بشكل صحيح من Google AI Studio.\n(${cleanDetail})`,
    };
  }
  if (lower.includes("limit: 0")) {
    if (context === "image") {
      return {
        status: 429,
        error: `⚠️ Google AI Studio أرجع حد استخدام (limit: 0) لنماذج الصور.\n(${cleanDetail})`,
      };
    }
    return {
      status: 429,
      error: `⚠️ Google AI Studio أعاد حد استخدام (limit: 0) لهذا النموذج على هذا المفتاح/المشروع. جرّب إنشاء مفتاح جديد في مشروع جديد (New Project) من Google AI Studio.\n(رد Google الفعلي: ${cleanDetail})`,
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

function parseJsonLoose(rawText: string): any {
  const cleaned = (rawText || "").replace(/```json\n?|\n?```/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Invalid JSON");
  }
}

function stripModelPrefix(name: string): string {
  return name.replace(/^models\//, "").trim();
}

function extractInlineImageFromParts(parts: any[]): { mimeType: string; data: string } | null {
  if (!Array.isArray(parts)) return null;
  for (const p of parts) {
    const inline = p?.inlineData || p?.inline_data;
    if (inline?.data && typeof inline.data === "string") {
      return {
        mimeType: inline.mimeType || inline.mime_type || "image/png",
        data: inline.data,
      };
    }
  }
  return null;
}

function rankTextModel(id: string): number {
  const m = id.toLowerCase();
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
  if (m === "gemini-3.1-flash-image" || m === "gemini-3.1-flash-image-preview") return 0;
  if (m.startsWith("gemini-3") && m.includes("flash") && m.includes("image")) return 3;
  if (m.includes("nano-banana")) return 5;
  if (m.startsWith("gemini-3") && m.includes("image")) return 8;
  if (m === "gemini-2.5-flash-image") return 12;
  if (m.includes("flash") && m.includes("image")) return 16;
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
    imageContentModels: [
      "gemini-3.1-flash-image-preview",
      "gemini-3.1-flash-image",
      "gemini-3-pro-image-preview",
      "nano-banana-pro-preview",
      "gemini-2.5-flash-image",
    ],
    imagenModels: [],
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
      imageContentModels: imgContentList,
      imagenModels: imagenList,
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
    const errDetail = json?.error?.message || `Imagen HTTP ${resp.status}`;
    const err: any = new Error(`[${cleanId}] ${errDetail}`);
    err.statusCode = resp.status;
    throw err;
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

function stripDiffusionNegations(prompt: string): string {
  return (prompt || "")
    .replace(/\b(?:no|zero|without|never|free of|empty of|avoid)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|boys?|girls?|child(?:ren)?|faces?|eyes?|hands?|silhouettes?|figures?|animals?|birds?|insects?|dragons?|monsters?|creatures?|statues?|idols?|cross(?:es)?|symbols?|text|letters?|watermarks?)\b/gi, "")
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
  const cleanPrompt = prompt.slice(0, 650);
  // IMPORTANT: Do NOT pass enhance=true (hits overloaded Classic API 503) and NEVER fire burst back-to-back calls (45s IP rate limit)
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

  // If short cooldown (<= 16s), wait politely once and retry
  if (typeof first.retryAfterSeconds === "number" && first.retryAfterSeconds > 0 && first.retryAfterSeconds <= 16) {
    await new Promise((r) => setTimeout(r, (first.retryAfterSeconds! + 1) * 1000));
    return await tryOnce();
  }

  return first;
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

    const listed = await fetchGoogleModelsList(activeKey);
    if (!listed.ok) {
      const formatted = formatGeminiError(listed.errorDetail || `HTTP ${listed.status}`);
      return res.status(formatted.status).json({ valid: false, error: formatted.error });
    }

    const result = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: "Reply with OK" }] }],
      { generationConfig: { maxOutputTokens: 16, temperature: 0 } }
    );

    return res.json({
      valid: true,
      modelUsed: result.modelUsed,
      message: `تم التحقق من المفتاح وتفعيله بنجاح! جميع ميزات الذكاء الاصطناعي وتصميم الأغلفة جاهزة (${result.modelUsed}) ✓`,
    });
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

    const { keys } = resolveApiKeys(req, bodyKey);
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

    // If JSON parsing failed and description contains non-Latin script (e.g. Arabic), translate faithfully into English painted artwork prompt via Gemini
    if (!backgroundScenePrompt || /[\u0600-\u06FF]/.test(backgroundScenePrompt)) {
      try {
        const transResp = await runTextWithModelDiscovery(
          activeKey,
          [
            {
              role: "user",
              parts: [
                {
                  text: `Translate this book cover visual description into one concise, vivid English prompt (under 55 words) for a stylized digital oil painting literary book cover illustration (NOT a photograph). Keep EVERY specific inanimate object/place mentioned, NO humans/animals/birds, NO text: "${cleanDesc}"`,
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
      // ONLY try real image models actually discovered on this key's /v1beta/models list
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

    // Attempt 1: Native Google AI image models on the customer's key (if billing/image tier is active)
    const googleGenerated = await tryGenerateWithGoogleImageModels(geminiImagePrompt);
    if (googleGenerated) {
      let check = await verifyGeneratedCoverSafe(googleGenerated.mimeType, googleGenerated.data);
      if (check.safe) {
        return res.json({
          imageDataUrl: `data:${googleGenerated.mimeType};base64,${googleGenerated.data}`,
          needsTitleOverlay: false,
          promptUsed: geminiImagePrompt,
          modelUsed: googleGenerated.modelUsed,
        });
      }
      // Retry once if unsafe
      const ultraSafeGoogle = await tryGenerateWithGoogleImageModels(
        `Empty uninhabited atmospheric book cover illustration, misty landscape or ancient stone courtyard, warm lantern glow, zero humans, zero faces, zero animals, zero birds, zero idols, zero crosses, prominent book title "${cleanTitle}".`
      );
      if (ultraSafeGoogle) {
        const retryCheck = await verifyGeneratedCoverSafe(ultraSafeGoogle.mimeType, ultraSafeGoogle.data);
        if (retryCheck.safe) {
          return res.json({
            imageDataUrl: `data:${ultraSafeGoogle.mimeType};base64,${ultraSafeGoogle.data}`,
            needsTitleOverlay: false,
            promptUsed: geminiImagePrompt,
            modelUsed: ultraSafeGoogle.modelUsed,
          });
        }
      }
      return res.status(400).json({
        error: `⛔ تم رفض الغلاف المولد لأنه يحتوي على عناصر مخالفة (${check.reason || "ذوات أرواح أو رموز غير مسموح بها"}). يرجى تعديل الوصف ليكون مشهداً طبيعياً أو معمارياً فقط.`,
        rejected: true,
      });
    }

    // Attempt 2 (Primary High-Res AI Generator): Real FLUX.1-schnell neural painting on backend + Gemini Vision Sharia safety check
    const fluxImage = await fetchFluxSchnellRealImage(backgroundScenePrompt);
    if (fluxImage) {
      let visionCheck = await verifyGeneratedCoverSafe(fluxImage.mimeType, fluxImage.data);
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
      });
    }

    // Attempt 3 (Backup): Pollinations server-side -> client_render fallback only if FLUX.1 Spaces were busy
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
    });
  } catch (err: any) {
    req.log.error({ err }, "Generate real cover failed");
    const formatted = formatGeminiError(err?.message || String(err || "Unknown error"), "image");
    return res.status(formatted.status).json({ error: formatted.error });
  }
});

router.post("/gemini/audit-cover", async (req, res) => {
  try {
    const { imageBase64 = "", mimeType = "image/jpeg", userApiKey: bodyKey } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      userApiKey?: string;
    };
    const { keys } = resolveApiKeys(req, bodyKey);
    if (keys.length === 0 || !imageBase64) {
      return res.json({ safe: true });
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
    });
  } catch {
    return res.json({ safe: true });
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
