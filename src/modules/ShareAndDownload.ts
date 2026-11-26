import type { MinionMeme } from '../types/minion';

export type ExportFormat = 'portrait' | 'landscape';

const CONTAIN_MEME_URLS = new Set([
  '/memes/bob-teddy.webp',
  '/memes/bob-yay.webp',
  '/memes/bob-portrait.webp',
  '/memes/kevin-portrait.webp',
  '/memes/otto-portrait.webp',
  '/memes/carl-clean.webp',
  '/memes/jorge-suspicious.webp',
  '/memes/phil-maid.webp',
  '/memes/grus-plan.jpg',
  '/memes/hd-banana-song.webp',
  '/memes/dave-sad.webp',
  '/memes/dave-banana.webp',
  '/memes/jerry-banana.webp',
  '/memes/phil-hawaii.webp',
]);

const WHITE_BG_MEME_URLS = new Set([
  '/memes/bob-teddy.webp',
  '/memes/bob-yay.webp',
  '/memes/bob-portrait.webp',
  '/memes/kevin-portrait.webp',
  '/memes/otto-portrait.webp',
  '/memes/carl-clean.webp',
  '/memes/jorge-suspicious.webp',
  '/memes/phil-maid.webp',
  '/memes/grus-plan.jpg',
  '/memes/hd-banana-song.webp',
]);

export function formatCreativeMood(rawLabel?: string): string {
  const clean = (rawLabel || '').trim();
  if (!clean || clean.toLowerCase() === 'blank expression') {
    return 'CHILL VIBES';
  }
  return clean.toUpperCase();
}

export function formatStarName(userName?: string): string {
  const clean = (userName || '').trim();
  return clean ? clean.toUpperCase() : 'YOU';
}

async function svgElementToImage(svgEl: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const serialized = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not convert Minion artwork for download.'));
    };
    img.src = url;
  });
}

export async function loadImageUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image: ${src}`));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw =
    img instanceof HTMLVideoElement ? img.videoWidth || w : img.naturalWidth || img.width || w;
  const ih =
    img instanceof HTMLVideoElement ? img.videoHeight || h : img.naturalHeight || img.height || h;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  bgColor: string
) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function resolveMemeImage(
  meme: MinionMeme,
  svgElement?: SVGSVGElement | null
): Promise<HTMLImageElement | null> {
  if (meme.imageUrl) {
    try {
      return await loadImageUrl(meme.imageUrl);
    } catch {
      // Fallback to SVG below if local image failed
    }
  }
  if (svgElement) {
    try {
      return await svgElementToImage(svgElement);
    } catch {
      return null;
    }
  }
  return null;
}

export function drawMemePanel(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  meme: MinionMeme,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!img) {
    ctx.fillStyle = '#2469A0';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#FFD900';
    ctx.font = '700 28px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${meme.character.toUpperCase()}`, x + w / 2, y + h / 2 - 18);
    ctx.fillStyle = '#FFFDF3';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(meme.specificExpression, x + w / 2, y + h / 2 + 18);
    ctx.textAlign = 'left';
    return;
  }
  if (CONTAIN_MEME_URLS.has(meme.imageUrl)) {
    const bg = WHITE_BG_MEME_URLS.has(meme.imageUrl) ? '#FFFDF3' : '#171717';
    drawContainImage(ctx, img, x + 6, y + 6, w - 12, h - 12, bg);
  } else {
    drawCoverImage(ctx, img, x, y, w, h);
  }
}

/**
 * Unmistakable curved crescent cartoon banana for canvas PNG cards and 720p videos.
 */
