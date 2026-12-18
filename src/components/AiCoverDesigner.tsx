import React, { useState, useEffect } from 'react';
import { Sparkles, RefreshCw, Settings, AlertTriangle, X } from 'lucide-react';
import { generateNovelCover, getCustomGeminiApiKey, getAiErrorMessage } from '../services/gemini';
import { resizeAndCompressImage } from '../utils/image';
import { uploadBase64Image } from '../services/storage';

interface AiCoverDesignerProps {
  novelId?: string;
  novelTitle: string;
  genre?: string;
  language?: string;
  currentCover?: string;
  onCoverGenerated: (coverUrl: string) => void | Promise<void>;
  onGoToSettings?: () => void;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
  compact?: boolean;
}

export const AiCoverDesigner: React.FC<AiCoverDesignerProps> = ({
  novelId,
  novelTitle,
  genre = 'drama',
  language = 'ar',
  currentCover,
  onCoverGenerated,
  onGoToSettings,
  showToast,
  compact = false,
}) => {
  const [description, setDescription] = useState('');
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasKey, setHasKey] = useState(() => getCustomGeminiApiKey().length >= 15);

  useEffect(() => {
    const syncKey = () => setHasKey(getCustomGeminiApiKey().length >= 15);
    window.addEventListener('roayti-ai-key-updated', syncKey);
    window.addEventListener('storage', syncKey);
    return () => {
      window.removeEventListener('roayti-ai-key-updated', syncKey);
      window.removeEventListener('storage', syncKey);
    };
  }, []);

  const handleGenerate = async () => {
    setErrorMsg('');
    if (!novelTitle.trim()) {
      const msg = 'يرجى كتابة عنوان الرواية أولاً ليظهر على الغلاف.';
      setErrorMsg(msg);
      showToast?.(msg, 'error');
      return;
    }
    if (!description.trim() || description.trim().length < 3) {
      const msg = 'يرجى كتابة وصف للغلاف الذي تريده بالذكاء الاصطناعي.';
      setErrorMsg(msg);
      showToast?.(msg, 'error');
      return;
    }

    setGenerating(true);
    try {
      const result = await generateNovelCover({
        title: novelTitle.trim(),
        description: description.trim(),
        genre,
        language,
      });

      const compressed = await resizeAndCompressImage(result.imageDataUrl, 800, 1066, 0.85);
      let finalUrl = compressed;
      try {
        const storagePath = `covers/ai_${novelId || Date.now()}.jpg`;
        const uploaded = await uploadBase64Image(compressed, storagePath);
        if (uploaded) finalUrl = uploaded;
      } catch {
        finalUrl = compressed;
      }

      await onCoverGenerated(finalUrl);
      setDescription('');
      showToast?.('تم تصميم الغلاف بالذكاء الاصطناعي بنجاح ✓', 'success');
    } catch (err: any) {
      const msg = getAiErrorMessage(err);
      setErrorMsg(msg);
      showToast?.(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className={`space-y-3 ${compact ? '' : 'border border-black/10 rounded-xl p-4 bg-black/[0.02]'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-black">
          <Sparkles size={14} className="text-purple-600 shrink-0" />
          <span>تصميم الغلاف بالذكاء الاصطناعي (مع اسم الرواية)</span>
        </div>
      </div>

      {!hasKey && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950 flex flex-col gap-2">
          <div className="flex items-start gap-1.5">
            <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
            <span>يتطلب توليد الغلاف إدخال مفتاح Google Gemini الخاص بك في «الإعدادات» أولاً.</span>
          </div>
          {onGoToSettings && (
            <button
              type="button"
              onClick={onGoToSettings}
              className="self-start text-[11px] font-bold bg-black text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Settings size={12} />
              <span>الذهاب إلى الإعدادات لإدخال المفتاح</span>
            </button>
          )}
        </div>
      )}

      <div className="flex items-start gap-3">
        {currentCover && (
          <div className="h-24 w-18 shrink-0 overflow-hidden border border-black/10 bg-black/5">
            <img src={currentCover} alt={novelTitle} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          </div>
        )}
        <div className="flex-1 space-y-2">
          <textarea
            rows={compact ? 2 : 3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={`صف المشهد المطلوب للغلاف لرواية "${novelTitle || 'روايتك'}" (مثال: مكتبة قديمة تحت ضوء القمر مع فانوس مضيء وضباب هادئ)...`}
            className="w-full monochrome-input text-xs resize-none"
            disabled={generating}
          />
          <p className="text-[10px] text-black/50 leading-relaxed">
            القوانين: يُمنع وصف ذوات الأرواح (إنسان أو حيوان، ولا يُقبل التمويه أو تغطية الوجه) أو الشرك أو أي شيء محرم/مخالف للدين؛ وما عدا ذلك من الطبيعة والمباني والجمادات وأنماط الرسم كلها مباحة ويُصنع الغلاف مباشرةً بالذكاء الاصطناعي بمفتاحك.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      <button
        type="button"
        onClick={handleGenerate}
        disabled={generating || !description.trim()}
        className="monochrome-button w-full py-2.5 text-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {generating ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
        <span>{generating ? 'جاري تصميم الغلاف بالذكاء الاصطناعي...' : 'توليد الغلاف بالذكاء الاصطناعي'}</span>
      </button>
    </div>
  );
};

export const AiCoverModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  novelId: string;
  novelTitle: string;
  genre?: string;
  language?: string;
  currentCover?: string;
  onCoverGenerated: (coverUrl: string) => void | Promise<void>;
  onGoToSettings?: () => void;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
}> = ({
  isOpen,
  onClose,
  novelId,
  novelTitle,
  genre,
  language,
  currentCover,
  onCoverGenerated,
  onGoToSettings,
  showToast,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white p-6 rounded-2xl shadow-2xl border border-black/10 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/10 pb-3">
          <h3 className="text-lg font-bold">تصميم غلاف الرواية بالذكاء الاصطناعي</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/5 text-black/40 hover:text-black cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <AiCoverDesigner
          novelId={novelId}
          novelTitle={novelTitle}
          genre={genre}
          language={language}
          currentCover={currentCover}
          compact
          onGoToSettings={() => {
            onClose();
            onGoToSettings?.();
          }}
          showToast={showToast}
          onCoverGenerated={async (url) => {
            await onCoverGenerated(url);
            onClose();
          }}
        />
      </div>
    </div>
  );
};
