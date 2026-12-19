import QRCode from 'qrcode';
import { PaymentData, QRTheme } from './types';

// Standard themes for QR styling
export const qrThemes: QRTheme[] = [
  {
    id: 'emerald',
    name: 'Acid Lime',
    bgGradient: 'from-[#D4FF00] via-lime-300 to-emerald-400',
    primaryColor: '#84cc16',
    textColor: '#09090b',
    qrColor: '#09090b',
  },
  {
    id: 'blue',
    name: 'Hyper Cobalt',
    bgGradient: 'from-violet-600 via-indigo-600 to-blue-600',
    primaryColor: '#4f46e5',
    textColor: '#ffffff',
    qrColor: '#1e1b4b',
  },
  {
    id: 'rose',
    name: 'Bubblegum Pop',
    bgGradient: 'from-pink-500 via-rose-500 to-orange-400',
    primaryColor: '#f43f5e',
    textColor: '#ffffff',
    qrColor: '#881337',
  },
  {
    id: 'amber',
    name: 'Solar Tangerine',
    bgGradient: 'from-amber-400 via-orange-500 to-rose-500',
    primaryColor: '#f97316',
    textColor: '#ffffff',
    qrColor: '#7c2d12',
  },
  {
    id: 'dark',
    name: 'Obsidian Club',
    bgGradient: 'from-zinc-900 via-neutral-900 to-zinc-950',
    primaryColor: '#27272a',
    textColor: '#ffffff',
    qrColor: '#09090b',
  },
  {
    id: 'minimal',
    name: 'Clean Paper',
    bgGradient: 'from-[#FAF9F5] to-zinc-100 border-2 border-zinc-950',
    primaryColor: '#09090b',
    textColor: '#09090b',
    qrColor: '#09090b',
  },
  // Pro Exclusive Themes (Unlocked via UPI)
  {
    id: 'gold-luxe',
    name: '24K Drip',
    bgGradient: 'from-yellow-300 via-amber-400 to-orange-500',
    primaryColor: '#d97706',
    textColor: '#09090b',
    qrColor: '#451a03',
    isPro: true,
  },
  {
    id: 'midnight-royal',
    name: 'Ultraviolet',
    bgGradient: 'from-fuchsia-600 via-purple-700 to-indigo-950',
    primaryColor: '#9333ea',
    textColor: '#ffffff',
    qrColor: '#3b0764',
    isPro: true,
  },
  {
    id: 'emerald-carbon',
    name: 'Cyber Mint',
    bgGradient: 'from-zinc-950 via-emerald-900 to-teal-700',
    primaryColor: '#10b981',
    textColor: '#ffffff',
    qrColor: '#064e3b',
    isPro: true,
  },
  {
    id: 'crimson-velvet',
    name: 'Cherry Bomb',
    bgGradient: 'from-rose-600 via-red-700 to-zinc-950',
    primaryColor: '#e11d48',
    textColor: '#ffffff',
    qrColor: '#881337',
    isPro: true,
  }
];

// Helper to construct the UPI URL
export function generateUpiUrl(tab: 'upi' | 'bank', data: PaymentData): string {
  let pa = '';
  if (tab === 'upi') {
    pa = data.upiId.trim();
  } else {
    // Standard direct-to-account UPI format supported by BHIM and NPCI
    // AccountNo@IFSC.ifsc.npci
    const acc = (data.accountNo || '').trim();
    const ifsc = (data.ifsc || '').trim().toUpperCase();
    pa = `${acc}@${ifsc}.ifsc.npci`;
  }

  const name = (data.payeeName || '').trim();
  const amt = (data.amount || '').trim();
  const note = (data.note || '').trim();

  // Create the parameter map
  const params: string[] = [];
  params.push(`pa=${pa}`);
  
  if (name) {
    params.push(`pn=${encodeURIComponent(name)}`);
  }
  if (amt) {
    // Format to 2 decimal places if it's a number
    const num = parseFloat(amt);
    if (!isNaN(num)) {
      params.push(`am=${num.toFixed(2)}`);
    } else {
      params.push(`am=${amt}`);
    }
  }
  if (note) {
    params.push(`tn=${encodeURIComponent(note)}`);
  }
  
  // Set default currency to INR
  params.push('cu=INR');

  return `upi://pay?${params.join('&')}`;
}

