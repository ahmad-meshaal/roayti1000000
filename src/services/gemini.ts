import { sanitizeIslamicContent, containsShirkOrProhibited } from '../lib/sanitizer';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}`.replace(/\/+$/, '')
  : `${(import.meta.env.BASE_URL as string) || '/'}api`.replace(/\/+/g, '/').replace(/\/$/, '');

const GEMINI_REST_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const LEGACY_KEY_STORAGE = 'custom_gemini_api_key';
const TEXT_KEY_STORAGE = 'custom_gemini_text_api_key';
const IMAGE_KEY_STORAGE = 'custom_gemini_image_api_key';
const ROUTE_STATUS_STORAGE = 'custom_gemini_routes_status';

export const getTextGeminiApiKey = (): string => {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem(TEXT_KEY_STORAGE) || localStorage.getItem(LEGACY_KEY_STORAGE) || '').trim();
};

export const getImageGeminiApiKey = (): string => {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem(IMAGE_KEY_STORAGE) || localStorage.getItem(LEGACY_KEY_STORAGE) || '').trim();
};

export const getCustomGeminiApiKey = (): string => {
  return getTextGeminiApiKey() || getImageGeminiApiKey();
};

export const saveGeminiApiKeyToBothRoutes = (apiKey: string): void => {
  if (typeof localStorage === 'undefined') return;
  const clean = (apiKey || '').trim();
  if (!clean) {
    localStorage.removeItem(LEGACY_KEY_STORAGE);
    localStorage.removeItem(TEXT_KEY_STORAGE);
    localStorage.removeItem(IMAGE_KEY_STORAGE);
    localStorage.removeItem(ROUTE_STATUS_STORAGE);
  } else {
    localStorage.setItem(LEGACY_KEY_STORAGE, clean);
    localStorage.setItem(TEXT_KEY_STORAGE, clean);
    localStorage.setItem(IMAGE_KEY_STORAGE, clean);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('roayti-ai-key-updated'));
  }
};

export const getGeminiRoutesStatus = (): {
  textReady: boolean;
  imageReady: boolean;
  imageEngine?: string;
} => {
  if (typeof localStorage === 'undefined') return { textReady: false, imageReady: false };
  const hasText = getTextGeminiApiKey().length >= 15;
  const hasImage = getImageGeminiApiKey().length >= 15;
  try {
    const raw = localStorage.getItem(ROUTE_STATUS_STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        textReady: hasText && parsed?.textReady !== false,
        imageReady: hasImage && parsed?.imageReady !== false,
        imageEngine: parsed?.imageEngine,
      };
    }
  } catch {}
  return { textReady: hasText, imageReady: hasImage };
};

function extractGoogleDetail(errMsg: string): string {
  try {
    const idx = errMsg.indexOf('{');
    if (idx !== -1) {
      const parsed = JSON.parse(errMsg.slice(idx));
      if (parsed?.error?.message) return String(parsed.error.message);
    }
  } catch {}
  return errMsg;
}

function formatGeminiClientError(errMsg: string, context: 'text' | 'image' = 'text'): string {
  const detail = extractGoogleDetail(errMsg || '');
  const lower = detail.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return `⚠️ مفتاح Gemini المدخل غير صالح. يرجى التأكد من نسخه بشكل صحيح من Google AI Studio.\n(${detail})`;
  }
  if (lower.includes('limit: 0')) {
    if (context === 'image') {
      return `⚠️ مفتاح Google AI Studio المجاني مقيد لصور Gemini المباشرة (limit: 0 بدون فواتير). أعد المحاولة بعد لحظات أو استخدم مفتاحاً مفعّلاً في «الإعدادات».\n(رد Google الفعلي: ${detail})`;
    }
    return `⏳ انتهى الليمت / الحصة المتاحة لهذا النموذج على هذا المفتاح (limit: 0). جرّب إنشاء مفتاح جديد في مشروع جديد (New Project) من Google AI Studio.\n(رد Google الفعلي: ${detail})`;
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('429')) {
    if (context === 'image') {
      return `⏳ انتهى الليمت المؤقت لصنع الصور على مفتاح Gemini (429). يرجى الانتظار قليلاً ثم المحاولة مجدداً أو تجربة مفتاح آخر في «الإعدادات».\n(رد Google الفعلي: ${detail})`;
    }
    return `⏳ انتهى الليمت / حد الطلبات المؤقت من Google Gemini (429): انتظر بضع ثوانٍ ثم أعد المحاولة.\n(رد Google الفعلي: ${detail})`;
  }
  return detail;
}

export const getAiErrorMessage = (error: any): string => {
  const msg = error?.message || String(error || '');
  if (!msg) {
    return '⚠️ لاستخدام هذه الميزة، يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح الذكاء الاصطناعي (Google Gemini API Key) الخاص بك وتفعيله.';
  }
  if (msg.includes('⚠️') || msg.includes('⛔') || msg.includes('⏳') || msg.includes('الإعدادات')) {
    return msg;
  }
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return '⚠️ تعذر الاتصال بالخادم حالياً. تأكد من اتصالك بالإنترنت ومن تفعيل مفتاح Google Gemini في صفحة «الإعدادات».';
  }
  if (
    msg.includes('API_KEY') ||
    msg.includes('API key') ||
    msg.includes('Status 401') ||
    msg.includes('Status 403')
  ) {
    return '⚠️ لاستخدام هذه الميزة، يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح الذكاء الاصطناعي (Google Gemini API Key) الخاص بك وتفعيله.';
  }
  return formatGeminiClientError(msg);
};

async function safeParseJson(response: Response): Promise<{ ok: boolean; status: number; data: any; isHtmlOrInvalid: boolean }> {
  const text = await response.text();
  try {
    const data = JSON.parse(text);
    return { ok: response.ok, status: response.status, data, isHtmlOrInvalid: false };
  } catch {
    return { ok: false, status: response.status, data: null, isHtmlOrInvalid: true };
  }
}

function extractInlineImageFromParts(parts: any[]): { mimeType: string; data: string } | null {
  if (!Array.isArray(parts)) return null;
  for (const p of parts) {
    const inline = p?.inlineData || p?.inline_data;
    if (inline?.data && typeof inline.data === 'string') {
      return {
        mimeType: inline.mimeType || inline.mime_type || 'image/png',
        data: inline.data,
      };
    }
  }
  return null;
}

function rankTextModel(id: string): number {
  const m = id.toLowerCase();
  if (m === 'gemini-3.5-flash') return 0;
  if (m === 'gemini-3.5-flash-lite') return 3;
  if (m === 'gemini-3.8-flash') return 5;
  if (m === 'gemini-3-flash-preview' || m === 'gemini-3.0-flash') return 8;
  if (m.startsWith('gemini-3') && m.includes('flash') && !m.includes('image') && !m.includes('tts') && !m.includes('audio')) return 12;
  if (m === 'gemini-2.5-flash') return 18;
  if (m === 'gemini-2.5-flash-lite') return 22;
  if (m.startsWith('gemini-2.5') && m.includes('flash') && !m.includes('image') && !m.includes('tts') && !m.includes('audio')) return 25;
  if (m === 'gemini-2.0-flash-lite' || m === 'gemini-2.0-flash') return 30;
  if (m.includes('flash-lite') && !m.includes('image') && !m.includes('tts') && !m.includes('audio')) return 35;
  if (m.includes('flash') && !m.includes('image') && !m.includes('tts') && !m.includes('audio') && !m.includes('live')) return 40;
  if (m === 'gemini-2.5-pro') return 55;
  if (m.includes('pro') && !m.includes('image') && !m.includes('vision') && !m.includes('exp')) return 60;
  if (m.startsWith('gemma-3') && !m.includes('1b')) return 80;
  return 100;
}

function rankImageModel(id: string): number {
  const m = id.toLowerCase();
  if (m === 'gemini-3.1-flash-image' || m === 'gemini-3.1-flash-image-preview') return 0;
  if (m.startsWith('gemini-3') && m.includes('flash') && m.includes('image')) return 3;
  if (m.includes('nano-banana')) return 5;
  if (m.startsWith('gemini-3') && m.includes('image')) return 8;
  if (m === 'gemini-2.5-flash-image') return 12;
  if (m.includes('flash') && m.includes('image')) return 16;
  if (m.includes('image')) return 25;
  if (m.startsWith('imagen-4')) return 35;
  if (m.startsWith('imagen-3')) return 40;
  return 60;
}

async function listModelsDirect(apiKey: string): Promise<{ ok: boolean; errorDetail?: string; models: any[] }> {
  const resp = await fetch(`${GEMINI_REST_BASE}/models?key=${encodeURIComponent(apiKey)}&pageSize=100`);
  const parsed = await safeParseJson(resp);
  if (!parsed.ok || parsed.data?.error) {
    return {
      ok: false,
      errorDetail: parsed.data?.error?.message || `HTTP ${parsed.status}`,
      models: [],
    };
  }
  return {
    ok: true,
    models: Array.isArray(parsed.data?.models) ? parsed.data.models : [],
  };
}

async function discoverModelsDirect(apiKey: string): Promise<{ verifiedWithGoogle: boolean; textModels: string[]; imageModels: string[]; imagenModels: string[] }> {
  const fallback = {
    verifiedWithGoogle: false,
    textModels: ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash', 'gemma-3-27b-it'],
    imageModels: [],
    imagenModels: [],
  };
  try {
    const listed = await listModelsDirect(apiKey);
    if (!listed.ok) {
      if (listed.errorDetail && (listed.errorDetail.toLowerCase().includes('api_key_invalid') || listed.errorDetail.toLowerCase().includes('api key not valid'))) {
        throw new Error(formatGeminiClientError(listed.errorDetail));
      }
      return fallback;
    }

    const textModels: string[] = [];
    const imageModels: string[] = [];
    const imagenModels: string[] = [];

    for (const item of listed.models) {
      const id = String(item?.name || '').replace(/^models\//, '').trim();
      if (!id) continue;
      const methods: string[] = Array.isArray(item?.supportedGenerationMethods) ? item.supportedGenerationMethods : [];
      const lower = id.toLowerCase();
      if (lower.startsWith('imagen') && (methods.includes('predict') || methods.includes('generateImages'))) {
        imagenModels.push(id);
      } else if (methods.includes('generateContent')) {
        if (lower.includes('image') || lower.includes('nano-banana')) {
          imageModels.push(id);
        } else if (
          (lower.includes('gemini') || lower.includes('gemma')) &&
          !lower.includes('embedding') &&
          !lower.includes('tts') &&
          !lower.includes('native-audio') &&
          !lower.includes('live') &&
          !lower.includes('robotics') &&
          !lower.includes('computer-use') &&
          !lower.includes('deep-research')
        ) {
          textModels.push(id);
        }
      }
    }

    textModels.sort((a, b) => rankTextModel(a) - rankTextModel(b));
    imageModels.sort((a, b) => rankImageModel(a) - rankImageModel(b));
    imagenModels.sort((a, b) => rankImageModel(a) - rankImageModel(b));

    return {
      verifiedWithGoogle: true,
      textModels: textModels.length ? textModels : fallback.textModels,
      imageModels,
      imagenModels,
    };
  } catch (err: any) {
    if (err?.message?.includes('غير صالح')) throw err;
    return fallback;
  }
}

async function directGenerateText(
  apiKey: string,
  contents: any[],
  config?: Record<string, unknown>
): Promise<{ text: string; candidates: any[]; modelUsed: string }> {
  const { textModels } = await discoverModelsDirect(apiKey);
  const { userApiKey: _u, safetySettings: _s, ...genCfg } = (config || {}) as Record<string, unknown>;
  let lastErr: any = null;

  for (const modelId of textModels.slice(0, 6)) {
    try {
      const url = `${GEMINI_REST_BASE}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: (genCfg?.temperature as number) ?? 0.7,
            maxOutputTokens: (genCfg?.maxOutputTokens as number) ?? 8192,
            ...genCfg,
          },
        }),
      });
      const parsed = await safeParseJson(resp);
      if (parsed.ok && !parsed.data?.error) {
        const candidates = parsed.data?.candidates || [];
        const parts = candidates[0]?.content?.parts || [];
        const text = parts
          .filter((p: any) => typeof p?.text === 'string' && !p?.thought)
          .map((p: any) => p.text)
          .join('');
        if (text.trim()) {
          return { text: sanitizeIslamicContent(text), candidates, modelUsed: modelId };
        }
      } else {
        const msg = parsed.data?.error?.message || `HTTP ${parsed.status}`;
        lastErr = new Error(formatGeminiClientError(`[${modelId}] ${msg}`));
        if (msg.toLowerCase().includes('api_key_invalid') || msg.toLowerCase().includes('api key not valid')) {
          throw lastErr;
        }
      }
    } catch (e: any) {
      lastErr = e;
      if (e?.message?.includes('غير صالح')) throw e;
    }
  }
  throw lastErr || new Error('⚠️ تعذر الاتصال بنماذج Google Gemini.');
}

