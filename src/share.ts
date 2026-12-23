import { $, plural } from './dom';
import { symbolOf, symbolSvg } from './symbols';
import { WORLDS, worldOf } from './worlds';

export interface ShareCard { level: number; moves: number; stars: number; pictures: number[]; text: string; link: string }

const STAR = new Path2D('M12 1.5l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18.2l-6.6 3.7 1.4-7.4L1.3 9.3l7.5-.9z');
const loadPicture = (symbol: number) => new Promise<HTMLImageElement>((done, fail) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = fail;
  img.src = `data:image/svg+xml,${encodeURIComponent(symbolSvg(symbol).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" '))}`;
});

/** Draws a square picture to send to friends. */
async function drawCard(c: ShareCard): Promise<Blob> {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const { back, ground } = WORLDS[worldOf(c.level)];
  const font = (px: number) => { g.font = `800 ${px}px "Baloo 2", sans-serif`; };
  await document.fonts.load('800 90px "Baloo 2"').catch(() => {});

  for (let i = 0; i < 36; i++) { // sunburst in the world's colours
    g.fillStyle = back[i % 2];
    g.beginPath();
    g.moveTo(540, 380);
    g.arc(540, 380, 1200, (i * Math.PI) / 18, ((i + 1.03) * Math.PI) / 18);
    g.fill();
  }
  g.fillStyle = ground;
  g.fillRect(0, 610, size, 470);

  const pictures = await Promise.all(c.pictures.slice(0, 3).map(loadPicture));
  [0, 2, 1].forEach((n) => { // the middle card goes on top
    const img = pictures[n];
    if (!img) return;
    g.save();
    g.translate(540 + (n - 1) * 245, n === 1 ? 335 : 370);
    g.rotate((n - 1) * 0.2);
    g.fillStyle = symbolOf(c.pictures[n]).bg;
    g.strokeStyle = '#fff';
    g.lineWidth = 14;
    g.beginPath();
    g.roundRect(-140, -175, 280, 350, 32);
    g.fill();
    g.stroke();
    g.drawImage(img, -105, -105, 210, 210);
    g.restore();
  });

  for (let n = 0; n < 3; n++) {
    g.save();
    g.translate(540 + (n - 1) * 130 - 54, 640);
    g.scale(4.5, 4.5);
    g.fillStyle = n < c.stars ? '#ffc21a' : '#ffffff40';
    g.fill(STAR);
    g.restore();
  }
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  font(92); g.fillText(`Level ${c.level} in ${plural(c.moves, 'move')}`, 540, 850, 980);
  font(60); g.fillText('Can you beat it?', 540, 935);
  font(44); g.fillText('Memory Quest', 540, 1022);
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
}

let current: { message: string; file: File | null } = { message: '', file: null };
let pictureUrl = '';

export async function openShare(c: ShareCard): Promise<void> {
  current = { message: c.link ? `${c.text} ${c.link}` : c.text, file: null };
  $('share-text').textContent = current.message;
  $('share-note').textContent = '';
  $('share-send').hidden = !navigator.share;
  const img = $<HTMLImageElement>('share-picture');
  img.removeAttribute('src');
  img.alt = `Picture: level ${c.level} in ${plural(c.moves, 'move')}, ${plural(c.stars, 'star')}`;
  $<HTMLDialogElement>('share').showModal();
  try {
    const blob = await drawCard(c);
    URL.revokeObjectURL(pictureUrl);
    pictureUrl = URL.createObjectURL(blob);
    img.src = pictureUrl;
    current.file = new File([blob], 'memory-quest.png', { type: 'image/png' });
  } catch { img.alt = ''; /* the message still works without a picture */ }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(current.message);
    $('share-note').textContent = 'Copied. Paste it in a chat with your friend.';
  } catch {
    getSelection()?.selectAllChildren($('share-text'));
    $('share-note').textContent = 'Press and hold the message to copy it.';
  }
}

$('share-copy').addEventListener('click', copy);
$('share-close').addEventListener('click', () => $<HTMLDialogElement>('share').close());
$('share-send').addEventListener('click', async () => {
  const { message, file } = current;
  try {
    await navigator.share(file && navigator.canShare?.({ files: [file] }) ? { text: message, files: [file] } : { text: message });
  } catch (e) {
    if ((e as Error).name === 'AbortError') return; // the player closed the share menu
    $('share-send').hidden = true;
    await copy();
  }
});