export function generateShareablePayUrl(
  tab: 'upi' | 'bank',
  data: PaymentData,
  themeId = 'emerald'
): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://exact-pay.vercel.app';

  const pa =
    tab === 'upi'
      ? data.upiId.trim()
      : `${(data.accountNo || '').trim()}@${(data.ifsc || '').trim().toUpperCase()}.ifsc.npci`;

  const params = new URLSearchParams();
  params.set('pa', pa);

  const name = (data.payeeName || '').trim();
  if (name) params.set('pn', name);

  const amt = (data.amount || '').trim();
  if (amt) {
    const num = parseFloat(amt);
    params.set('am', !isNaN(num) ? num.toFixed(2) : amt);
  }

  const note = (data.note || '').trim();
  if (note) params.set('tn', note);

  if (themeId && themeId !== 'emerald') {
    params.set('t', themeId);
  }

  return `${origin}/pay?${params.toString()}`;
}

export interface DownloadQROptions {
  customLogoDataUrl?: string | null;
  highResNoWatermark?: boolean;
}

// Generate the high-resolution QR image with exact stylish background theme
export async function downloadStyledQR(
  tab: 'upi' | 'bank',
  data: PaymentData,
  themeId: string,
  options: DownloadQROptions = {}
): Promise<void> {
  const { customLogoDataUrl = null, highResNoWatermark = false } = options;
  const upiUrl = generateUpiUrl(tab, data);
  const theme = qrThemes.find((t) => t.id === themeId) || qrThemes[0];

  // Use High error correction when embedding a custom center logo so scanners read reliably
  const qrDataUrl = await QRCode.toDataURL(upiUrl, {
    margin: 1,
    width: highResNoWatermark ? 1200 : 600,
    errorCorrectionLevel: customLogoDataUrl ? 'H' : 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });

  // 2. Set up HTML Canvas in memory for rendering (2x print scale for Pro HD Standee)
  const scale = highResNoWatermark ? 2 : 1;
  const canvasWidth = 800;
  const canvasHeight = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth * scale;
  canvas.height = canvasHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');
  ctx.scale(scale, scale);

  // 3. Draw Background Gradient/Color
  const isLightCard = theme.id === 'minimal' || theme.id === 'emerald' || theme.id === 'gold-luxe';
  if (theme.id === 'minimal') {
    ctx.fillStyle = '#FAF9F5';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, canvasWidth - 16, canvasHeight - 16);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    if (theme.id === 'emerald') {
      gradient.addColorStop(0, '#d4ff00');
      gradient.addColorStop(0.55, '#bef264');
      gradient.addColorStop(1, '#34d399');
    } else if (theme.id === 'blue') {
      gradient.addColorStop(0, '#7c3aed');
      gradient.addColorStop(0.5, '#4f46e5');
      gradient.addColorStop(1, '#2563eb');
    } else if (theme.id === 'rose') {
      gradient.addColorStop(0, '#ec4899');
      gradient.addColorStop(0.5, '#f43f5e');
      gradient.addColorStop(1, '#fb923c');
    } else if (theme.id === 'amber') {
      gradient.addColorStop(0, '#fbbf24');
      gradient.addColorStop(0.5, '#f97316');
      gradient.addColorStop(1, '#f43f5e');
    } else if (theme.id === 'dark') {
      gradient.addColorStop(0, '#18181b');
      gradient.addColorStop(1, '#09090b');
    } else if (theme.id === 'gold-luxe') {
      gradient.addColorStop(0, '#fde047');
      gradient.addColorStop(0.5, '#fbbf24');
      gradient.addColorStop(1, '#f97316');
    } else if (theme.id === 'midnight-royal') {
      gradient.addColorStop(0, '#c026d3');
      gradient.addColorStop(0.5, '#7e22ce');
      gradient.addColorStop(1, '#1e1b4b');
    } else if (theme.id === 'emerald-carbon') {
      gradient.addColorStop(0, '#09090b');
      gradient.addColorStop(0.5, '#064e3b');
      gradient.addColorStop(1, '#0f766e');
    } else if (theme.id === 'crimson-velvet') {
      gradient.addColorStop(0, '#e11d48');
      gradient.addColorStop(0.5, '#b91c1c');
      gradient.addColorStop(1, '#09090b');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  // 4. Draw Header Card/Details
  ctx.textAlign = 'center';
  ctx.fillStyle = isLightCard ? '#09090b' : '#ffffff';

  // App Logo
  ctx.font = '800 44px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EXACT PAY', canvasWidth / 2, 90);

  // Subtitle
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = isLightCard ? 'rgba(9, 9, 11, 0.7)' : 'rgba(255, 255, 255, 0.85)';
  ctx.fillText('SCAN & PAY WITH ANY UPI APP', canvasWidth / 2, 135);

  // 5. Draw White Card Container for the QR Code
  const cardWidth = 520;
  const cardHeight = 520;
  const cardX = (canvasWidth - cardWidth) / 2;
  const cardY = 190;
  const cardRadius = 32;

  // Render Card Shadow (if not minimal theme)
  if (theme.id !== 'minimal') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 15;
  }

  // Draw Rounded White Card
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cardX + cardRadius, cardY);
  ctx.lineTo(cardX + cardWidth - cardRadius, cardY);
  ctx.arcTo(cardX + cardWidth, cardY, cardX + cardWidth, cardY + cardRadius, cardRadius);
  ctx.lineTo(cardX + cardWidth, cardY + cardHeight - cardRadius);
  ctx.arcTo(cardX + cardWidth, cardY + cardHeight, cardX + cardWidth - cardRadius, cardY + cardHeight, cardRadius);
  ctx.lineTo(cardX + cardRadius, cardY + cardHeight);
  ctx.arcTo(cardX, cardY + cardHeight, cardX, cardY + cardHeight - cardRadius, cardRadius);
  ctx.lineTo(cardX, cardY + cardRadius);
  ctx.arcTo(cardX, cardY, cardX + cardRadius, cardY, cardRadius);
  ctx.closePath();
  ctx.fill();

  // Reset shadow for subsequent elements
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // Draw physiological curved corner brackets (Red, Blue, Yellow, and website theme Emerald)
  const bracketOffset = 14;    // 14px outward offset for clean spacing
  const bracketSize = 65;      // Length of bracket lines
  const bracketThickness = 10; // Bold elegant stroke thickness
  const bracketRadius = cardRadius + bracketOffset;

  ctx.lineWidth = bracketThickness;
  ctx.lineCap = 'round';

  // 1. Top-Left Bracket (Red/Rose)
  ctx.strokeStyle = '#ef4444'; // red-500
  ctx.beginPath();
  ctx.moveTo(cardX - bracketOffset + bracketSize, cardY - bracketOffset);
  ctx.arcTo(cardX - bracketOffset, cardY - bracketOffset, cardX - bracketOffset, cardY - bracketOffset + bracketSize, bracketRadius);
  ctx.lineTo(cardX - bracketOffset, cardY - bracketOffset + bracketSize);
  ctx.stroke();

  // 2. Top-Right Bracket (Blue)
  ctx.strokeStyle = '#3b82f6'; // blue-500
  ctx.beginPath();
  ctx.moveTo(cardX + cardWidth + bracketOffset - bracketSize, cardY - bracketOffset);
  ctx.arcTo(cardX + cardWidth + bracketOffset, cardY - bracketOffset, cardX + cardWidth + bracketOffset, cardY - bracketOffset + bracketSize, bracketRadius);
  ctx.lineTo(cardX + cardWidth + bracketOffset, cardY - bracketOffset + bracketSize);
  ctx.stroke();

  // 3. Bottom-Left Bracket (Amber/Yellow)
  ctx.strokeStyle = '#f59e0b'; // amber-500
  ctx.beginPath();
  ctx.moveTo(cardX - bracketOffset + bracketSize, cardY + cardHeight + bracketOffset);
  ctx.arcTo(cardX - bracketOffset, cardY + cardHeight + bracketOffset, cardX - bracketOffset, cardY + cardHeight + bracketOffset - bracketSize, bracketRadius);
  ctx.lineTo(cardX - bracketOffset, cardY + cardHeight + bracketOffset - bracketSize);
  ctx.stroke();

  // 4. Bottom-Right Bracket (Emerald Green - Website Theme!)
  ctx.strokeStyle = '#10b981'; // emerald-500
  ctx.beginPath();
  ctx.moveTo(cardX + cardWidth + bracketOffset - bracketSize, cardY + cardHeight + bracketOffset);
  ctx.arcTo(cardX + cardWidth + bracketOffset, cardY + cardHeight + bracketOffset, cardX + cardWidth + bracketOffset, cardY + cardHeight + bracketOffset - bracketSize, bracketRadius);
  ctx.lineTo(cardX + cardWidth + bracketOffset, cardY + cardHeight + bracketOffset - bracketSize);
  ctx.stroke();

  // 6. Draw QR Code Image Inside Card
  const qrImg = new Image();
  qrImg.src = qrDataUrl;
  await new Promise((resolve) => {
    qrImg.onload = resolve;
  });

  const qrMargin = 40;
  ctx.drawImage(
    qrImg,
    cardX + qrMargin,
    cardY + qrMargin,
    cardWidth - qrMargin * 2,
    cardHeight - qrMargin * 2
  );

  // 6b. Draw Custom Business Logo in center of QR if provided (Pro feature)
  if (customLogoDataUrl && customLogoDataUrl.startsWith('data:image/')) {
    const logoImg = new Image();
    logoImg.src = customLogoDataUrl;
    await new Promise<void>((resolve) => {
      logoImg.onload = () => resolve();
      logoImg.onerror = () => resolve();
    });
    if (logoImg.complete && logoImg.naturalWidth > 0) {
      const logoBoxSize = 96;
      const logoX = cardX + (cardWidth - logoBoxSize) / 2;
      const logoY = cardY + (cardHeight - logoBoxSize) / 2;
      const r = 18;

      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(logoX + r, logoY);
      ctx.lineTo(logoX + logoBoxSize - r, logoY);
      ctx.arcTo(logoX + logoBoxSize, logoY, logoX + logoBoxSize, logoY + r, r);
      ctx.lineTo(logoX + logoBoxSize, logoY + logoBoxSize - r);
      ctx.arcTo(logoX + logoBoxSize, logoY + logoBoxSize, logoX + logoBoxSize - r, logoY + logoBoxSize, r);
      ctx.lineTo(logoX + r, logoY + logoBoxSize);
      ctx.arcTo(logoX, logoY + logoBoxSize, logoX, logoY + logoBoxSize - r, r);
      ctx.lineTo(logoX, logoY + r);
      ctx.arcTo(logoX, logoY, logoX + r, logoY, r);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.stroke();

      const pad = 10;
      ctx.clip();
      ctx.drawImage(logoImg, logoX + pad, logoY + pad, logoBoxSize - pad * 2, logoBoxSize - pad * 2);
      ctx.restore();
    }
  }

  // 7. Draw Transaction / Payee details text below the QR card (with auto-sizing & wrapping so long names never clip)
  const drawFittedLine = (
    text: string,
    centerX: number,
    y: number,
    maxWidth: number,
    weight: string,
    startSize: number,
    minSize: number,
    family: string
  ) => {
    let size = startSize;
    ctx.font = `${weight} ${size}px ${family}`;
    while (size > minSize && ctx.measureText(text).width > maxWidth) {
      size -= 2;
      ctx.font = `${weight} ${size}px ${family}`;
    }
    let output = text;
    if (ctx.measureText(output).width > maxWidth) {
      while (output.length > 3 && ctx.measureText(`${output}...`).width > maxWidth) {
        output = output.slice(0, -1);
      }
      output = `${output}...`;
    }
    ctx.fillText(output, centerX, y);
  };

  const maxTextWidth = canvasWidth - 100;
  const textStartY = 780;
  ctx.fillStyle = isLightCard ? '#09090b' : '#ffffff';

  // Payee Name
  const payeeLabel = data.payeeName ? data.payeeName.trim() : 'UPI Payment';
  drawFittedLine(
    payeeLabel,
    canvasWidth / 2,
    textStartY,
    maxTextWidth,
    '800',
    36,
    22,
    '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif'
  );

  // UPI ID or Account Details
  ctx.fillStyle = isLightCard ? 'rgba(9, 9, 11, 0.8)' : 'rgba(255, 255, 255, 0.9)';
  const accountLabel =
    tab === 'upi'
      ? data.upiId.trim()
      : (() => {
          const hiddenAcc = (data.accountNo || '').trim();
          const maskedAcc =
            hiddenAcc.length > 4
              ? 'XXXXXX' + hiddenAcc.substring(hiddenAcc.length - 4)
              : hiddenAcc;
          return `A/C: ${maskedAcc} • IFSC: ${(data.ifsc || '').trim().toUpperCase()}`;
        })();
  drawFittedLine(
    accountLabel,
    canvasWidth / 2,
    textStartY + 45,
    maxTextWidth,
    '600',
    24,
    15,
    '"JetBrains Mono", monospace'
  );

  // Amount & Note row (if available)
  let extraInfoY = textStartY + 100;
  if (data.amount) {
    ctx.fillStyle = isLightCard ? '#09090b' : '#ffffff';
    const formattedAmount = parseFloat(data.amount);
    const amountText = !isNaN(formattedAmount)
      ? `₹${formattedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      : `₹${data.amount}`;

    drawFittedLine(
      amountText,
      canvasWidth / 2,
      extraInfoY,
      maxTextWidth,
      '800',
      48,
      28,
      '"Bricolage Grotesque", sans-serif'
    );
    extraInfoY += 50;
  }

  if (data.note) {
    ctx.fillStyle = isLightCard ? 'rgba(9, 9, 11, 0.65)' : 'rgba(255, 255, 255, 0.75)';
    drawFittedLine(
      `"${data.note.trim()}"`,
      canvasWidth / 2,
      extraInfoY,
      maxTextWidth,
      'italic',
      22,
      15,
      '"Plus Jakarta Sans", sans-serif'
    );
  }

  // 8. Draw "by Exact Pay" Branding at the very bottom (omitted for Pro clean print standee)
  if (!highResNoWatermark) {
    ctx.fillStyle = isLightCard ? 'rgba(9, 9, 11, 0.5)' : 'rgba(255, 255, 255, 0.55)';
    ctx.font = '700 20px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('by Exact Pay', canvasWidth / 2, canvasHeight - 60);
  }

  // 9. Export as high quality image & trigger instant download
  const dataUrl = highResNoWatermark
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.95);
  const downloadLink = document.createElement('a');
  
  // Create beautiful, user-friendly file name
  const sanitizedName = (data.payeeName || 'payment').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const amtSuffix = data.amount ? `_${data.amount}` : '';
  const suffix = highResNoWatermark ? '_hd_standee.png' : '.jpg';
  downloadLink.download = `exactpay_${sanitizedName}${amtSuffix}${suffix}`;
  
  downloadLink.href = dataUrl;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '').toLowerCase();
    if (code === 'permission-denied') return false;
    if (code === 'unavailable') return true;
  }
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  if (msg.includes('missing or insufficient permissions') || msg.includes('permission-denied')) {
    return false;
  }
  return (
    msg.includes('the client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes("backend didn't respond")
  );
}