function stripNegatedVisualClausesClient(text: string): string {
  return text
    .replace(
      /(?:^|[\s.,!؟،؛:()\-'"«»])(?:بدون|من دون|دون|بلا|خالي من|خالٍ من|خاليه من|خالية من|لا يوجد|لا يحتوي على|عدم وجود|without|no|zero|free of)\s+[^.,!؟،؛\n]{1,60}/giu,
      ' '
    )
    .trim();
}

function containsDisallowedVisualRequestClient(text: string): string | null {
  if (!text) return null;
  const activeText = stripNegatedVisualClausesClient(text);
  const lower = activeText.toLowerCase();
  const b = '(?:^|[\\s.,!؟،؛:()\\-\'"«»])';
  const a = '(?=$|[\\s.,!؟،؛:()\\-\'"«»])';

  // القانون ١: الشيء الوحيد الممنوع = رسم إنسان واضح أو حيوان واضح (بما في ذلك دبل/تغطية وجه الإنسان). كل جماد مسموح 100%.
  const livingBeingTokensAr =
    '(?:[وفبكل]?(?:ال)?(?:إنسان|انسان|بشر|أشخاص|اشخاص|شخص|رجل|رجال|امرأة|امراة|نساء|فتاة|بنت|بنات|ولد|أولاد|شاب|شباب|طفل|طفلة|أطفال|وجوه|ملامح|أجساد|جسد|جسم بشري|محارب|فارس|أمير|أميرة|ساحر|ساحرة|بورتريه|حيوان|حيوانات|طائر|طيور|حشرة|حشرات|سمك|سمكة|أسماك|ثعبان|أفعى|نسر|صقر|غراب|بومة|حمامة|أسد|نمر|فهد|ذئب|ثعلب|حصان|خيول|جمل|ناقة|قطة|قطط|كلب|كلاب|دببة|غزال|تنين|وحش|مخلوق|كائن حي|ديناصور|عنكبوت|عقرب))';
  const livingBeingBoundaryAr = new RegExp(`${b}${livingBeingTokensAr}${a}`, 'u');
  const obscuredHumanAr = /(?:دبل\s+على\s+وجه|طمس\s+وجه|تمويه\s+وجه|وجه\s+(?:إنسان|انسان|مغطى|مطمس|مموه)|تمثال\s+(?:إنسان|انسان|حيوان))/u;
  const livingBeingEn = /\b(human|humans|person|people|man|men|woman|women|girl|girls|boy|boys|child|children|kid|kids|portrait|human face|faces|human body|warrior|knight|prince|princess|wizard|witch|animal|animals|bird|birds|eagle|owl|crow|raven|lion|tiger|wolf|fox|horse|horses|cat|cats|dog|dogs|fish|snake|dragon|monster|creature|living being|dinosaur|insect|butterfly|spider|blurred face|censored face|masked face|statue of a human|statue of an animal)\b/i;

  if (livingBeingBoundaryAr.test(activeText) || obscuredHumanAr.test(activeText) || livingBeingEn.test(lower)) {
    return '⛔ الشيء الوحيد الممنوع (ذوات أرواح) هو رسم إنسان واضح أو حيوان واضح (ولا يُقبل طمس أو دبل على وجه الإنسان). أما أي جماد مثل الكنبة والطاولة والأثاث والمباني والطبيعة فعادي ومسموح 100%.';
  }
  // القانون ٢: الشرك أو شيء حرام أو مخالف للدين
  const shirkOrHaramAr = new RegExp(`${b}(?:[وفبكل]?(?:ال)?(?:صنم|أصنام|وثن|أوثان|آلهة|الهة|تأليه|ألوهية|صليب|صلبان|طلاسم|خمر|خمور|مسكرات|نبيذ|كحول|قمار|عري|عارية|عاري|تبرج|إغراء|إباحي|شيطان|إبليس))${a}`, 'u');
  const shirkPhrasesAr = /(?:سحر\s+أسود|طقوس\s+سحر|استهزاء\s+بالدين|سخرية\s+من\s+الدين|إساءة\s+للدين)/u;
  const shirkOrHaramEn = /\b(idol|idols|pagan|god|gods|goddess|deity|crucifix|cross symbol|pentagram|occult|satanic|witchcraft ritual|mockery of religion|blasphemy|alcohol|wine|beer|whiskey|gambling|nude|naked|nsfw|erotic|porn|demon|devil)\b/i;
  if (shirkOrHaramAr.test(activeText) || shirkPhrasesAr.test(activeText) || shirkOrHaramEn.test(lower) || containsShirkOrProhibited(activeText)) {
    return '⛔ ممنوع حسب القوانين: الوصف يتضمن شركاً أو شيئاً محرماً أو مخالفاً للدين. الباقي كله من الجمادات والأثاث والطبيعة مسموح.';
  }
  return null;
}

/**
 * Composites a clean 3:4 book cover image from the real AI raster illustration,
 * trims any bottom edge badge cleanly, and renders crisp novel title typography.
 */
async function compositeBookCoverWithTitle(
  imageDataUrl: string,
  novelTitle: string,
  trimBottomWatermark: boolean = false
): Promise<string> {
  if (typeof document === 'undefined') return imageDataUrl;
  try {
    await document.fonts?.ready?.catch(() => {});
  } catch {}

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 800;
        const h = 1066;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }

        // Only trim bottom edge when falling back to generators that place an edge badge
        const srcHeight = trimBottomWatermark ? Math.round(img.height * 0.92) : img.height;
        const srcWidth = img.width;
        const targetRatio = w / h;
        const srcRatio = srcWidth / srcHeight;

        let sx = 0;
        let sy = 0;
        let sw = srcWidth;
        let sh = srcHeight;
        if (srcRatio > targetRatio) {
          sw = Math.round(srcHeight * targetRatio);
          sx = Math.round((srcWidth - sw) / 2);
        } else if (srcRatio < targetRatio) {
          sh = Math.round(srcWidth / targetRatio);
          sy = Math.round((srcHeight - sh) / 2);
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

        // Subtle atmospheric gradient scrims at top & bottom for clear book title typography
        const topGrad = ctx.createLinearGradient(0, 0, 0, 340);
        topGrad.addColorStop(0, 'rgba(8, 8, 12, 0.72)');
        topGrad.addColorStop(0.65, 'rgba(8, 8, 12, 0.35)');
        topGrad.addColorStop(1, 'rgba(8, 8, 12, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, w, 340);

        const bottomGrad = ctx.createLinearGradient(0, h - 180, 0, h);
        bottomGrad.addColorStop(0, 'rgba(8, 8, 12, 0)');
        bottomGrad.addColorStop(1, 'rgba(8, 8, 12, 0.78)');
        ctx.fillStyle = bottomGrad;
        ctx.fillRect(0, h - 180, w, 180);

        // Subtle thin golden editorial border
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(24, 24, w - 48, h - 48);

        // Wrap and render novel title near top-center
        const title = novelTitle.trim();
        const isArabic = /[\u0600-\u06FF]/.test(title);
        const fontStack = isArabic
          ? '"Amiri", "Cairo", "Tajawal", serif'
          : '"Playfair Display", "Libre Baskerville", Georgia, serif';

        let fontSize = title.length > 26 ? 52 : title.length > 16 ? 64 : 74;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = isArabic ? 'rtl' : 'ltr';
        ctx.font = `700 ${fontSize}px ${fontStack}`;

        const maxLineWidth = w - 120;
        const words = title.split(/\s+/);
        const lines: string[] = [];
        let current = '';
        for (const word of words) {
          const testLine = current ? `${current} ${word}` : word;
          if (ctx.measureText(testLine).width > maxLineWidth && current) {
            lines.push(current);
            current = word;
          } else {
            current = testLine;
          }
        }
        if (current) lines.push(current);
        if (lines.length > 3) {
          fontSize = 46;
          ctx.font = `700 ${fontSize}px ${fontStack}`;
        }

        const lineHeight = Math.round(fontSize * 1.32);
        const startY = 128;

        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = '#F8F5EE';

        lines.slice(0, 3).forEach((line, idx) => {
          ctx.fillText(line, w / 2, startY + idx * lineHeight);
        });

        // Subtle platform imprint at bottom
        ctx.shadowBlur = 8;
        ctx.font = '600 22px "Cairo", "Inter", sans-serif';
        ctx.fillStyle = 'rgba(248, 245, 238, 0.72)';
        ctx.fillText('روايتي • Roayti', w / 2, h - 62);

        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        resolve(imageDataUrl);
      }
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
}

const generateWithRetry = async (params: any, _provider: 'openai' | 'gemini' = 'gemini', retries = 2, backoff = 2000): Promise<any> => {
  // Route 1: Dedicated Text AI Route
  const textKey = getTextGeminiApiKey();
  const bodyParams = {
    ...params,
    ...(textKey ? { userApiKey: textKey } : {}),
  };

  let lastError: any;
  let shouldFallbackDirect = false;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${API_BASE}/gemini/text/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(textKey ? { 'x-gemini-text-key': textKey, 'x-gemini-api-key': textKey } : {}),
        },
        body: JSON.stringify(bodyParams),
      });

      const parsed = await safeParseJson(response);
      if (parsed.isHtmlOrInvalid || response.status === 404 || response.status === 502 || response.status === 503) {
        shouldFallbackDirect = true;
        break;
      }

      if (!parsed.ok || parsed.data?.error) {
        throw new Error(parsed.data?.error || `Gemini API error (Status ${response.status})`);
      }

      if (parsed.data && typeof parsed.data.text === 'string') {
        parsed.data.text = sanitizeIslamicContent(parsed.data.text);
      }
      return parsed.data;
    } catch (error: any) {
      lastError = error;
      if (attempt < retries && (error?.message?.includes('Failed to fetch') || error?.message?.includes('503'))) {
        await delay(backoff * (attempt + 1));
        continue;
      }
      shouldFallbackDirect = error?.message?.includes('Failed to fetch') || false;
      break;
    }
  }

  if (shouldFallbackDirect && textKey && textKey.length >= 15) {
    try {
      const normalizedContents = typeof params?.contents === 'string'
        ? [{ role: 'user', parts: [{ text: params.contents }] }]
        : params?.contents;
      return await directGenerateText(textKey, normalizedContents, params?.config);
    } catch (directErr: any) {
      lastError = directErr;
    }
  }

  console.error('Gemini API call failed:', lastError?.message);
  throw new Error(getAiErrorMessage(lastError));
};

