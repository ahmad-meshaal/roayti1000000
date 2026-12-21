import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { marked } from 'marked';
import type { Chapter, Novel } from '../types';

const FONT_MAP: Record<string, string> = {
  'var(--font-serif)': '"Playfair Display", "Amiri", Georgia, serif',
  'var(--font-sans)': '"Inter", "Cairo", sans-serif',
  'var(--font-amiri)': '"Amiri", Georgia, serif',
  'var(--font-cairo)': '"Cairo", "Tajawal", sans-serif',
  'var(--font-lalezar)': '"Lalezar", "Cairo", cursive',
  'var(--font-tajawal)': '"Tajawal", "Cairo", sans-serif',
  'var(--font-roboto)': '"Roboto", "Cairo", sans-serif',
  'var(--font-merriweather)': '"Merriweather", "Amiri", serif',
};

const A4_WIDTH_PX = 595;
const A4_HEIGHT_PX = 842;

function sanitizeFileName(name: string): string {
  const cleaned = (name || 'novel').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  return cleaned || 'novel';
}

function formatNumber(n: number, isRtl: boolean): string {
  if (!isRtl) return String(n);
  return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function resolveImageDataUrl(url: string): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:image/')) return url;
  try {
    const resp = await fetch(url);
    if (resp.ok) {
      const blob = await resp.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string) || '');
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
  } catch {
    // Fallback to CORS image -> canvas
  }
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 600;
        canvas.height = img.naturalHeight || 800;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve('');
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

function buildContentHtmlElements(rawText: string, isRtl: boolean): HTMLElement[] {
  const cleanText = (rawText || '').trim();
  if (!cleanText) return [];

  const isAlreadyHtml = /<\/(?:p|div|h[1-6]|blockquote|br|li)\s*>/i.test(cleanText);
  let html = '';
  if (isAlreadyHtml) {
    html = cleanText;
  } else {
    // Convert plain text / Markdown cleanly, preserving paragraph breaks
    html = marked.parse(cleanText, { breaks: true, gfm: true }) as string;
  }

  const parser = document.createElement('div');
  parser.innerHTML = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '');

  const blocks: HTMLElement[] = [];

  const styleBlock = (el: HTMLElement, isHeading = false, isSeparator = false) => {
    el.style.margin = isHeading ? '14px 0 8px' : isSeparator ? '18px 0' : '0 0 9px';
    el.style.lineHeight = '1.88';
    el.style.wordBreak = 'break-word';
    el.style.overflowWrap = 'break-word';
    el.style.direction = isRtl ? 'rtl' : 'ltr';
    if (isHeading) {
      el.style.fontWeight = '700';
      el.style.fontSize = '15px';
      el.style.textAlign = 'center';
      el.style.color = '#111111';
    } else if (isSeparator) {
      el.style.textAlign = 'center';
      el.style.fontWeight = '700';
      el.style.fontSize = '14px';
      el.style.color = '#555555';
    } else {
      el.style.fontSize = '12.5px';
      el.style.textAlign = 'justify';
      el.style.color = '#1a1a1a';
    }
    return el;
  };

  for (const child of Array.from(parser.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const txt = (child.textContent || '').trim();
      if (!txt) continue;
      for (const line of txt.split(/\n+/)) {
        const t = line.trim();
        if (!t) continue;
        const p = document.createElement('p');
        p.textContent = t;
        const isSep = t === '***' || t === '---' || t === '* * *';
        blocks.push(styleBlock(p, false, isSep));
      }
      continue;
    }

    if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement;
      const tag = el.tagName.toLowerCase();
      const text = (el.textContent || '').trim();
      if (!text && tag !== 'hr') continue;

      if (tag === 'hr' || text === '***' || text === '---' || text === '* * *') {
        const sep = document.createElement('p');
        sep.textContent = '✦ ✦ ✦';
        blocks.push(styleBlock(sep, false, true));
      } else if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
        const h = document.createElement('p');
        h.textContent = text;
        blocks.push(styleBlock(h, true, false));
      } else if (tag === 'blockquote') {
        const bq = document.createElement('blockquote');
        bq.innerHTML = el.innerHTML;
        styleBlock(bq, false, false);
        bq.style.borderInlineStart = '3px solid #999';
        bq.style.paddingInlineStart = '12px';
        bq.style.fontStyle = 'italic';
        bq.style.color = '#333';
        blocks.push(bq);
      } else {
        const p = document.createElement('p');
        p.innerHTML = el.innerHTML;
        blocks.push(styleBlock(p, false, false));
      }
    }
  }

  return blocks;
}

