import crypto from "crypto";
import { containsShirkOrProhibited } from "./sanitizer";

export const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

export interface DiscoveredModels {
  fetchedAt: number;
  verifiedWithGoogle: boolean;
  textModels: string[];
  imageContentModels: string[];
  imagenModels: string[];
}

const modelDiscoveryCache = new Map<string, DiscoveredModels>();
const DISCOVERY_TTL_MS = 10 * 60 * 1000;

export function cleanKey(k?: string | null): string {
  return (k || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\r\n\t]/g, "");
}

export function keyCacheId(apiKey: string): string {
  return crypto.createHash("sha256").update(apiKey).digest("hex").slice(0, 16);
}

export function clearModelCacheForKey(apiKey: string): void {
  modelDiscoveryCache.delete(keyCacheId(apiKey));
}

export function resolveApiKeys(
  req: any,
  bodyUserKey?: string,
  configUserKey?: string,
  channel: "text" | "image" | "any" = "any"
): { keys: string[]; userProvided: boolean } {
  const channelHeader =
    channel === "image"
      ? cleanKey(req.headers?.["x-gemini-image-key"] as string)
      : channel === "text"
      ? cleanKey(req.headers?.["x-gemini-text-key"] as string)
      : "";
  const headerKey = cleanKey(
    channelHeader ||
      (req.headers?.["x-gemini-api-key"] as string) ||
      (req.headers?.["x-gemini-image-key"] as string) ||
      (req.headers?.["x-gemini-text-key"] as string)
  );
  const clientKey = cleanKey(bodyUserKey || configUserKey || headerKey);
  const serverKey = cleanKey(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
  if (clientKey.length > 10) {
    return { keys: [clientKey], userProvided: true };
  }
  const fallbackKeys = serverKey.length > 10 ? [serverKey] : [];
  return { keys: fallbackKeys, userProvided: false };
}

export function extractRawGoogleError(errMsg: string): string {
  try {
    const idx = errMsg.indexOf("{");
    if (idx !== -1) {
      const parsed = JSON.parse(errMsg.slice(idx));
      if (parsed?.error?.message) return String(parsed.error.message);
    }
  } catch {}
  return errMsg;
}

export function formatGeminiError(errMsg: string, context: "text" | "image" = "text"): { status: number; error: string } {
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
        error: `⚠️ حساب Google AI Studio المجاني يضع قيداً على نماذج صور Gemini المباشرة (limit: 0 بدون فواتير Google Cloud)، وتعذر مؤقتاً تشغيل محرك الرسم البديل. حاول مجدداً بعد لحظات أو فعّل الفوترة في Google AI Studio.\n(رد Google الفعلي: ${cleanDetail})`,
      };
    }
    return {
      status: 429,
      error: `⏳ انتهى الليمت / الحصة المتاحة لهذا النموذج على هذا المفتاح (limit: 0). جرّب إنشاء مفتاح جديد في مشروع جديد (New Project) من Google AI Studio.\n(رد Google الفعلي: ${cleanDetail})`,
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("quota") || lower.includes("429")) {
    if (context === "image") {
      return {
        status: 429,
        error: `⏳ انتهى الليمت المؤقت لصنع الصور على مفتاح Gemini (429). يرجى الانتظار قليلاً ثم المحاولة مجدداً أو تجربة مفتاح آخر في «الإعدادات».\n(رد Google الفعلي: ${cleanDetail})`,
      };
    }
    return {
      status: 429,
      error: `⏳ انتهى الليمت / حد الطلبات المؤقت من Google Gemini (429): انتظر بضع ثوانٍ ثم أعد المحاولة.\n(رد Google الفعلي: ${cleanDetail})`,
    };
  }
  if (lower.includes("billing") || lower.includes("paid tier") || lower.includes("not supported") || lower.includes("not found")) {
    if (context === "image") {
      return {
        status: 429,
        error: `⚠️ مفتاح Gemini الحالي لا يملك صلاحية/حصة صنع الصور في Google AI Studio (${cleanDetail}).`,
      };
    }
  }
  return {
    status: 500,
    error: `⚠️ تعذر إتمام الطلب عبر الذكاء الاصطناعي: ${cleanDetail}`,
  };
}

