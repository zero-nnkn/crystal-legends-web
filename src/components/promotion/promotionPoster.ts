import type { PromotionItem, PromotionMaterialRow } from '../../data/promotionGear';
import { assetUrl } from '../../lib/utils';
import {
  getPromotionGlyph,
  RARITY_THEME,
} from './promotionIconPaths';

export const POSTER_WIDTH = 900;
export const POSTER_HEIGHT = 960;
export const POSTER_EXPORT_SCALE = 2;
export const POSTER_FILENAME = 'blue-pudge-o2-prefarm.png';

export interface PromotionPosterOptions {
  lang: 'vi' | 'en';
  heroName: string;
  heroImageUrl: string;
  heading: string;
  subtitle: string;
  rows: PromotionMaterialRow[];
  filename?: string;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const path2dCache = new Map<string, Path2D>();

function getPath2D(d: string): Path2D {
  let cached = path2dCache.get(d);
  if (!cached) {
    cached = new Path2D(d);
    path2dCache.set(d, cached);
  }
  return cached;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (image.naturalWidth > 0) resolve(image);
      else reject(new Error('Image failed to load'));
    };
    image.onerror = () => reject(new Error('Image failed to load'));
    image.src = src;
  });
  imageCache.set(src, promise);
  promise.catch(() => imageCache.delete(src));
  return promise;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focus: 'center' | 'top' = 'center',
): void {
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  if (!iw || !ih) return;
  const targetRatio = dw / dh;
  const sourceRatio = iw / ih;
  let sw = iw;
  let sh = ih;
  let sx = 0;
  let sy = 0;
  if (sourceRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = focus === 'top' ? Math.min(ih - sh, ih * 0.04) : (ih - sh) / 2;
  }
  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawSquarePortrait(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  dx: number,
  dy: number,
  size: number,
): void {
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  if (!iw || !ih) return;
  const s = Math.min(iw, ih);
  const sx = (iw - s) / 2;
  const sy = Math.min(ih - s, ih * 0.035);
  ctx.drawImage(image, sx, sy, s, s, dx, dy, size, size);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  baseSize: number,
  weight: number,
  minSize = 9.5,
): { size: number; lines: string[] } {
  let size = baseSize;
  while (size >= minSize) {
    ctx.font = `${weight} ${size}px "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif`;
    const lines = wrapLines(ctx, text, maxWidth);
    const fitsWidth = lines.every((line) => ctx.measureText(line).width <= maxWidth + 0.5);
    if (lines.length <= maxLines && fitsWidth) return { size, lines };
    size -= 0.5;
  }
  ctx.font = `${weight} ${minSize}px "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif`;
  return { size: minSize, lines: wrapLines(ctx, text, maxWidth) };
}

export function drawPromotionIconOnCanvas(
  ctx: CanvasRenderingContext2D,
  item: PromotionItem,
  x: number,
  y: number,
  size: number,
): void {
  const theme = RARITY_THEME[item.rarity] ?? RARITY_THEME.orange;
  const glyph = getPromotionGlyph(item.iconKey ?? 'orb');
  const scale = size / 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bgGradient = ctx.createLinearGradient(0, 0, 0, 40);
  bgGradient.addColorStop(0, theme.bgFrom);
  bgGradient.addColorStop(1, theme.bgTo);
  roundedRectPath(ctx, 1.2, 1.2, 37.6, 37.6, 9);
  ctx.fillStyle = bgGradient;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.beginPath();
  ctx.arc(20, 20, 14.5, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(8, 8);
  const glyphGradient = ctx.createLinearGradient(0, 0, 17, 24);
  glyphGradient.addColorStop(0, theme.glyphFrom);
  glyphGradient.addColorStop(1, theme.glyphTo);

  for (const d of glyph.fill ?? []) {
    ctx.fillStyle = glyphGradient;
    ctx.fill(getPath2D(d), glyph.fillRule ?? 'nonzero');
  }
  for (const d of glyph.holes ?? []) {
    ctx.fillStyle = theme.bgTo;
    ctx.fill(getPath2D(d));
  }
  for (const d of glyph.solid ?? []) {
    ctx.strokeStyle = glyphGradient;
    ctx.lineWidth = glyph.solidWidth ?? 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(getPath2D(d));
  }
  for (const d of glyph.detail ?? []) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(getPath2D(d));
  }
  ctx.restore();
  ctx.restore();
}

export async function renderPromotionPosterToCanvas(
  canvas: HTMLCanvasElement,
  options: PromotionPosterOptions,
): Promise<void> {
  try {
    await document.fonts?.ready;
  } catch {
    // Font loading fallback is safe; canvas uses the local system font stack.
  }

  let image: HTMLImageElement | null = null;
  try {
    image = await loadImage(options.heroImageUrl);
  } catch {
    image = null;
  }

  const itemImages = new Map<string, HTMLImageElement>();
  await Promise.all(
    options.rows
      .filter((row) => Boolean(row.item.image))
      .map(async (row) => {
        const imagePath = row.item.image;
        if (!imagePath) return;
        const src = assetUrl(imagePath);
        if (!src) return;
        try {
          const loaded = await loadImage(src);
          itemImages.set(imagePath, loaded);
        } catch {
          // Missing item artwork falls back to the vector glyph if present.
        }
      }),
  );

  const rows = options.rows;
  const hasNames = rows.some((row) => Boolean(row.item.name));
  const cardH = hasNames ? 92 : 68;
  const gapY = 12;
  const gridStartY = 344;
  const rowCount = Math.max(1, Math.ceil(rows.length / 3));
  const contentBottom = gridStartY + rowCount * cardH + (rowCount - 1) * gapY;
  const posterHeight = Math.max(POSTER_HEIGHT, contentBottom + 76);

  const scale = POSTER_EXPORT_SCALE;
  canvas.width = POSTER_WIDTH * scale;
  canvas.height = posterHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.textBaseline = 'alphabetic';

  // Dark-slate base gradient.
  const base = ctx.createLinearGradient(0, 0, 0, posterHeight);
  base.addColorStop(0, '#1C2E39');
  base.addColorStop(0.36, '#142026');
  base.addColorStop(1, '#0B1318');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, POSTER_WIDTH, posterHeight);

  // Subtle atmospheric hero artwork across the top.
  if (image) {
    ctx.save();
    ctx.globalAlpha = 0.2;
    drawCoverImage(ctx, image, 0, 0, POSTER_WIDTH, 430, 'top');
    ctx.restore();
  }
  const topFade = ctx.createLinearGradient(0, 0, 0, 470);
  topFade.addColorStop(0, 'rgba(20, 32, 38, 0.42)');
  topFade.addColorStop(0.55, 'rgba(20, 32, 38, 0.72)');
  topFade.addColorStop(1, '#142026');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, POSTER_WIDTH, 470);

  // Warm rim glow behind the portrait.
  const glow = ctx.createRadialGradient(450, 112, 10, 450, 112, 330);
  glow.addColorStop(0, 'rgba(230, 179, 74, 0.22)');
  glow.addColorStop(0.55, 'rgba(230, 179, 74, 0.06)');
  glow.addColorStop(1, 'rgba(230, 179, 74, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, POSTER_WIDTH, 520);

  // Gold-framed circular portrait.
  const portraitCx = 450;
  const portraitCy = 112;
  const portraitR = 70;
  ctx.save();
  ctx.beginPath();
  ctx.arc(portraitCx, portraitCy, portraitR + 8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(230, 179, 74, 0.13)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(portraitCx, portraitCy, portraitR + 5, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#E6B34A';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(portraitCx, portraitCy, portraitR + 1, 0, Math.PI * 2);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(255, 241, 204, 0.6)';
  ctx.stroke();
  if (image) {
    ctx.beginPath();
    ctx.arc(portraitCx, portraitCy, portraitR, 0, Math.PI * 2);
    ctx.clip();
    drawSquarePortrait(ctx, image, portraitCx - portraitR, portraitCy - portraitR, portraitR * 2);
  } else {
    ctx.beginPath();
    ctx.arc(portraitCx, portraitCy, portraitR, 0, Math.PI * 2);
    ctx.fillStyle = '#243842';
    ctx.fill();
  }
  ctx.restore();

  const fontFamily = '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAF6EE';
  ctx.font = `800 38px ${fontFamily}`;
  const heroNameSize = Math.min(38, 38 * Math.min(1, 780 / Math.max(1, ctx.measureText(options.heroName).width)));
  ctx.font = `800 ${heroNameSize}px ${fontFamily}`;
  ctx.fillText(options.heroName, 450, 232);

  ctx.fillStyle = '#B7C8CF';
  ctx.font = `500 15.5px ${fontFamily}`;
  ctx.fillText(options.subtitle, 450, 262);

  ctx.fillStyle = '#E6B34A';
  const headingFontBase = 27;
  ctx.font = `800 ${headingFontBase}px ${fontFamily}`;
  const headingWidth = ctx.measureText(options.heading).width;
  const headingSize = headingWidth > 820 ? Math.max(18, (headingFontBase * 820) / headingWidth) : headingFontBase;
  ctx.font = `800 ${headingSize}px ${fontFamily}`;
  ctx.fillText(options.heading, 450, 316);

  // Ranked 3-column material grid.
  const marginX = 38;
  const gapX = 12;
  const cardW = (POSTER_WIDTH - marginX * 2 - gapX * 2) / 3;

  rows.forEach((row, index) => {
    const col = index % 3;
    const rowIndex = Math.floor(index / 3);
    const x = marginX + col * (cardW + gapX);
    const y = gridStartY + rowIndex * (cardH + gapY);
    const rarityTheme = RARITY_THEME[row.item.rarity] ?? RARITY_THEME.orange;

    roundedRectPath(ctx, x, y, cardW, cardH, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(212, 190, 142, 0.18)';
    ctx.stroke();

    // Item artwork with rarity-colored border: real cropped game icon when
    // available, vector glyph otherwise.
    const iconSize = hasNames ? 44 : 46;
    const iconOuter = iconSize + 4;
    const iconX = x + 12;
    const iconY = y + (cardH - iconSize) / 2;
    roundedRectPath(ctx, iconX - 2, iconY - 2, iconOuter, iconOuter, 10);
    ctx.fillStyle = rarityTheme.border;
    ctx.fill();

    const loadedItemImage = row.item.image ? itemImages.get(row.item.image) : null;
    if (loadedItemImage) {
      ctx.save();
      roundedRectPath(ctx, iconX, iconY, iconSize, iconSize, 8);
      ctx.clip();
      ctx.drawImage(loadedItemImage, iconX, iconY, iconSize, iconSize);
      ctx.restore();
    } else if (row.item.iconKey) {
      drawPromotionIconOnCanvas(ctx, row.item, iconX, iconY, iconSize);
    }

    if (row.item.name) {
      // Item name (fits up to 2 lines, never clipped).
      const textX = iconX + iconOuter + 12;
      const maxTextWidth = cardW - (textX - x) - 76;
      const fitted = fitWrappedText(ctx, row.item.name, maxTextWidth, 2, 13.5, 700, 9.5);
      ctx.fillStyle = '#F2F5F6';
      ctx.textAlign = 'left';
      ctx.font = `700 ${fitted.size}px ${fontFamily}`;
      if (fitted.lines.length <= 1) {
        ctx.fillText(
          fitted.lines[0] ?? row.item.name,
          textX,
          y + cardH / 2 + fitted.size * 0.35,
        );
      } else {
        const lineHeight = fitted.size + 3;
        const firstBaseline = y + cardH / 2 - lineHeight / 2 + fitted.size * 0.2;
        fitted.lines.slice(0, 2).forEach((line, lineIndex) => {
          ctx.fillText(line, textX, firstBaseline + lineIndex * lineHeight);
        });
      }
    }

    // Warm orange quantity badge.
    const qtyText = `\u00D7${row.count}`;
    const qtyFontSize = hasNames ? 14 : 18;
    const qtyPadX = hasNames ? 9 : 11;
    const qtyBadgeH = hasNames ? 26 : 30;
    ctx.font = `800 ${qtyFontSize}px ${fontFamily}`;
    const qtyBadgeW = Math.max(hasNames ? 44 : 52, ctx.measureText(qtyText).width + qtyPadX * 2);
    const qtyBadgeX = x + cardW - 12 - qtyBadgeW;
    const qtyBadgeY = y + (cardH - qtyBadgeH) / 2;
    roundedRectPath(ctx, qtyBadgeX, qtyBadgeY, qtyBadgeW, qtyBadgeH, qtyBadgeH / 2);
    ctx.fillStyle = 'rgba(242, 162, 75, 0.12)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(242, 162, 75, 0.38)';
    ctx.stroke();
    ctx.fillStyle = '#F2A24B';
    ctx.textAlign = 'right';
    ctx.fillText(qtyText, qtyBadgeX + qtyBadgeW - qtyPadX, qtyBadgeY + qtyBadgeH / 2 + qtyFontSize * 0.34);
  });

  // Footer watermark.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(marginX, posterHeight - 58);
  ctx.lineTo(POSTER_WIDTH - marginX, posterHeight - 58);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8FA4AE';
  ctx.font = `600 13.5px ${fontFamily}`;
  ctx.fillText('crystal-legends-wiki', marginX, posterHeight - 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6F858F';
  ctx.font = `500 13px ${fontFamily}`;
  ctx.fillText(options.heroName, POSTER_WIDTH - marginX, posterHeight - 28);
}

export async function exportPromotionPosterPng(
  options: PromotionPosterOptions,
): Promise<{ filename: string; width: number; height: number }> {
  const filename = options.filename?.trim() || POSTER_FILENAME;
  const canvas = document.createElement('canvas');
  await renderPromotionPosterToCanvas(canvas, options);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  if (!blob) throw new Error('PNG encoding failed');
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return {
    filename,
    width: canvas.width,
    height: canvas.height,
  };
}