function createA4PageShell(opts: {
  fontFamily: string;
  isRtl: boolean;
  headerLeft?: string;
  headerRight?: string;
  footerText?: string;
}): { pageEl: HTMLDivElement; bodyEl: HTMLDivElement } {
  const pageEl = document.createElement('div');
  pageEl.style.width = `${A4_WIDTH_PX}px`;
  pageEl.style.height = `${A4_HEIGHT_PX}px`;
  pageEl.style.backgroundColor = '#ffffff';
  pageEl.style.color = '#111111';
  pageEl.style.fontFamily = opts.fontFamily;
  pageEl.style.direction = opts.isRtl ? 'rtl' : 'ltr';
  pageEl.style.boxSizing = 'border-box';
  pageEl.style.padding = '42px 50px 44px';
  pageEl.style.display = 'flex';
  pageEl.style.flexDirection = 'column';
  pageEl.style.justifyContent = 'space-between';
  pageEl.style.overflow = 'hidden';

  const headerEl = document.createElement('div');
  headerEl.style.display = 'flex';
  headerEl.style.justifyContent = 'space-between';
  headerEl.style.alignItems = 'center';
  headerEl.style.fontSize = '9.5px';
  headerEl.style.color = '#777777';
  headerEl.style.borderBottom = (opts.headerLeft || opts.headerRight) ? '1px solid rgba(0,0,0,0.08)' : 'none';
  headerEl.style.paddingBottom = (opts.headerLeft || opts.headerRight) ? '6px' : '0';
  headerEl.style.marginBottom = '14px';
  headerEl.style.minHeight = '18px';
  headerEl.innerHTML = `<span>${escapeHtml(opts.headerLeft || '')}</span><span>${escapeHtml(opts.headerRight || '')}</span>`;

  const bodyEl = document.createElement('div');
  bodyEl.style.flex = '1 1 auto';
  bodyEl.style.overflow = 'hidden';
  bodyEl.style.position = 'relative';

  const footerEl = document.createElement('div');
  footerEl.style.marginTop = '12px';
  footerEl.style.paddingTop = '6px';
  footerEl.style.borderTop = opts.footerText ? '1px solid rgba(0,0,0,0.08)' : 'none';
  footerEl.style.textAlign = 'center';
  footerEl.style.fontSize = '10px';
  footerEl.style.color = '#666666';
  footerEl.style.minHeight = '18px';
  footerEl.textContent = opts.footerText || '';

  pageEl.appendChild(headerEl);
  pageEl.appendChild(bodyEl);
  pageEl.appendChild(footerEl);

  return { pageEl, bodyEl };
}

async function renderPageToPdf(
  doc: jsPDF,
  pageEl: HTMLElement,
  isFirstPage: boolean
): Promise<void> {
  const canvas = await html2canvas(pageEl, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    logging: false,
    width: A4_WIDTH_PX,
    height: A4_HEIGHT_PX,
    windowWidth: A4_WIDTH_PX,
    windowHeight: A4_HEIGHT_PX,
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.9);
  if (!isFirstPage) {
    doc.addPage('a4', 'p');
  }
  doc.addImage(imgData, 'JPEG', 0, 0, 595.28, 841.89, undefined, 'FAST');
}

