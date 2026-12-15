import { sanitizeIslamicContent, containsShirkOrProhibited } from '../lib/sanitizer';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const getCustomGeminiApiKey = (): string => {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem('custom_gemini_api_key') || '').trim();
};

export const getAiErrorMessage = (error: any): string => {
  const msg = error?.message || String(error || '');
  if (!msg) {
    return '⚠️ لاستخدام هذه الميزة، يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح الذكاء الاصطناعي (Google Gemini API Key) الخاص بك وتفعيله.';
  }
  if (
    msg.includes('⚠️') ||
    msg.includes('⛔') ||
    msg.includes('الإعدادات')
  ) {
    return msg;
  }
  if (
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError')
  ) {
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
  return msg;
};

const generateWithRetry = async (params: any, _provider: 'openai' | 'gemini' = 'gemini', retries = 2, backoff = 2000): Promise<any> => {
  const customKey = getCustomGeminiApiKey();
  const bodyParams = {
    ...params,
    ...(customKey ? { userApiKey: customKey } : {}),
  };

  let lastError: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL || '/'}api/gemini/generate`.replace('//', '/'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customKey ? { 'x-gemini-api-key': customKey } : {}),
        },
        body: JSON.stringify(bodyParams),
      });

      const text = await response.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        if (!response.ok) {
          throw new Error('⚠️ تعذر الاتصال بخدمة الذكاء الاصطناعي. يرجى التوجه إلى صفحة «الإعدادات» والتأكد من إدخال مفتاح Google Gemini الخاص بك.');
        }
        throw new Error(`Invalid JSON response: ${text.slice(0, 100)}`);
      }

      if (!response.ok || data?.error) {
        const err = data?.error || `Gemini API error (Status ${response.status})`;
        if ((response.status === 502 || response.status === 503) && attempt < retries) {
          await delay(backoff * (attempt + 1));
          continue;
        }
        throw new Error(err);
      }

      if (data && typeof data.text === 'string') {
        data.text = sanitizeIslamicContent(data.text);
      }

      return data;
    } catch (error: any) {
      lastError = error;
      if (attempt < retries && (error?.message?.includes('Failed to fetch') || error?.message?.includes('503'))) {
        await delay(backoff * (attempt + 1));
        continue;
      }
      break;
    }
  }

  console.error("Gemini API call failed:", lastError?.message);
  throw new Error(getAiErrorMessage(lastError));
};

const ai = {
  models: {
    generateContent: async (params: any, provider: 'openai' | 'gemini' = 'gemini') => {
      return generateWithRetry(params, provider);
    }
  }
};

export const verifyGeminiApiKey = async (apiKey: string): Promise<{ valid: boolean; message?: string; error?: string }> => {
  const response = await fetch(`${import.meta.env.BASE_URL || '/'}api/gemini/verify-key`.replace('//', '/'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-gemini-api-key': apiKey.trim(),
    },
    body: JSON.stringify({ apiKey: apiKey.trim() }),
  });
  return response.json();
};

export const generateNovelCover = async (params: {
  title: string;
  description: string;
  genre?: string;
  language?: string;
}): Promise<{ imageDataUrl: string; promptUsed?: string }> => {
  const customKey = getCustomGeminiApiKey();
  if (!customKey || customKey.length < 15) {
    throw new Error('⚠️ لتوليد غلاف بالذكاء الاصطناعي، يرجى التوجه إلى صفحة «الإعدادات» وإدخال مفتاح Google Gemini الخاص بك من Google AI Studio وتفعيله.');
  }

  const response = await fetch(`${import.meta.env.BASE_URL || '/'}api/gemini/generate-cover`.replace('//', '/'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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

  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('⚠️ تعذر استلام الغلاف من الخادم. يرجى المحاولة مرة أخرى.');
  }

  if (!response.ok || data?.error || !data?.imageDataUrl) {
    throw new Error(data?.error || '⚠️ تعذر إنشاء الغلاف بالذكاء الاصطناعي.');
  }

  return {
    imageDataUrl: data.imageDataUrl,
    promptUsed: data.promptUsed,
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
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
    model: "gemini-3.8-flash",
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }, 'gemini');

  return response.text;
};

export const generateText = async (prompt: string, config?: any) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config
  }, 'gemini');

  return response.text;
};

export const generateStoryContent = async (promptText: string, config: any = { temperature: 0.7, maxOutputTokens: 8192 }) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: [
      {
        role: "user",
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
      model: "gemini-3.8-flash",
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    }, 'gemini');

    try {
      return JSON.parse(response.text.replace(/```json\n?|\n?```/g, '').trim());
    } catch {
      return { isSafe: true };
    }
  } catch (error: any) {
    console.error("moderateContent error:", error);
    return { isSafe: true };
  }
};

export const sanitizeWithAI = async (text: string): Promise<string> => {
  if (!text || typeof text !== 'string') return text;
  if (!containsShirkOrProhibited(text)) return text;

  try {
    const customKey = getCustomGeminiApiKey();
    const res = await fetch(`${import.meta.env.BASE_URL || '/'}api/gemini/sanitize`.replace('//', '/'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(customKey ? { 'x-gemini-api-key': customKey } : {}),
      },
      body: JSON.stringify({ text, customApiKey: customKey }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.sanitizedText) return data.sanitizedText;
    }
  } catch (e) {
    console.warn("AI sanitization request failed, applying instant sanitizer", e);
  }

  return sanitizeIslamicContent(text);
};
