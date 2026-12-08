import { useLayoutEffect } from 'react';

// Native modal focus/inertness, with its position anchored to the board.
export function useBoardDialog(active, dialog, board, focus) {
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!active) {
      if (modal.open) modal.close();
      return;
    }
    const frame = board.current;
    const align = () => {
      const { left, top, width, height } = frame.getBoundingClientRect();
      modal.style.setProperty('--frame-x', `${left + width / 2}px`);
      modal.style.setProperty('--frame-y', `${top + height / 2}px`);
      modal.style.setProperty('--frame-width', `${width}px`);
      modal.style.setProperty('--frame-height', `${height}px`);
    };
    align();
    if (!modal.open) {
      modal.showModal();
      focus.current?.focus({ preventScroll: true });
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(frame);
    window.addEventListener('resize', align);
    window.addEventListener('scroll', align, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', align);
      window.removeEventListener('scroll', align, true);
    };
  }, [active, dialog, board, focus]);
}