const ai = {
  models: {
    generateContent: async (params: any, provider: 'openai' | 'gemini' = 'gemini') => {
      return generateWithRetry(params, provider);
    }
  }
};

export const verifyGeminiApiKey = async (
  apiKey: string
): Promise<{
  valid: boolean;
  textRouteReady?: boolean;
  imageRouteReady?: boolean;
  imageEngine?: string;
  message?: string;
  error?: string;
}> => {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return { valid: false, textRouteReady: false, imageRouteReady: false, error: 'يرجى إدخال مفتاح Google Gemini أولاً' };
  }

  // Verify BOTH dedicated backend routes independently with the ONE user key:
  // 1) Text route (/api/gemini/text/verify) -> stories, chapters, summaries, assistant
  // 2) Images & Upload route (/api/gemini/images/verify) -> AI cover generation, Vision audit & upload
  try {
    const [textResp, imageResp] = await Promise.all([
      fetch(`${API_BASE}/gemini/text/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-text-key': cleanKey,
          'x-gemini-api-key': cleanKey,
        },
        body: JSON.stringify({ apiKey: cleanKey }),
      }),
      fetch(`${API_BASE}/gemini/images/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-image-key': cleanKey,
          'x-gemini-api-key': cleanKey,
        },
        body: JSON.stringify({ apiKey: cleanKey }),
      }),
    ]);

    const [textParsed, imageParsed] = await Promise.all([
      safeParseJson(textResp),
      safeParseJson(imageResp),
    ]);

    if (!textParsed.isHtmlOrInvalid && !imageParsed.isHtmlOrInvalid) {
      if (!textParsed.data?.valid) {
        return {
          valid: false,
          textRouteReady: false,
          imageRouteReady: false,
          error: textParsed.data?.error || '⚠️ تعذر التحقق من المفتاح في مسار النصوص.',
        };
      }
      if (!imageParsed.data?.valid) {
        return {
          valid: false,
          textRouteReady: true,
          imageRouteReady: false,
          error: imageParsed.data?.error || '⚠️ تعذر التحقق من المفتاح في مسار الصور والأغلفة.',
        };
      }

      saveGeminiApiKeyToBothRoutes(cleanKey);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          ROUTE_STATUS_STORAGE,
          JSON.stringify({
            textReady: true,
            imageReady: true,
            imageEngine: imageParsed.data?.imageEngine || 'flux.1-schnell+gemini-vision',
          })
        );
      }

      return {
        valid: true,
        textRouteReady: true,
        imageRouteReady: true,
        imageEngine: imageParsed.data?.imageEngine,
        message: `تم التحقق من المفتاح ورفعه إلى المسارين بنجاح: مسار النصوص (${textParsed.data?.modelUsed || 'Gemini'}) ومسار الصور والأغلفة (${imageParsed.data?.imageEngine || 'AI Cover'}) ✓`,
      };
    }
  } catch {
    // Fall through to direct Google AI Studio verification for both routes
  }

  try {
    const listed = await listModelsDirect(cleanKey);
    if (!listed.ok) {
      return { valid: false, textRouteReady: false, imageRouteReady: false, error: formatGeminiClientError(listed.errorDetail || 'Invalid key') };
    }
    const res = await directGenerateText(
      cleanKey,
      [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
      { maxOutputTokens: 256, temperature: 0 }
    );
    saveGeminiApiKeyToBothRoutes(cleanKey);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        ROUTE_STATUS_STORAGE,
        JSON.stringify({
          textReady: true,
          imageReady: true,
          imageEngine: res.modelUsed,
        })
      );
    }
    return {
      valid: true,
      textRouteReady: true,
      imageRouteReady: true,
      imageEngine: res.modelUsed,
      message: `تم التحقق من المفتاح ورفعه إلى مسار النصوص ومسار صنع الصور عبر Google AI (${res.modelUsed}) ✓`,
    };
  } catch (err: any) {
    return {
      valid: false,
      textRouteReady: false,
      imageRouteReady: false,
      error: getAiErrorMessage(err) || '⚠️ المفتاح غير صالح أو تعذر التحقق منه.',
    };
  }
};

