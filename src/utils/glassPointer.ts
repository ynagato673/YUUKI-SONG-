import React from 'react';

let pendingFrame = 0;

export function handleGlassPointerMove(e: React.PointerEvent<HTMLElement>): void {
  if (e.pointerType === 'touch' || e.buttons !== 0) return;

  const target = e.target as HTMLElement | null;
  if (target && target.closest('input, button, [role="slider"]')) {
    return;
  }

  const el = e.currentTarget;
  const clientX = e.clientX;
  const clientY = e.clientY;

  if (pendingFrame) cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--gx', `${x.toFixed(1)}%`);
    el.style.setProperty('--gy', `${y.toFixed(1)}%`);
  });
}

export function handleGlassPointerLeave(e: React.PointerEvent<HTMLElement>): void {
  if (pendingFrame) {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
  }
  e.currentTarget.style.setProperty('--gx', '24%');
  e.currentTarget.style.setProperty('--gy', '8%');
}
