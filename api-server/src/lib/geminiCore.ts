import crypto from "crypto";
import { containsShirkOrProhibited } from "./sanitizer";

export const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

export interface DiscoveredModels {
  fetchedAt: number;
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
  const keys = [clientKey, serverKey].filter((k, i, arr) => k && k.length > 10 && arr.indexOf(k) === i);
  return { keys, userProvided: clientKey.length > 10 };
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

export async function fetchGoogleModelsList(
  apiKey: string
): Promise<{ ok: boolean; status: number; errorDetail?: string; models: any[] }> {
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

export async function discoverModelsForKey(apiKey: string): Promise<DiscoveredModels> {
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

export function containsDisallowedVisualRequest(text: string): string | null {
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
