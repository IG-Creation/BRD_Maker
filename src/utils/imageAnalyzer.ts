import { RequirementAttachment, ScreenDesignTheme } from '../types/brd';

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function colorSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

function inferFromKeywords(text: string): Partial<ScreenDesignTheme> {
  const lower = text.toLowerCase();
  if (/mobile|phone|app|ios|android/.test(lower)) {
    return { layoutArchetype: 'mobile-first' };
  }
  if (/wizard|step|onboarding|signup|apply|form/.test(lower)) {
    return { layoutArchetype: 'wizard-card' };
  }
  if (/review|approval|compare|workbench|split/.test(lower)) {
    return { layoutArchetype: 'split-workbench' };
  }
  return { layoutArchetype: 'command-hub' };
}

export async function analyzeUploadedReferenceImage(
  attachment: RequirementAttachment,
  contextHint = ''
): Promise<ScreenDesignTheme> {
  const fallback: ScreenDesignTheme = {
    primaryHex: '#6366f1',
    accentHex: '#14b8a6',
    surfacePolarity: 'dark',
    layoutArchetype: inferFromKeywords(`${attachment.name} ${attachment.notes} ${contextHint}`)
      .layoutArchetype || 'command-hub',
    inspiredByAttachmentName: attachment.name,
    detectedZones: [
      '🧭 Navigation Rail / Top Command Bar',
      '📊 Executive KPI Telemetry Strip',
      '⚡ Interactive Decision & Action Workbench'
    ],
    paletteSwatches: ['#6366f1', '#14b8a6', '#0f172a', '#f8fafc']
  };

  if (typeof document === 'undefined' || typeof Image === 'undefined' || !attachment.dataUrl) {
    return fallback;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      const timer = setTimeout(() => reject(new Error('Image analysis timeout')), 450);
      el.onload = () => {
        clearTimeout(timer);
        resolve(el);
      };
      el.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Image load failed'));
      };
      el.src = attachment.dataUrl;
    });

    const w = 64;
    const h = 64;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback;
    ctx.drawImage(img, 0, 0, w, h);

    const data = ctx.getImageData(0, 0, w, h).data;
    let totalLum = 0;
    let leftColumnDiff = 0;
    let topHeaderDiff = 0;
    const colorBuckets = new Map<string, { count: number; sat: number; r: number; g: number; b: number }>();

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        totalLum += lum;

        if (x < 14) leftColumnDiff += lum;
        if (y < 12) topHeaderDiff += lum;

        // Quantize to 24-step buckets for dominant vibrant palette extraction
        const qr = Math.round(r / 24) * 24;
        const qg = Math.round(g / 24) * 24;
        const qb = Math.round(b / 24) * 24;
        const key = `${qr},${qg},${qb}`;
        const sat = colorSaturation(r, g, b);
        const existing = colorBuckets.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          colorBuckets.set(key, { count: 1, sat, r: qr, g: qg, b: qb });
        }
      }
    }

    const avgLum = totalLum / (w * h);
    const surfacePolarity: 'dark' | 'light' = avgLum < 128 ? 'dark' : 'light';

    const vibrantColors = Array.from(colorBuckets.values())
      .filter((c) => c.sat > 0.28)
      .sort((a, b) => b.count * (1 + b.sat * 3) - a.count * (1 + a.sat * 3));

    const allColors = Array.from(colorBuckets.values()).sort((a, b) => b.count - a.count);

    const primaryHex = vibrantColors[0]
      ? rgbToHex(vibrantColors[0].r, vibrantColors[0].g, vibrantColors[0].b)
      : fallback.primaryHex;
    const accentHex = vibrantColors[1]
      ? rgbToHex(vibrantColors[1].r, vibrantColors[1].g, vibrantColors[1].b)
      : fallback.accentHex;

    const swatches = [
      primaryHex,
      accentHex,
      ...allColors.slice(0, 2).map((c) => rgbToHex(c.r, c.g, c.b))
    ].filter((v, i, arr) => arr.indexOf(v) === i);

    const aspect = (img.naturalWidth || attachment.width || 1280) / Math.max(1, img.naturalHeight || attachment.height || 800);
    const leftLumAvg = leftColumnDiff / (14 * h);
    const topLumAvg = topHeaderDiff / (w * 12);

    const detectedZones: string[] = [];
    if (Math.abs(topLumAvg - avgLum) > 14) detectedZones.push('🧭 Top Command & Status Header');
    if (Math.abs(leftLumAvg - avgLum) > 14 && aspect >= 1) detectedZones.push('📑 Left Navigation Sidebar');
    detectedZones.push('📊 High-Density KPI & Trend Cards');
    detectedZones.push('⚡ Primary Action & Interactive Data View');

    let layoutArchetype: ScreenDesignTheme['layoutArchetype'] = 'command-hub';
    if (aspect < 0.78) {
      layoutArchetype = 'mobile-first';
    } else if (Math.abs(leftLumAvg - avgLum) > 14) {
      layoutArchetype = 'command-hub';
    } else if (aspect > 1.35) {
      layoutArchetype = 'split-workbench';
    } else {
      layoutArchetype = 'wizard-card';
    }

    return {
      primaryHex,
      accentHex,
      surfacePolarity,
      layoutArchetype,
      inspiredByAttachmentName: attachment.name,
      detectedZones,
      paletteSwatches: swatches
    };
  } catch {
    return fallback;
  }
}

export function defaultScreenTheme(contextText: string): ScreenDesignTheme {
  const inferred = inferFromKeywords(contextText);
  return {
    primaryHex: '#6366f1',
    accentHex: '#14b8a6',
    surfacePolarity: 'dark',
    layoutArchetype: inferred.layoutArchetype || 'command-hub',
    detectedZones: [
      '🧭 Glassmorphic Header & Live Health Bar',
      '📊 Real-Time SVG Sparkline & KPI Cards',
      '⚡ Interactive Decision Drawer & State Machine'
    ],
    paletteSwatches: ['#6366f1', '#14b8a6', '#f59e0b', '#0f172a']
  };
}