function drawCanvasBanana(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angleDeg: number,
  flip = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  if (flip) ctx.scale(-1, 1);
  const s = size / 48;
  ctx.scale(s, s);
  ctx.translate(-24, -24);

  // Dark brown top stem
  ctx.beginPath();
  ctx.moveTo(12, 6);
  ctx.lineTo(16, 5);
  ctx.lineTo(17, 11);
  ctx.lineTo(13, 12);
  ctx.closePath();
  ctx.fillStyle = '#78350F';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#171717';
  ctx.stroke();

  // Curved crescent banana body
  ctx.beginPath();
  ctx.moveTo(13, 11);
  ctx.bezierCurveTo(7, 25, 16, 42, 41, 35);
  ctx.bezierCurveTo(42, 33, 41, 31, 39, 31);
  ctx.bezierCurveTo(25, 31, 18, 22, 17, 11);
  ctx.closePath();
  ctx.fillStyle = '#FFD900';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#171717';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Highlight ridge
  ctx.beginPath();
  ctx.moveTo(15, 17);
  ctx.bezierCurveTo(16, 24, 21, 29, 29, 31);
  ctx.strokeStyle = 'rgba(255, 253, 243, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Pointed bottom tip
  ctx.beginPath();
  ctx.arc(40.5, 33.2, 2, 0, Math.PI * 2);
  ctx.fillStyle = '#78350F';
  ctx.fill();

  ctx.restore();
}

function drawComicStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  labelLine1: string,
  labelLine2: string,
  fill: string,
  textColor: string,
  rotateDeg = 8
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotateDeg * Math.PI) / 180);

  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#171717';
  ctx.save();
  ctx.translate(3, 4);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#171717';
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(outerR * 0.25)}px Fredoka, system-ui, sans-serif`;
  if (labelLine2) {
    ctx.fillText(labelLine1, 0, -outerR * 0.14);
    ctx.fillText(labelLine2, 0, outerR * 0.16);
  } else {
    ctx.fillText(labelLine1, 0, 0);
  }

  ctx.restore();
}

function drawCanvasBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#FFE94D');
  grad.addColorStop(0.55, '#FFD900');
  grad.addColorStop(1, '#F9B900');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle halftone comic dots
  ctx.fillStyle = 'rgba(23, 23, 23, 0.06)';
  for (let x = 22; x < width; x += 32) {
    for (let y = 22; y < height; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cheerful banana scatter around edges
  drawCanvasBanana(ctx, 36, 40, 46, -24);
  drawCanvasBanana(ctx, width - 38, 44, 46, 22, true);
  drawCanvasBanana(ctx, 40, height - 38, 44, 18);
  drawCanvasBanana(ctx, width - 38, height - 36, 46, -20, true);
  drawCanvasBanana(ctx, width * 0.5, 22, 34, -8);
  drawCanvasBanana(ctx, 22, height * 0.5, 34, 28);
  drawCanvasBanana(ctx, width - 22, height * 0.5, 34, -28, true);
}

export async function renderMemeCardBlob(options: {
  meme: MinionMeme;
  caption: string;
  detectedLabel?: string;
  userName?: string;
  svgElement?: SVGSVGElement | null;
  userPhotoUrl?: string | null;
  format?: ExportFormat;
}): Promise<Blob> {
  const {
    meme,
    caption,
    detectedLabel,
    userName,
    svgElement,
    userPhotoUrl,
    format = 'portrait',
  } = options;
  const hasPhoto = Boolean(userPhotoUrl);

  const width = format === 'portrait' ? 1080 : 1600;
  const height = format === 'portrait' ? 1350 : 900;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');

  drawCanvasBackground(ctx, width, height);

  const pad = format === 'portrait' ? 42 : 40;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  // Hard cartoon drop shadow for outer card
  ctx.fillStyle = '#171717';
  roundRect(ctx, cardX + 9, cardY + 11, cardW, cardH, 36);
  ctx.fill();

  // Main warm cream card
  ctx.fillStyle = '#FFFDF3';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 7;
  roundRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fill();
  ctx.stroke();

  const innerPad = format === 'portrait' ? 38 : 42;
  const innerX = cardX + innerPad;
  const innerW = cardW - innerPad * 2;
  const moodBadge = formatCreativeMood(detectedLabel || meme.specificExpression);
  const starName = formatStarName(userName);
  const memeImg = await resolveMemeImage(meme, svgElement);

  let photoImg: HTMLImageElement | null = null;
  if (hasPhoto && userPhotoUrl) {
    try {
      photoImg = await loadImageUrl(userPhotoUrl);
    } catch {
      photoImg = null;
    }
  }

  if (format === 'portrait') {
    // PORTRAIT 1080x1350 (Instagram 4:5 Comical Post Ready)
    const topStripY = cardY + 26;

    // Creative Starring Headline Ribbon
    ctx.fillStyle = '#FFD900';
    ctx.strokeStyle = '#171717';
    ctx.lineWidth = 4;
    roundRect(ctx, innerX, topStripY, innerW - 115, 52, 16);
    ctx.fill();
    ctx.stroke();

    drawCanvasBanana(ctx, innerX + 28, topStripY + 26, 30, -14);
    ctx.fillStyle = '#171717';
    ctx.font = '800 22px Fredoka, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const headline =
      starName === 'YOU'
        ? `${meme.character.toUpperCase()} TWIN · ${moodBadge}`
        : `${starName} × ${meme.character.toUpperCase()} · ${moodBadge}`;
    ctx.fillText(headline, innerX + 52, topStripY + 26);

    const mediaY = topStripY + 72;
    const mediaH = hasPhoto ? 595 : 610;

    if (hasPhoto) {
      const gap = 22;
      const colW = (innerW - gap) / 2;
      const rightX = innerX + colW + gap;

      // Panel headers (Creative Starring Name & Minion Character — NO "YOUR FACE" or "THEIR REACTION"!)
      ctx.fillStyle = '#171717';
      roundRect(ctx, innerX, mediaY, colW, 50, 14);
      ctx.fill();
      ctx.fillStyle = '#FFD900';
      ctx.font = '700 21px Fredoka, system-ui, sans-serif';
      ctx.fillText(`STARRING ${starName}`, innerX + 18, mediaY + 25);

      ctx.fillStyle = '#1769AA';
      roundRect(ctx, rightX, mediaY, colW, 50, 14);
      ctx.fill();
      ctx.fillStyle = '#FFFDF3';
      ctx.fillText(`${meme.character.toUpperCase()} CAM`, rightX + 18, mediaY + 25);

      const frameY = mediaY + 62;
      const frameH = mediaH - 62;

      // Left frame: User Selfie
      ctx.save();
      roundRect(ctx, innerX, frameY, colW, frameH, 24);
      ctx.clip();
      if (photoImg) {
        drawCoverImage(ctx, photoImg, innerX, frameY, colW, frameH);
      } else {
        ctx.fillStyle = '#FFF7D6';
        ctx.fillRect(innerX, frameY, colW, frameH);
      }
      ctx.restore();
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 5.5;
      roundRect(ctx, innerX, frameY, colW, frameH, 24);
      ctx.stroke();

      // Right frame: Minion Movie Still / Original Art
      ctx.save();
      roundRect(ctx, rightX, frameY, colW, frameH, 24);
      ctx.clip();
      drawMemePanel(ctx, memeImg, meme, rightX, frameY, colW, frameH);
      ctx.restore();
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 5.5;
      roundRect(ctx, rightX, frameY, colW, frameH, 24);
      ctx.stroke();

      // Center comic banana badge connecting panels
      ctx.fillStyle = '#FFD900';
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(innerX + innerW / 2, frameY + frameH / 2, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCanvasBanana(ctx, innerX + innerW / 2, frameY + frameH / 2, 38, -14);
    } else {
      // Single-Meme Comic Goggle Lens Feature
      const cx = innerX + innerW / 2;
      const cy = mediaY + mediaH / 2;
      const outerR = Math.min(innerW, mediaH) * 0.47;
      const midR = outerR - 22;
      const lensR = midR - 12;

      // Rubber strap behind goggle
      ctx.fillStyle = '#171717';
      ctx.fillRect(innerX, cy - 34, innerW, 68);
      ctx.fillStyle = '#262626';
      ctx.fillRect(innerX, cy - 20, innerW, 40);

      // Goggle hard drop shadow
      ctx.fillStyle = '#171717';
      ctx.beginPath();
      ctx.arc(cx + 6, cy + 10, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Metallic silver goggle bezel
      const metalGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
      metalGrad.addColorStop(0, '#F8FAFC');
      metalGrad.addColorStop(0.35, '#CBD5E1');
      metalGrad.addColorStop(0.7, '#64748B');
      metalGrad.addColorStop(1, '#CBD5E1');
      ctx.fillStyle = metalGrad;
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blue-grey metallic inner ring
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(cx, cy, midR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clipped circular meme inside the goggle glass
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, lensR, 0, Math.PI * 2);
      ctx.clip();
      drawMemePanel(ctx, memeImg, meme, cx - lensR, cy - lensR, lensR * 2, lensR * 2);
      ctx.restore();

      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, lensR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Comic Starburst Sticker stamped playfully on top-right
    drawComicStarburst(
      ctx,
      innerX + innerW - 44,
      topStripY + 34,
      54,
      41,
      11,
      'BANANA',
      'TWIN!',
      '#EF4444',
      '#FFFDF3',
      10
    );

    // Editorial Comic Quote Block flanked by bananas
    const quoteTop = mediaY + mediaH + 54;
    drawCanvasBanana(ctx, innerX + 26, quoteTop + 32, 36, -25);
    drawCanvasBanana(ctx, innerX + innerW - 26, quoteTop + 32, 36, 25, true);

    ctx.fillStyle = '#171717';
    ctx.font = '700 40px Fredoka, system-ui, sans-serif';
    const lines = wrapLines(ctx, `"${caption}"`, innerW - 110).slice(0, 3);
    const lineHeight = 50;
    lines.forEach((line, idx) => {
      const lw = ctx.measureText(line).width;
      ctx.fillText(line, (width - lw) / 2, quoteTop + idx * lineHeight);
    });

    ctx.fillStyle = '#1769AA';
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    const attrib =
      starName === 'YOU'
        ? `— ${meme.character} · ${meme.movie}`
        : `— Starring ${starName} & ${meme.character} · ${meme.movie}`;
    const attribW = ctx.measureText(attrib).width;
    ctx.fillText(attrib, (width - attribW) / 2, quoteTop + lines.length * lineHeight + 24);

    // Bottom Promo Bar (MINION MIRROR)
    const promoH = 112;
    const promoY = cardY + cardH - 34 - promoH;
    ctx.fillStyle = '#1769AA';
    ctx.strokeStyle = '#171717';
    ctx.lineWidth = 5.5;
    roundRect(ctx, innerX, promoY, innerW, promoH, 24);
    ctx.fill();
    ctx.stroke();

    drawCanvasBanana(ctx, innerX + 54, promoY + promoH / 2, 48, -16);
    drawCanvasBanana(ctx, innerX + innerW - 44, promoY + promoH / 2, 38, 18, true);

    ctx.fillStyle = '#FFD900';
    ctx.font = '700 36px Fredoka, system-ui, sans-serif';
    ctx.fillText('MINION MIRROR', innerX + 94, promoY + 42);

    ctx.fillStyle = '#FFFDF3';
    ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
    const subTag =
      starName === 'YOU' ? '100% Certified Banana Twin!' : `${starName}'s Official Banana Card!`;
    ctx.fillText(subTag, innerX + 94, promoY + 78);
  } else {
    // LANDSCAPE 1600x900 (16:9 Widescreen Comical Social Ready)
    const mediaY = cardY + 28;
    const mediaH = 515;

    if (hasPhoto) {
      const gap = 28;
      const colW = (innerW - gap) / 2;
      const rightX = innerX + colW + gap;

      // Top ribbons (Creative Name + Minion Character, NO "YOUR FACE" or "THEIR REACTION"!)
      ctx.fillStyle = '#171717';
      roundRect(ctx, innerX, mediaY, colW, 50, 14);
      ctx.fill();
      ctx.fillStyle = '#FFD900';
      ctx.font = '700 23px Fredoka, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(`★ STARRING ${starName} · ${moodBadge}`, innerX + 20, mediaY + 25);

      ctx.fillStyle = '#1769AA';
      roundRect(ctx, rightX, mediaY, colW, 50, 14);
      ctx.fill();
      ctx.fillStyle = '#FFFDF3';
      ctx.fillText(`${meme.character.toUpperCase()} TWIN · ${meme.movie.toUpperCase()}`, rightX + 20, mediaY + 25);

      const frameY = mediaY + 62;
      const frameH = mediaH - 62;

      ctx.save();
      roundRect(ctx, innerX, frameY, colW, frameH, 24);
      ctx.clip();
      if (photoImg) {
        drawCoverImage(ctx, photoImg, innerX, frameY, colW, frameH);
      } else {
        ctx.fillStyle = '#FFF7D6';
        ctx.fillRect(innerX, frameY, colW, frameH);
      }
      ctx.restore();
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 5.5;
      roundRect(ctx, innerX, frameY, colW, frameH, 24);
      ctx.stroke();

      ctx.save();
      roundRect(ctx, rightX, frameY, colW, frameH, 24);
      ctx.clip();
      drawMemePanel(ctx, memeImg, meme, rightX, frameY, colW, frameH);
      ctx.restore();
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 5.5;
      roundRect(ctx, rightX, frameY, colW, frameH, 24);
      ctx.stroke();

      // Center banana medallion
      ctx.fillStyle = '#FFD900';
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(innerX + innerW / 2, frameY + frameH / 2, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCanvasBanana(ctx, innerX + innerW / 2, frameY + frameH / 2, 40, -16);
    } else {
      ctx.save();
      roundRect(ctx, innerX, mediaY, innerW, mediaH, 26);
      ctx.clip();
      drawMemePanel(ctx, memeImg, meme, innerX, mediaY, innerW, mediaH);
      ctx.restore();
      ctx.strokeStyle = '#171717';
      ctx.lineWidth = 6;
      roundRect(ctx, innerX, mediaY, innerW, mediaH, 26);
      ctx.stroke();
    }

    // Comic burst at top right of meme frame
    drawComicStarburst(
      ctx,
      innerX + innerW - 38,
      mediaY + 42,
      46,
      35,
      11,
      'BANANA',
      '100%',
      '#EF4444',
      '#FFFDF3',
      12
    );

    // Caption area flanked by playful bananas
    const quoteTop = mediaY + mediaH + 46;
    drawCanvasBanana(ctx, innerX + 34, quoteTop + 22, 38, -22);
    drawCanvasBanana(ctx, innerX + innerW - 34, quoteTop + 22, 38, 22, true);

    ctx.fillStyle = '#171717';
    ctx.font = '700 35px Fredoka, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const lines = wrapLines(ctx, `"${caption}"`, innerW - 140).slice(0, 2);
    lines.forEach((line, idx) => {
      const lw = ctx.measureText(line).width;
      ctx.fillText(line, (width - lw) / 2, quoteTop + idx * 44);
    });

    // Bottom Promo Strip
    const promoH = 82;
    const promoY = cardY + cardH - 28 - promoH;
    ctx.fillStyle = '#1769AA';
    ctx.strokeStyle = '#171717';
    ctx.lineWidth = 5;
    roundRect(ctx, innerX, promoY, innerW, promoH, 20);
    ctx.fill();
    ctx.stroke();

    drawCanvasBanana(ctx, innerX + 44, promoY + promoH / 2, 42, -18);
    drawCanvasBanana(ctx, innerX + innerW - 44, promoY + promoH / 2, 36, 18, true);

    ctx.fillStyle = '#FFD900';
    ctx.font = '700 32px Fredoka, system-ui, sans-serif';
    ctx.fillText('MINION MIRROR', innerX + 78, promoY + promoH / 2);

    ctx.fillStyle = '#FFFDF3';
    ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
    const promoRight =
      starName === 'YOU'
        ? `${meme.character} Edition · ${moodBadge}`
        : `Starring ${starName} × ${meme.character} · ${moodBadge}`;
    const promoRightW = ctx.measureText(promoRight).width;
    ctx.fillText(promoRight, innerX + innerW - 76 - promoRightW, promoY + promoH / 2);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export meme PNG.'));
    }, 'image/png');
  });
}