export function stripModelPrefix(name: string): string {
  return name.replace(/^models\//, "").trim();
}

export function parseJsonLoose(rawText: string): any {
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

export function extractInlineImageFromParts(parts: any[]): { mimeType: string; data: string } | null {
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
  if (m === "gemini-3.5-flash") return 0;
  if (m === "gemini-3.5-flash-lite") return 3;
  if (m === "gemini-3.8-flash") return 5;
  if (m === "gemini-3-flash-preview" || m === "gemini-3.0-flash") return 8;
  if (m.startsWith("gemini-3") && m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 12;
  if (m === "gemini-2.5-flash") return 18;
  if (m === "gemini-2.5-flash-lite") return 22;
  if (m.startsWith("gemini-2.5") && m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 25;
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

export async function fetchGoogleModelsList(
  apiKey: string
): Promise<{ ok: boolean; status: number; errorDetail?: string; models: any[] }> {
  const resp = await fetch(`${GEMINI_BASE}/models?key=${encodeURIComponent(apiKey)}&pageSize=100`, {
    signal: AbortSignal.timeout(8000),
  });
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

export async function discoverModelsForKey(apiKey: string): Promise<DiscoveredModels> {
  const cid = keyCacheId(apiKey);
  const cached = modelDiscoveryCache.get(cid);
  if (cached && Date.now() - cached.fetchedAt < DISCOVERY_TTL_MS) {
    return cached;
  }

  const fallback: DiscoveredModels = {
    fetchedAt: Date.now(),
    verifiedWithGoogle: false,
    textModels: ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3-flash-preview", "gemini-2.5-flash", "gemma-3-27b-it"],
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
      if (
        listed.errorDetail &&
        (listed.errorDetail.toLowerCase().includes("api_key_invalid") ||
          listed.errorDetail.toLowerCase().includes("api key not valid"))
      ) {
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
      verifiedWithGoogle: true,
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

export async function callGeminiGenerateContentREST(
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
    signal: AbortSignal.timeout(12000),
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

export async function callImagenPredictREST(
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
    signal: AbortSignal.timeout(12000),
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

export async function runTextWithModelDiscovery(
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

  for (const currentModel of ordered.slice(0, 6)) {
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

function stripNegatedVisualClauses(text: string): string {
  return text
    .replace(
      /(?:^|[\s.,!؟،؛:()\-'"«»])(?:بدون|من دون|دون|بلا|خالي من|خالٍ من|خاليه من|خالية من|لا يوجد|لا يحتوي على|عدم وجود|without|no|zero|free of)\s+[^.,!؟،؛\n]{1,60}/giu,
      " "
    )
    .trim();
}

export function containsDisallowedVisualRequest(text: string): string | null {
  if (!text || typeof text !== "string") return null;
  const activeText = stripNegatedVisualClauses(text);
  const lower = activeText.toLowerCase();
  const b = "(?:^|[\\s.,!؟،؛:()\\-'\"«»])";
  const a = "(?=$|[\\s.,!؟،؛:()\\-'\"«»])";

  // القانون ١: الشيء الوحيد الممنوع في ذوات الأرواح = رسم إنسان واضح أو حيوان واضح (بما في ذلك دبل/تغطية وجه الإنسان)
  const livingBeingTokensAr =
    "(?:[وفبكل]?(?:ال)?(?:إنسان|انسان|بشر|أشخاص|اشخاص|شخص|رجل|رجال|امرأة|امراة|نساء|فتاة|بنت|بنات|ولد|أولاد|شاب|شباب|طفل|طفلة|أطفال|وجوه|ملامح|أجساد|جسد|جسم بشري|محارب|فارس|أمير|أميرة|ساحر|ساحرة|بورتريه|حيوان|حيوانات|طائر|طيور|حشرة|حشرات|سمك|سمكة|أسماك|ثعبان|أفعى|نسر|صقر|غراب|بومة|حمامة|أسد|نمر|فهد|ذئب|ثعلب|حصان|خيول|جمل|ناقة|قطة|قطط|كلب|كلاب|دببة|غزال|تنين|وحش|مخلوق|كائن حي|ديناصور|عنكبوت|عقرب))";
  const livingBeingBoundaryAr = new RegExp(`${b}${livingBeingTokensAr}${a}`, "u");
  const obscuredHumanAr = /(?:دبل\s+على\s+وجه|طمس\s+وجه|تمويه\s+وجه|وجه\s+(?:إنسان|انسان|مغطى|مطمس|مموه)|تمثال\s+(?:إنسان|انسان|حيوان))/u;

  const livingBeingEn =
    /\b(human|humans|person|people|man|men|woman|women|girl|girls|boy|boys|child|children|kid|kids|portrait|human face|faces|human body|warrior|knight|prince|princess|wizard|witch|animal|animals|bird|birds|eagle|owl|crow|raven|lion|tiger|wolf|fox|horse|horses|cat|cats|dog|dogs|fish|snake|dragon|monster|creature|living being|dinosaur|insect|butterfly|spider|blurred face|censored face|masked face|statue of a human|statue of an animal)\b/i;

  if (livingBeingBoundaryAr.test(activeText) || obscuredHumanAr.test(activeText) || livingBeingEn.test(lower)) {
    return "⛔ الشيء الوحيد الممنوع (ذوات أرواح) هو رسم إنسان واضح أو حيوان واضح (ولا يُقبل طمس أو دبل على وجه الإنسان). أما أي جماد مثل الكنبة والطاولة والأثاث والمباني والطبيعة فعادي ومسموح 100%.";
  }

  // القانون ٢: الشرك أو شيء حرام أو مخالف للدين
  const shirkOrHaramAr =
    new RegExp(`${b}(?:[وفبكل]?(?:ال)?(?:صنم|أصنام|وثن|أوثان|آلهة|الهة|تأليه|ألوهية|صليب|صلبان|طلاسم|خمر|خمور|مسكرات|نبيذ|كحول|قمار|عري|عارية|عاري|تبرج|إغراء|إباحي|شيطان|إبليس))${a}`, "u");
  const shirkPhrasesAr = /(?:سحر\s+أسود|طقوس\s+سحر|استهزاء\s+بالدين|سخرية\s+من\s+الدين|إساءة\s+للدين)/u;
  const shirkOrHaramEn =
    /\b(idol|idols|pagan|god|gods|goddess|deity|crucifix|cross symbol|pentagram|occult|satanic|witchcraft ritual|mockery of religion|blasphemy|alcohol|wine|beer|whiskey|gambling|nude|naked|nsfw|erotic|porn|demon|devil)\b/i;

  if (shirkOrHaramAr.test(activeText) || shirkPhrasesAr.test(activeText) || shirkOrHaramEn.test(lower) || containsShirkOrProhibited(activeText)) {
    return "⛔ ممنوع حسب القوانين: الوصف يتضمن شركاً أو شيئاً محرماً أو مخالفاً للدين. الباقي كله من الجمادات والأثاث والطبيعة مسموح.";
  }

  return null;
}
