import type {PointerEvent} from 'react';
import './workspace-glyphs.css';

const glyphs = '·0/1+3%2·:5>';
let glyphTile: string | undefined;

function getGlyphTile() {
  if (glyphTile) return glyphTile;
  const canvas = document.createElement('canvas');
  const columns = 32;
  const rows = 19;
  canvas.width = columns * 42;
  canvas.height = rows * 44;
  const context = canvas.getContext('2d');
  if (!context) return '';

  context.font = '20px ui-monospace, monospace';
  context.fillStyle = '#7396dc';
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = (column * 13 + row * 19 + column * row * 3) % 37;
      if (index < 29) context.fillText(glyphs[index % glyphs.length], column * 42 + 14, row * 44 + 28);
    }
  }
  glyphTile = `url("${canvas.toDataURL()}")`;
  return glyphTile;
}

export function WorkspaceGlyphs({className}: {className: string}) {
  return <div className={`workspace-glyphs ${className}`} aria-hidden="true"/>;
}

export function moveWorkspaceGlow(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  const {clientX, clientY, currentTarget, type} = event;
  const layers = currentTarget.querySelectorAll<HTMLElement>('.workspace-glyphs');
  for (const layer of layers) {
    const bounds = layer.getBoundingClientRect();
    const active = type !== 'pointerleave' && clientX >= bounds.left && clientX < bounds.right &&
      clientY >= bounds.top && clientY < bounds.bottom;
    layer.toggleAttribute('data-lit', active);
    if (!active) continue;
    if (!layer.style.backgroundImage) layer.style.backgroundImage = getGlyphTile();
    layer.style.setProperty('--glow-x', `${clientX - bounds.left}px`);
    layer.style.setProperty('--glow-y', `${clientY - bounds.top}px`);
  }
}