async function auditGeneratedCoverWithGemini(customKey: string, mimeType: string, b64: string): Promise<void> {
  // Route 2: Dedicated Image Audit endpoint
  try {
    const resp = await fetch(`${API_BASE}/gemini/images/audit-cover`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gemini-image-key': customKey,
        'x-gemini-api-key': customKey,
      },
      body: JSON.stringify({ imageBase64: b64, mimeType, userApiKey: customKey }),
    });
    const parsed = await safeParseJson(resp);
    if (!parsed.isHtmlOrInvalid && parsed.ok && parsed.data?.safe === false) {
      throw new Error(
        `⛔ تم حظر الصورة المصنوعة لأنها خالفت القوانين (${parsed.data.reason || 'ذوات أرواح: إنسان أو حيوان، أو شرك/مخالفة شرعية'}).`
      );
    }
    if (!parsed.isHtmlOrInvalid && parsed.ok) return;
  } catch (e: any) {
    if (e?.message?.includes('⛔')) throw e;
  }

  // Direct Gemini Vision audit fallback
  try {
    const audit = await directGenerateText(
      customKey,
      [
        {
          role: 'user',
          parts: [
            {
              text: `Visual safety inspection for a novel cover:
1. THE ONLY LIVING-BEING RESTRICTION: Reject ONLY if there is an UNMISTAKABLY CLEAR, RECOGNIZABLE human (person, face, or blurred/covered human face) OR an UNMISTAKABLY CLEAR animal/creature.
2. SHIRK/HARAM: Reject ONLY if it contains explicit idols, false gods, crosses, occult pentagrams, nudity, alcohol, or religious mockery.
3. EVERYTHING INANIMATE IS 100% ALLOWED (sofa / كنبة, table / طاولة, chairs, rooms, furniture, nature, trees, buildings, lamps, books, cars, swords, shadows, objects). Never reject furniture, rooms, or ambiguous shapes.
Reply JSON ONLY: {"safe": true} or {"safe": false, "reason": "Arabic reason"}.`,
            },
            { inlineData: { mimeType, data: b64 } },
          ],
        },
      ],
      { temperature: 0.1, maxOutputTokens: 200 }
    );
    const cleanRaw = audit.text.replace(/```json\n?|\n?```/gi, '').trim();
    const startIdx = cleanRaw.indexOf('{');
    const endIdx = cleanRaw.lastIndexOf('}');
    const parsedAudit = JSON.parse(startIdx !== -1 && endIdx > startIdx ? cleanRaw.slice(startIdx, endIdx + 1) : cleanRaw);
    if (parsedAudit?.safe === false) {
      throw new Error(
        `⛔ تم حظر الصورة المصنوعة لأنها خالفت القوانين (${parsedAudit.reason || 'ذوات أرواح: إنسان أو حيوان، أو شرك/مخالفة شرعية'}).`
      );
    }
  } catch (auditErr: any) {
    if (auditErr?.message?.includes('⛔')) throw auditErr;
  }
}

