const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}`.replace(/\/+$/, '')
  : `${(import.meta.env.BASE_URL as string) || '/'}api`.replace(/\/+/g, '/').replace(/\/$/, '');

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    (window.navigator as any).standalone === true
  );
}

export function getPushPermissionState(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

async function getReadyServiceWorker(): Promise<ServiceWorkerRegistration> {
  let reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) {
    reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
  }
  await navigator.serviceWorker.ready;
  return reg;
}

export async function isCurrentDeviceSubscribed(): Promise<boolean> {
  try {
    if (!isPushSupported()) return false;
    if (Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) return false;
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub);
  } catch {
    return false;
  }
}

export async function subscribeToMobilePush(uid?: string | null): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isPushSupported()) {
    if (isIosDevice() && !isStandalonePwa()) {
      return {
        ok: false,
        message: 'على الآيفون (iOS): اضغط زر المشاركة (⬆) في Safari ثم «إضافة إلى الشاشة الرئيسية» وافتح التطبيق لتفعيل الإشعارات.',
      };
    }
    return { ok: false, message: 'هذا المتصفح لا يدعم إشعارات الجوال المباشرة (Web Push).' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      message: 'تم رفض صلاحية الإشعارات. يرجى السماح بالإشعارات من إعدادات المتصفح لهذا الموقع.',
    };
  }

  const keyRes = await fetch(`${API_BASE}/push/vapid-public-key`);
  const keyJson = await keyRes.json();
  const publicKey = String(keyJson?.publicKey || '').trim();
  if (!publicKey) {
    throw new Error('تعذر جلب مفتاح الإشعارات من الخادم.');
  }

  const reg = await getReadyServiceWorker();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
    });
  }

  const subJson = sub.toJSON();
  const saveRes = await fetch(`${API_BASE}/push/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: (uid || '').trim() || 'guest', subscription: subJson }),
  });

  if (!saveRes.ok) {
    const err = await saveRes.json().catch(() => ({}));
    throw new Error(err?.error || 'تعذر حفظ اشتراك الجهاز في قاعدة البيانات.');
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('roayti-push-updated'));
  }

  return {
    ok: true,
    message: 'تم تفعيل إشعارات الجوال بنجاح! ستصلك كل التنبيهات حتى عند إغلاق المتصفح ✓',
  };
}

export async function unsubscribeFromMobilePush(): Promise<void> {
  if (!isPushSupported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch(`${API_BASE}/push/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
  } finally {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('roayti-push-updated'));
    }
  }
}

export async function syncMobilePushAndHeartbeat(uid?: string | null): Promise<void> {
  const cleanUid = (uid || '').trim();
  if (cleanUid) {
    fetch(`${API_BASE}/push/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: cleanUid }),
    }).catch(() => {});
  }

  try {
    if (!isPushSupported() || Notification.permission !== 'granted') return;
    const reg = await getReadyServiceWorker();
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    await fetch(`${API_BASE}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: cleanUid || 'guest', subscription: sub.toJSON() }),
    });
  } catch {}
}

export async function sendTestMobilePush(uid: string): Promise<{ ok: boolean; sent: number }> {
  const res = await fetch(`${API_BASE}/push/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: Boolean(data?.success), sent: Number(data?.sent || 0) };
}