export async function exportNovelToPdf(params: {
  novel: Novel;
  chapters: Chapter[];
  onProgress?: (info: { phase: string; currentChapter?: number; totalChapters?: number; pageCount?: number }) => void;
}): Promise<{ pageCount: number; chapterCount: number }> {
  const { novel, onProgress } = params;
  const chapters = [...(params.chapters || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const isRtl = (novel.language || 'ar') === 'ar';
  const resolvedFont = FONT_MAP[novel.fontFamily || ''] || (isRtl ? '"Amiri", "Cairo", serif' : '"Playfair Display", Georgia, serif');

  const getLabel = (ar: string, en: string) => (isRtl ? ar : en);

  try {
    await document.fonts?.ready?.catch(() => {});
  } catch {}
  await new Promise((r) => setTimeout(r, 250));

  const coverBase64 = novel.coverImage ? await resolveImageDataUrl(novel.coverImage) : '';

  const sandbox = document.createElement('div');
  sandbox.setAttribute('aria-hidden', 'true');
  sandbox.style.position = 'fixed';
  sandbox.style.left = '-10000px';
  sandbox.style.top = '0';
  sandbox.style.width = `${A4_WIDTH_PX}px`;
  sandbox.style.background = '#ffffff';
  sandbox.style.zIndex = '0';
  sandbox.style.pointerEvents = 'none';
  document.body.appendChild(sandbox);

  const doc = new jsPDF({
    orientation: 'p',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  let pdfPageCount = 0;

  try {
    // 1. Cover Page
    onProgress?.({ phase: 'cover', pageCount: 1 });
    {
      const { pageEl, bodyEl } = createA4PageShell({ fontFamily: resolvedFont, isRtl });
      bodyEl.style.display = 'flex';
      bodyEl.style.flexDirection = 'column';
      bodyEl.style.alignItems = 'center';
      bodyEl.style.justifyContent = 'space-between';
      bodyEl.style.textAlign = 'center';
      bodyEl.style.padding = '24px 12px';

      bodyEl.innerHTML = `
        <div style="width: 100%; display: flex; justify-content: center;">
          ${
            coverBase64
              ? `<img src="${coverBase64}" style="max-width: 280px; max-height: 380px; object-fit: contain; border: 1px solid rgba(0,0,0,0.08); box-shadow: 0 10px 30px rgba(0,0,0,0.12);" />`
              : `<div style="width: 240px; height: 320px; border: 2px solid #1a1a1a; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 700; padding: 20px;">${escapeHtml(novel.title)}</div>`
          }
        </div>
        <div style="max-width: 440px;">
          <h1 style="font-size: 28px; font-weight: 700; margin: 14px 0 10px; line-height: 1.4; color: #111;">${escapeHtml(novel.title)}</h1>
          ${
            novel.summary
              ? `<p style="font-size: 12px; color: #555; line-height: 1.7; max-height: 66px; overflow: hidden;">${escapeHtml(novel.summary.slice(0, 170))}${novel.summary.length > 170 ? '...' : ''}</p>`
              : ''
          }
        </div>
        <div style="background: #141414; color: #ffffff; padding: 8px 26px; border-radius: 999px; font-size: 13px; font-weight: 700;">
          ${escapeHtml(novel.authorName || getLabel('كاتب مجهول', 'Unknown Author'))}
        </div>
      `;

      sandbox.innerHTML = '';
      sandbox.appendChild(pageEl);
      await renderPageToPdf(doc, pageEl, pdfPageCount === 0);
      pdfPageCount++;
    }

    // 2. Title & Publication Info Page
    {
      const { pageEl, bodyEl } = createA4PageShell({ fontFamily: resolvedFont, isRtl });
      bodyEl.style.display = 'flex';
      bodyEl.style.flexDirection = 'column';
      bodyEl.style.alignItems = 'center';
      bodyEl.style.justifyContent = 'center';
      bodyEl.style.textAlign = 'center';
      bodyEl.style.padding = '30px';

      bodyEl.innerHTML = `
        <div style="font-size: 13px; letter-spacing: 2px; color: #666; margin-bottom: 18px;">${getLabel('رواية', 'NOVEL')}</div>
        <h1 style="font-size: 32px; font-weight: 700; margin: 0 0 16px; line-height: 1.45; color: #111;">${escapeHtml(novel.title)}</h1>
        <div style="width: 60px; height: 2px; background: #111; margin: 0 auto 24px;"></div>
        <div style="font-size: 16px; font-weight: 700; margin-bottom: 10px; color: #222;">${escapeHtml(novel.authorName || getLabel('كاتب مجهول', 'Unknown Author'))}</div>
        <div style="font-size: 12px; color: #666; margin-bottom: 70px;">
          ${getLabel(`عدد الفصول: ${formatNumber(chapters.length, true)}`, `Chapters: ${chapters.length}`)}
        </div>
        <div style="font-size: 11px; color: #777; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 14px; width: 70%;">
          ${getLabel('منصة روايتي للنشر الإلكتروني • Roayti.com', 'Roayti Electronic Publishing • Roayti.com')}
        </div>
      `;

      sandbox.innerHTML = '';
      sandbox.appendChild(pageEl);
      await renderPageToPdf(doc, pageEl, false);
      pdfPageCount++;
    }

    // Helper: Paginate an ordered array of HTML blocks cleanly onto exact A4 pages
    const renderBlocksAcrossPages = async (opts: {
      blocks: HTMLElement[];
      headerTitle: string;
      firstPageIntro?: HTMLElement;
    }) => {
      let blockIdx = 0;
      let isFirstSectionPage = true;

      while (blockIdx < opts.blocks.length || (isFirstSectionPage && opts.firstPageIntro)) {
        const pageNumLabel = formatNumber(pdfPageCount + 1, isRtl);
        const { pageEl, bodyEl } = createA4PageShell({
          fontFamily: resolvedFont,
          isRtl,
          headerLeft: novel.title,
          headerRight: opts.headerTitle,
          footerText: `— ${pageNumLabel} —`,
        });

        sandbox.innerHTML = '';
        sandbox.appendChild(pageEl);

        if (isFirstSectionPage && opts.firstPageIntro) {
          bodyEl.appendChild(opts.firstPageIntro);
        }
        isFirstSectionPage = false;

        let appendedAnyBlock = false;

        while (blockIdx < opts.blocks.length) {
          const nextBlock = opts.blocks[blockIdx];
          bodyEl.appendChild(nextBlock);

          if (bodyEl.scrollHeight > bodyEl.clientHeight + 1) {
            bodyEl.removeChild(nextBlock);

            // If this single paragraph is too tall even on a fresh page (or takes more than remaining room),
            // split cleanly by words so ZERO text is truncated and ZERO lines are cut in half!
            const rawWords = (nextBlock.textContent || '').trim().split(/\s+/).filter(Boolean);
            if (rawWords.length > 12) {
              const partA = nextBlock.cloneNode(false) as HTMLElement;
              let low = 1;
              let high = rawWords.length;
              let best = 0;

              bodyEl.appendChild(partA);
              while (low <= high) {
                const mid = Math.floor((low + high) / 2);
                partA.textContent = rawWords.slice(0, mid).join(' ');
                if (bodyEl.scrollHeight <= bodyEl.clientHeight + 1) {
                  best = mid;
                  low = mid + 1;
                } else {
                  high = mid - 1;
                }
              }

              if (best > 0 && best < rawWords.length) {
                partA.textContent = rawWords.slice(0, best).join(' ');
                const remainder = nextBlock.cloneNode(false) as HTMLElement;
                remainder.textContent = rawWords.slice(best).join(' ');
                opts.blocks[blockIdx] = remainder;
                appendedAnyBlock = true;
                break;
              } else {
                bodyEl.removeChild(partA);
              }
            }

            // If nothing fit yet on this page (very large indivisible block), force-add so we don't infinite-loop
            if (!appendedAnyBlock && bodyEl.children.length === 0) {
              bodyEl.appendChild(nextBlock);
              blockIdx++;
            }
            break;
          }

          appendedAnyBlock = true;
          blockIdx++;
        }

        await renderPageToPdf(doc, pageEl, false);
        pdfPageCount++;
        await new Promise((r) => setTimeout(r, 0));
      }
    };

    // 3. Summary Pages (if summary exists)
    if (novel.summary && novel.summary.trim()) {
      const summaryIntro = document.createElement('div');
      summaryIntro.style.textAlign = 'center';
      summaryIntro.style.margin = '14px 0 24px';
      summaryIntro.innerHTML = `
        <div style="font-size: 13px; color: #777; font-weight: 700; margin-bottom: 6px;">${getLabel('نبذة عن الرواية', 'SUMMARY')}</div>
        <div style="width: 40px; height: 2px; background: #222; margin: 0 auto;"></div>
      `;
      const summaryBlocks = buildContentHtmlElements(novel.summary, isRtl);
      await renderBlocksAcrossPages({
        blocks: summaryBlocks,
        headerTitle: getLabel('الملخص', 'Summary'),
        firstPageIntro: summaryIntro,
      });
    }

    // 4. Every Chapter in Full (100% Complete, Page-by-Page)
    for (let i = 0; i < chapters.length; i++) {
      const chapter = chapters[i];
      onProgress?.({
        phase: 'chapters',
        currentChapter: i + 1,
        totalChapters: chapters.length,
        pageCount: pdfPageCount,
      });

      const chapterNumLabel = getLabel(`الفصل ${formatNumber(i + 1, true)}`, `Chapter ${i + 1}`);
      const chapterIntro = document.createElement('div');
      chapterIntro.style.textAlign = 'center';
      chapterIntro.style.margin = '8px 0 22px';
      chapterIntro.style.paddingBottom = '14px';
      chapterIntro.style.borderBottom = '1px solid rgba(0,0,0,0.12)';
      chapterIntro.innerHTML = `
        <div style="font-size: 11px; color: #666; font-weight: 700; margin-bottom: 6px;">${escapeHtml(chapterNumLabel)}</div>
        <h2 style="font-size: 20px; font-weight: 700; margin: 0; color: #111; line-height: 1.4;">${escapeHtml(chapter.title || chapterNumLabel)}</h2>
      `;

      const chapterBlocks = buildContentHtmlElements(chapter.content || '', isRtl);
      await renderBlocksAcrossPages({
        blocks: chapterBlocks,
        headerTitle: chapter.title || chapterNumLabel,
        firstPageIntro: chapterIntro,
      });
    }

    doc.save(`${sanitizeFileName(novel.title)}.pdf`);
    return { pageCount: pdfPageCount, chapterCount: chapters.length };
  } finally {
    sandbox.remove();
  }
}