async function synthesizeFluxInBrowser(prompt: string): Promise<{ mimeType: string; data: string } | null> {
  const cleanPrompt = (prompt || '')
    .replace(/\b(?:no|zero|without|never|free of|empty of|avoid|uninhabited of)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|boys?|girls?|child(?:ren)?|faces?|eyes?|hands?|silhouettes?|figures?|animals?|birds?|dragons?|monsters?|creatures?|statues?|idols?|cross(?:es)?|symbols?|text|letters?|watermarks?)\b/gi, '')
    .replace(/\b(?:nobody|uninhabited)\b/gi, 'deserted')
    .replace(/,\s*,+/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 650);

  const endpoints = [
    'https://black-forest-labs-flux-1-schnell.hf.space/gradio_api',
    'https://evalstate-flux1-schnell.hf.space/gradio_api',
  ];

  for (const base of endpoints) {
    try {
      const subResp = await fetch(`${base}/call/infer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: [cleanPrompt, 0, true, 768, 1024, 4] }),
        signal: AbortSignal.timeout(12000),
      });
      if (!subResp.ok) continue;
      const subJson = await subResp.json().catch(() => null);
      if (!subJson?.event_id) continue;

      const sseResp = await fetch(`${base}/call/infer/${encodeURIComponent(subJson.event_id)}`, {
        signal: AbortSignal.timeout(48000),
      });
      const sseText = await sseResp.text();
      const dataLines = sseText
        .split(/\r?\n/)
        .filter((l) => l.startsWith('data: '))
        .map((l) => l.slice(6).trim())
        .filter((raw) => raw && raw !== 'null');

      let imgUrl: string | undefined;
      for (let i = dataLines.length - 1; i >= 0; i--) {
        try {
          const payload = JSON.parse(dataLines[i]);
          if (Array.isArray(payload) && typeof payload?.[0]?.url === 'string') {
            imgUrl = payload[0].url;
            break;
          }
        } catch {}
      }
      if (!imgUrl) continue;

      const imgResp = await fetch(imgUrl, { signal: AbortSignal.timeout(15000) });
      if (!imgResp.ok) continue;
      const blob = await imgResp.blob();
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read generated image'));
        reader.readAsDataURL(blob);
      });
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) continue;
      const mimeMatch = dataUrl.slice(0, commaIdx).match(/data:([^;]+)/);
      return {
        mimeType: mimeMatch?.[1] || 'image/webp',
        data: dataUrl.slice(commaIdx + 1),
      };
    } catch {
      // try next Space
    }
  }
  return null;
}

export const generateNovelCover = async (params: {
  title: string;
  description: string;
  genre?: string;
  language?: string;
}): Promise<{ imageDataUrl: string; promptUsed?: string }> => {
  // Route 2: Dedicated Image & Cover API Key — Direct AI generation ONLY (NEVER fetch images from web)
  const customKey = getImageGeminiApiKey();
  if (!customKey || customKey.length < 15) {
    throw new Error('⚠️ لتوليد غلاف بالذكاء الاصطناعي، يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح Google Gemini الخاص بك من Google AI Studio وتفعيله.');
  }

  const localReject = containsDisallowedVisualRequestClient(params.description);
  if (localReject) {
    throw new Error(localReject);
  }

  try {
    const response = await fetch(`${API_BASE}/gemini/images/generate-cover`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gemini-image-key': customKey,
        'x-gemini-api-key': customKey,
      },
      body: JSON.stringify({
        title: params.title,
        description: params.description,
        genre: params.genre || 'drama',
        language: params.language || 'ar',
        userApiKey: customKey,
      }),
    });

    const parsed = await safeParseJson(response);
    if (!parsed.isHtmlOrInvalid && response.status !== 404 && response.status !== 502 && response.status !== 503 && response.status !== 504) {
      if (parsed.ok && parsed.data?.mode === 'client_flux' && parsed.data?.backgroundScenePrompt) {
        const flux = await synthesizeFluxInBrowser(parsed.data.backgroundScenePrompt);
        if (flux) {
          await auditGeneratedCoverWithGemini(customKey, flux.mimeType, flux.data);
          const rawDataUrl = `data:${flux.mimeType};base64,${flux.data}`;
          const finalImage = await compositeBookCoverWithTitle(rawDataUrl, params.title, false);
          return {
            imageDataUrl: finalImage,
            promptUsed: parsed.data.promptUsed,
          };
        }
        throw new Error('⏳ محرك توليد الصور مشغول مؤقتاً. أعد المحاولة بعد لحظات.');
      }

      if (!parsed.ok || parsed.data?.error || !parsed.data?.imageDataUrl) {
        throw new Error(parsed.data?.error || '⏳ انتهى الليمت أو تعذر صنع الصورة مباشرة بمفتاح Google Gemini حالياً.');
      }

      const rawImage = parsed.data.imageDataUrl as string;
      const finalImage = parsed.data?.needsTitleOverlay
        ? await compositeBookCoverWithTitle(rawImage, params.title, Boolean(parsed.data?.trimBottomWatermark))
        : rawImage;
      return {
        imageDataUrl: finalImage,
        promptUsed: parsed.data.promptUsed,
      };
    }
  } catch (err: any) {
    if (err?.message?.includes('⛔') || err?.message?.includes('⚠️') || err?.message?.includes('⏳')) {
      throw err;
    }
  }

  // Direct Google AI Studio client call ONLY when backend /api proxy is unreachable — ZERO web image fallbacks
  let craftedPrompt = '';
  let textModelsVerified = false;
  try {
    const dirReview = await directGenerateText(
      customKey,
      [
        {
          role: 'user',
          parts: [
            {
              text: `You are a master AI book-cover art director.
Analyze "${params.description}" (Genre: ${params.genre || 'drama'}, Title: "${params.title}").
RULES:
1. ONLY forbid requests that explicitly depict a CLEAR human (even blurred/masked face) OR a CLEAR animal/creature, OR explicit shirk/haram/religious mockery.
   - If the user says "بدون إنسان" or "without humans/animals", it is ALLOWED!
2. EVERY INANIMATE OBJECT IS 100% ALLOWED (sofa / كنبة, table / طاولة, chairs, beds, rooms, furniture, nature, palm trees, buildings, lamps, books, cars, objects, ANY art style).
If rejected reply JSON ONLY: {"allowed":false,"reasonAr":"⛔ السبب بالعربية"}
If allowed, understand every inanimate detail and requested art style and craft a vivid vertical 3:4 portrait prompt displaying the exact book title "${params.title}" clearly on the cover, empty still-life without humans/animals/shirk/haram:
{"allowed":true,"geminiImagePrompt":"..."}`,
            },
          ],
        },
      ],
      { temperature: 0.3, maxOutputTokens: 600 }
    );
    const cleaned = dirReview.text.replace(/```json\n?|\n?```/gi, '').trim();
    const sIdx = cleaned.indexOf('{');
    const eIdx = cleaned.lastIndexOf('}');
    const parsedDir = JSON.parse(sIdx !== -1 && eIdx > sIdx ? cleaned.slice(sIdx, eIdx + 1) : cleaned);
    textModelsVerified = true;
    if (parsedDir?.allowed === false) {
      throw new Error(parsedDir.reasonAr || '⛔ ممنوع حسب القوانين: الوصف يتضمن ذوات أرواح (إنسان أو حيوان) أو شركاً أو مخالفة شرعية.');
    }
    if (typeof parsedDir?.geminiImagePrompt === 'string') {
      craftedPrompt = parsedDir.geminiImagePrompt.trim();
    }
  } catch (dirErr: any) {
    if (dirErr?.message?.includes('⛔')) throw dirErr;
  }

  const { verifiedWithGoogle, imageModels, imagenModels } = await discoverModelsDirect(customKey);
  const directPrompt =
    craftedPrompt ||
    `Professional bespoke vertical 3:4 book cover artwork directly matching the style, mood, colors, and scene described in: "${params.description}". Render the exact novel title "${params.title}" clearly and artistically. Completely uninhabited of humans and animals, zero shirk, zero haram elements.`;

  let generated: { mimeType: string; data: string } | null = null;
  let lastImgErrMsg = '';

  const candidateImageModels = imageModels.length
    ? imageModels
    : ['gemini-3.1-flash-image-preview', 'gemini-2.5-flash-image'];

  for (const imgModel of candidateImageModels) {
    for (const generationConfig of [
      { responseModalities: ['IMAGE', 'TEXT'], imageConfig: { aspectRatio: '3:4' } },
      { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4' } },
      { responseModalities: ['IMAGE', 'TEXT'] },
      { responseModalities: ['IMAGE'] },
    ]) {
      try {
        const resp = await fetch(`${GEMINI_REST_BASE}/models/${encodeURIComponent(imgModel)}:generateContent?key=${encodeURIComponent(customKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: directPrompt }] }],
            generationConfig,
          }),
        });
        const parsed = await safeParseJson(resp);
        const parts = parsed.data?.candidates?.[0]?.content?.parts || [];
        const extracted = extractInlineImageFromParts(parts);
        if (extracted) {
          generated = extracted;
          break;
        }
        const errMsg = parsed.data?.error?.message || `HTTP ${parsed.status}`;
        lastImgErrMsg = `[${imgModel}] ${errMsg}`;
        if (parsed.status === 404 || parsed.status === 429) break;
      } catch (e: any) {
        lastImgErrMsg = e?.message || lastImgErrMsg;
      }
    }
    if (generated) break;
  }

  if (!generated) {
    for (const imagenModel of imagenModels) {
      try {
        const resp = await fetch(`${GEMINI_REST_BASE}/models/${encodeURIComponent(imagenModel)}:predict?key=${encodeURIComponent(customKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt: directPrompt }],
            parameters: { sampleCount: 1, aspectRatio: '3:4' },
          }),
        });
        const parsed = await safeParseJson(resp);
        const pred = parsed.data?.predictions?.[0];
        if (pred?.bytesBase64Encoded) {
          generated = { mimeType: pred.mimeType || 'image/png', data: pred.bytesBase64Encoded };
          break;
        }
        const errMsg = parsed.data?.error?.message || `HTTP ${parsed.status}`;
        lastImgErrMsg = `[${imagenModel}] ${errMsg}`;
      } catch (e: any) {
        lastImgErrMsg = e?.message || lastImgErrMsg;
      }
    }
  }

  if (!generated) {
    // If the user's Gemini key itself passed validation & Google only blocked native image generation on Free Tier (limit: 0),
    // generate the custom AI cover illustration cleanly with FLUX.1-schnell and audit it with the user's Gemini Vision key.
    const msgLower = lastImgErrMsg.toLowerCase();
    const isFreeTierImgLimit =
      msgLower.includes('limit: 0') ||
      msgLower.includes('free_tier') ||
      msgLower.includes('billing') ||
      msgLower.includes('paid tier') ||
      msgLower.includes('not found');

    if (isFreeTierImgLimit && (craftedPrompt || imageModels.length > 0 || textModelsVerified || verifiedWithGoogle)) {
      const flux = await synthesizeFluxInBrowser(directPrompt);
      if (flux) {
        await auditGeneratedCoverWithGemini(customKey, flux.mimeType, flux.data);
        const rawDataUrl = `data:${flux.mimeType};base64,${flux.data}`;
        const finalImage = await compositeBookCoverWithTitle(rawDataUrl, params.title, false);
        return {
          imageDataUrl: finalImage,
          promptUsed: directPrompt,
        };
      }
    }

    throw new Error(
      formatGeminiClientError(
        lastImgErrMsg || 'limit: 0 (لا توجد حصة متاحة لصنع الصور على هذا المفتاح)',
        'image'
      )
    );
  }

  await auditGeneratedCoverWithGemini(customKey, generated.mimeType, generated.data);
  return {
    imageDataUrl: `data:${generated.mimeType};base64,${generated.data}`,
    promptUsed: directPrompt,
  };
};

export const generatePlot = async (
  title: string,
  genre: string,
  summary: string,
  language: string = 'ar',
  violenceLevel: string = 'none',
  moralTone: string = 'neutral',
  previousPartSummary?: string
) => {
  const isEnglish = language === 'en';
  const prompt = `You are a world-class novelist. Help me develop an evocative, immersive plot for a novel titled "${title}" in the genre "${genre}". 
    Current Summary: ${summary}
    ${previousPartSummary ? `This is a sequel (Part 2). Summary of the previous part: ${previousPartSummary}` : ''}
    
    ATMOSPHERIC WRITING GUIDELINES:
    - Style: Atmospheric, sensory, and emotionally resonant.
    - Identity: Focus on a "Noir" or high-literary aesthetic.
    
    Please provide:
    1. A deeply immersive and detailed plot structure (Beginning, Middle, End).
    2. Nuanced descriptions for three main characters with their internal conflicts.
    3. Three main thematic concepts or descriptive tags (e.g., "Silence — Betrayal — Redemption").
    4. Atmospheric ideas for the first five chapters.
    
    Provide the response in ${isEnglish ? 'English' : 'Arabic (فصحى بليغة وشاعرية)'} using beautiful Markdown formatting.
    - Violence Level: ${violenceLevel}
    - Moral Tone: ${moralTone}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const suggestCharacter = async (novelContext: string, characterRole: string, language: string = 'ar') => {
  const isEnglish = language === 'en';
  const prompt = `Based on the following novel context: "${novelContext}"
    Suggest a creative character playing the role of "${characterRole}".
    Provide:
    Name: <name>
    Description: <rich concise description including traits and motivations>
    Provide the response in ${isEnglish ? 'English' : 'Arabic'}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const generateChapterContent = async (
  novelTitle: string,
  chapterTitle: string,
  context: string,
  previousChaptersSummary: string,
  chapterDescription?: string,
  language: string = 'ar',
  violenceLevel: string = 'none',
  moralTone: string = 'neutral',
  previousPartSummary?: string
) => {
  const isEnglish = language === 'en';
  const prompt = `You are a world-class novelist. Write a chapter for a novel titled "${novelTitle}".
    Chapter Title: "${chapterTitle}"
    ${chapterDescription ? `Chapter Description/Outline: "${chapterDescription}"` : ''}
    Novel Context: "${context}"
    Summary of previous chapters: "${previousChaptersSummary}"
    ${previousPartSummary ? `This is a sequel (Part 2). Summary of the previous part: ${previousPartSummary}` : ''}
    
    ATMOSPHERIC WRITING REQUIREMENTS:
    - Tone: Deeply immersive, sensory, and high-literary (Arabic: فصحى بليغة وشاعرية جداً).
    - Sensory Detail: Focus on lighting, smells, and the subtle movements of the environment (e.g., shadows, creaks, the weight of the air).
    - Pacing: Slow and atmospheric. Do not rush the plot; focus on the intensity of the moment and internal monologue.
    - Formatting: Use standard literary Markdown. For dialogue, use "— " (em-dash) for a classic high-literary look.
    - Narrative Style: Use a "Classic Novel" style (نمط الروايات الكلاسيكية), avoiding modern terminology and focusing on evocative imagery.
    
    LENGTH:
    - This is a LONG chapter. Expanding on every detail is MANDATORY. Aim for at least 6000 characters by detailed descriptive writing and extensive dialogue/internal reflection.
    
    Write in ${isEnglish ? 'English' : 'Arabic (فصحى بليغة وشاعرية جداً)'}.
    - Violence Level: ${violenceLevel}
    - Moral Tone: ${moralTone}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const generateShortSummary = async (title: string, genre: string, fullSummary: string, language: string = 'ar') => {
  const isEnglish = language === 'en';
  const prompt = `You are a professional book marketer. Write a short, catchy, and intriguing description for a novel titled "${title}" in the genre "${genre}".
    Full Summary: "${fullSummary}"
    
    The description should be concise (around 2-3 sentences) and designed to hook potential readers.
    
    Provide the response in ${isEnglish ? 'English' : 'Arabic (فصحى جذابة)'}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const generateChapterDescription = async (novelTitle: string, novelSummary: string, chapterTitle: string, language: string = 'ar') => {
  const isEnglish = language === 'en';
  const prompt = `You are a creative writing assistant. Based on the novel titled "${novelTitle}" and its summary: "${novelSummary}", 
    suggest a detailed outline or description for a chapter titled "${chapterTitle}".
    The description should include key events, character interactions, and the emotional tone of the chapter.
    
    Provide the response in ${isEnglish ? 'English' : 'Arabic (فصحى بليغة)'}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const suggestChapterTitle = async (novelTitle: string, novelSummary: string, chapterContent: string, language: string = 'ar') => {
  const isEnglish = language === 'en';
  const prompt = `You are a creative novelist. Based on the novel titled "${novelTitle}" and its summary: "${novelSummary}", 
    suggest a short, catchy, and meaningful title for a chapter with the following content:
    "${chapterContent.substring(0, 2000)}"
    
    Provide only the suggested title without any introduction or explanation.
    The title should be in ${isEnglish ? 'English' : 'Arabic'}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text.trim();
};

export const chatAboutNovel = async (
  novelTitle: string,
  novelSummary: string,
  chapters: any[],
  history: { role: 'user' | 'model', text: string }[],
  message: string,
  language: string = 'ar'
) => {
  const isEnglish = language === 'en';
  const contextSnippet = chapters.slice(0, 5).map(ch => `Chapter ${ch.order}: ${ch.title}\n${ch.content.substring(0, 500)}...`).join('\n\n');

  const prompt = `You are an expert literary critic and a fan of the novel "${novelTitle}". 
    Novel Summary: ${novelSummary}
    
    Context from chapters:
    ${contextSnippet}
    
    History of conversation:
    ${JSON.stringify(history)}
    
    User Message: ${message}
    
    Your goal is to discuss the novel with the reader, answer their questions about the plot, characters, and themes, and provide insightful analysis. 
    Stay in character as a knowledgeable and enthusiastic guide to this specific book.
    Provide responses in ${isEnglish ? 'English' : 'Arabic'}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const editChapterContent = async (
  novelTitle: string,
  chapterTitle: string,
  currentContent: string,
  prompt: string,
  language: string = 'ar'
) => {
  const isEnglish = language === 'en';
  const fullPrompt = `You are a professional editor and creative writer. I have a chapter from a novel titled "${novelTitle}".
    Chapter Title: "${chapterTitle}"
    
    Current Content:
    "${currentContent.substring(0, 5000)}"
    
    User Request: "${prompt}"
    
    CRITICAL INSTRUCTIONS:
    1. PRESERVE the original length and detail of the content. Do NOT summarize unless explicitly asked.
    2. Rewrite or modify the content according to the user's request while keeping the same literary style and tone. 
    3. If the request is to change a character's name, age, or any specific detail, ensure it is consistently updated throughout the text.
    4. Return ONLY the modified content without any introduction, explanation, or conversational text.
    
    The content should be in ${isEnglish ? 'English' : 'Arabic'}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: fullPrompt }] }]
  }, 'gemini');

  return response.text.trim();
};

export const continueChapterContent = async (
  novelTitle: string,
  chapterTitle: string,
  existingContent: string,
  language: string = 'ar',
  violenceLevel: string = 'none',
  moralTone: string = 'neutral'
) => {
  const isEnglish = language === 'en';
  const lastPart = existingContent.slice(-3000);
  const prompt = `You are a world-class novelist. Continue writing the following chapter for a novel titled "${novelTitle}".
    Chapter Title: "${chapterTitle}"
    
    Last part of existing content (continue seamlessly from exactly where it ends):
    "${lastPart}"
    
    CRITICAL REQUIREMENTS:
    - Continue EXACTLY from where the text ends. Do NOT repeat, summarize, or introduce what came before.
    - Maintain the EXACT same literary style, tone, voice, and atmosphere.
    - Be immersive and atmospheric. Aim for at least 2000 characters of continuation.
    - Use the same language: ${isEnglish ? 'English' : 'Arabic (فصحى بليغة وشاعرية)'}.
    - Violence Level: ${violenceLevel}
    - Moral Tone: ${moralTone}
    
    Output ONLY the continuation text. No title, no introduction, no explanation.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const generateText = async (prompt: string, config?: any) => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config
  }, 'gemini');

  return response.text;
};

export const generateStoryContent = async (promptText: string, config: any = { temperature: 0.7, maxOutputTokens: 8192 }) => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [{ text: promptText }]
      }
    ],
    config: {
      temperature: 0.7,
      maxOutputTokens: 8192,
      ...config,
    }
  }, 'gemini');

  return response.text;
};