/**
 * Renders one comical Minion-packed frame (1280x720) with the user's webcam on the left,
 * dynamic Minion meme on the right, banana confetti corners, comic starburst badge, and starring header.
 */
export function drawLiveCompositeFrame(options: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  video: HTMLVideoElement;
  mirrored: boolean;
  meme: MinionMeme;
  memeImage: HTMLImageElement | null;
  detectedLabel: string;
  userName?: string;
}) {
  const {
    ctx,
    width,
    height,
    video,
    mirrored,
    meme,
    memeImage,
    detectedLabel,
    userName,
  } = options;

  const starName = formatStarName(userName);
  const moodBadge = formatCreativeMood(detectedLabel);

  // Bright comic halftone yellow canvas
  ctx.fillStyle = '#FFD900';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(23, 23, 23, 0.06)';
  for (let x = 18; x < width; x += 28) {
    for (let y = 18; y < height; y += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const pad = 26;
  // Drop shadow behind comic card
  ctx.fillStyle = '#171717';
  roundRect(ctx, pad + 6, pad + 6, width - pad * 2, height - pad * 2, 26);
  ctx.fill();

  ctx.fillStyle = '#FFFDF3';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 6;
  roundRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 26);
  ctx.fill();
  ctx.stroke();

  // Corner bananas outside card border
  drawCanvasBanana(ctx, 26, 26, 36, -24);
  drawCanvasBanana(ctx, width - 26, 26, 36, 24, true);
  drawCanvasBanana(ctx, 26, height - 26, 36, 22);
  drawCanvasBanana(ctx, width - 26, height - 26, 36, -22, true);

  const innerX = pad + 26;
  const innerW = width - (pad + 26) * 2;
  const colGap = 20;
  const colW = (innerW - colGap) / 2;
  const rightX = innerX + colW + colGap;
  const topY = pad + 20;

  // Creative Starring Top Labels (NO "YOUR FACE", NO "THEIR REACTION", NO "BLANK EXPRESSION")
  ctx.fillStyle = '#171717';
  roundRect(ctx, innerX, topY, colW, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#FFD900';
  ctx.font = '700 20px Fredoka, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★ STARRING ${starName} · ${moodBadge}`, innerX + 16, topY + 22);

  ctx.fillStyle = '#1769AA';
  roundRect(ctx, rightX, topY, colW, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#FFFDF3';
  ctx.fillText(`${meme.character.toUpperCase()} CAM · ${meme.movie.toUpperCase()}`, rightX + 16, topY + 22);

  const frameY = topY + 54;
  const frameH = 382;

  // Live video frame
  ctx.save();
  roundRect(ctx, innerX, frameY, colW, frameH, 20);
  ctx.clip();
  if (video.readyState >= 2 && video.videoWidth > 0) {
    if (mirrored) {
      ctx.save();
      ctx.translate(innerX + colW / 2, frameY + frameH / 2);
      ctx.scale(-1, 1);
      ctx.translate(-(innerX + colW / 2), -(frameY + frameH / 2));
      drawCoverImage(ctx, video, innerX, frameY, colW, frameH);
      ctx.restore();
    } else {
      drawCoverImage(ctx, video, innerX, frameY, colW, frameH);
    }
  } else {
    ctx.fillStyle = '#171717';
    ctx.fillRect(innerX, frameY, colW, frameH);
  }
  ctx.restore();
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 5;
  roundRect(ctx, innerX, frameY, colW, frameH, 20);
  ctx.stroke();

  // Dynamic Minion meme frame
  ctx.save();
  roundRect(ctx, rightX, frameY, colW, frameH, 20);
  ctx.clip();
  drawMemePanel(ctx, memeImage, meme, rightX, frameY, colW, frameH);
  ctx.restore();
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 5;
  roundRect(ctx, rightX, frameY, colW, frameH, 20);
  ctx.stroke();

  // Center comical Banana Twin badge
  ctx.fillStyle = '#FFD900';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(innerX + innerW / 2, frameY + frameH / 2, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawCanvasBanana(ctx, innerX + innerW / 2, frameY + frameH / 2, 32, -16);

  // Comical starburst pop-out sticker on top right of Minion panel
  drawComicStarburst(
    ctx,
    rightX + colW - 22,
    frameY + 26,
    36,
    27,
    10,
    meme.visual.speechBubble?.slice(0, 7) || 'BANANA!',
    '',
    '#EF4444',
    '#FFFDF3',
    10
  );

  // Caption line flanked by bananas
  const capY = frameY + frameH + 38;
  drawCanvasBanana(ctx, innerX + 22, capY + 14, 30, -20);
  drawCanvasBanana(ctx, innerX + innerW - 22, capY + 14, 30, 20, true);

  ctx.fillStyle = '#171717';
  ctx.font = '700 27px Fredoka, system-ui, sans-serif';
  const lines = wrapLines(ctx, `"${meme.caption}"`, innerW - 100).slice(0, 2);
  lines.forEach((line, idx) => {
    const lw = ctx.measureText(line).width;
    ctx.fillText(line, (width - lw) / 2, capY + idx * 33);
  });

  // Promo bar
  const promoY = height - pad - 82;
  ctx.fillStyle = '#1769AA';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 4;
  roundRect(ctx, innerX, promoY, innerW, 60, 16);
  ctx.fill();
  ctx.stroke();

  drawCanvasBanana(ctx, innerX + 34, promoY + 30, 34, -16);
  drawCanvasBanana(ctx, innerX + innerW - 34, promoY + 30, 32, 16, true);

  ctx.fillStyle = '#FFD900';
  ctx.font = '700 26px Fredoka, system-ui, sans-serif';
  ctx.fillText('MINION MIRROR', innerX + 62, promoY + 30);

  ctx.fillStyle = '#FFFDF3';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  const promoRight =
    starName === 'YOU'
      ? `Certified Banana Reel · ${meme.character}`
      : `${starName}'s Banana Reel · ${meme.character}`;
  const prw = ctx.measureText(promoRight).width;
  ctx.fillText(promoRight, innerX + innerW - 60 - prw, promoY + 30);
}

export function getBestVideoMimeType(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export async function downloadMemePng(options: {
  meme: MinionMeme;
  caption: string;
  detectedLabel?: string;
  userName?: string;
  svgElement?: SVGSVGElement | null;
  userPhotoUrl?: string | null;
  format?: ExportFormat;
}): Promise<void> {
  const format = options.format || 'portrait';
  const blob = await renderMemeCardBlob(options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `minion-mirror-${options.meme.character.toLowerCase()}-${format}-${options.meme.id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadRecordedVideo(
  videoUrl: string,
  character: string,
  ext = 'webm'
): void {
  const a = document.createElement('a');
  a.href = videoUrl;
  a.download = `minion-mirror-reaction-${character.toLowerCase()}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function shareMemeResult(options: {
  meme: MinionMeme;
  caption: string;
  detectedLabel?: string;
  userName?: string;
  svgElement?: SVGSVGElement | null;
  userPhotoUrl?: string | null;
  format?: ExportFormat;
}): Promise<'shared' | 'copied'> {
  const namePart = options.userName?.trim() ? `${options.userName.trim()}'s ` : 'My ';
  const shareText = `${namePart}Minion Mirror twin is ${options.meme.character} (${formatCreativeMood(options.detectedLabel || options.meme.specificExpression)}): "${options.caption}" — Try it on MINION MIRROR!`;

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      const blob = await renderMemeCardBlob(options);
      const file = new File([blob], `minion-mirror-${options.meme.id}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'MINION MIRROR — Banana Twin Card',
          text: shareText,
          files: [file],
        });
        return 'shared';
      }
      await navigator.share({
        title: 'MINION MIRROR — Banana Twin Card',
        text: shareText,
        url: window.location.href,
      });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        throw err;
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(shareText);
    return 'copied';
  }
  throw new Error('Sharing is not supported in this browser.');
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