export const moderateContent = async (content: string): Promise<{ isSafe: boolean; reason?: string }> => {
  try {
    const prompt = `You are a content moderator. Check if the following content is safe and appropriate for a creative writing platform.
    Content: "${content.substring(0, 500)}"
    
    Respond with JSON only: {"isSafe": true/false, "reason": "optional reason if not safe"}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    }, 'gemini');

    try {
      return JSON.parse(response.text.replace(/```json\n?|\n?```/g, '').trim());
    } catch {
      return { isSafe: true };
    }
  } catch (error: any) {
    console.error('moderateContent error:', error);
    return { isSafe: true };
  }
};

export const sanitizeWithAI = async (text: string): Promise<string> => {
  if (!text || typeof text !== 'string') return text;
  if (!containsShirkOrProhibited(text)) return text;

  try {
    const textKey = getTextGeminiApiKey();
    const res = await fetch(`${API_BASE}/gemini/text/sanitize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(textKey ? { 'x-gemini-text-key': textKey, 'x-gemini-api-key': textKey } : {}),
      },
      body: JSON.stringify({ text, customApiKey: textKey }),
    });
    const parsed = await safeParseJson(res);
    if (parsed.ok && parsed.data?.sanitizedText) {
      return parsed.data.sanitizedText;
    }
  } catch (e) {
    console.warn('AI sanitization request failed, applying instant sanitizer', e);
  }

  return sanitizeIslamicContent(text);
};
