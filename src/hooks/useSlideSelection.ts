import { useEffect, useState, type RefObject } from 'react';

/** A live text selection inside the slide, with viewport coords for a popover. */
export interface SlideSelection {
  text: string;
  /** Horizontal center of the selection (viewport px) — the popover anchor. */
  centerX: number;
  /** Top / bottom edges of the selection rect (viewport px). */
  top: number;
  bottom: number;
}

/**
 * Track the student's text selection *within* a slide container so we can offer
 * quick "ask Maestro about this" actions over it (Presentation Mode). We read
 * the selection on mouse/keyboard release (deferred a tick so the browser has
 * finalized it), ignore anything outside `ref`, and clear on scroll so a stale
 * fixed-position popover never lingers over the wrong spot. `enabled` lets the
 * caller opt out (e.g. on the quiz board) without breaking the Rules of Hooks.
 */
export function useSlideSelection(ref: RefObject<HTMLElement>, enabled = true) {
  const [selection, setSelection] = useState<SlideSelection | null>(null);

  useEffect(() => {
    if (!enabled) {
      setSelection(null);
      return;
    }

    function readSelection() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelection(null);
        return;
      }
      const text = sel.toString().trim();
      const container = ref.current;
      const range = sel.getRangeAt(0);
      if (
        text.length < 2 ||
        !container ||
        !container.contains(range.commonAncestorContainer)
      ) {
        setSelection(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      setSelection({
        text,
        centerX: rect.left + rect.width / 2,
        top: rect.top,
        bottom: rect.bottom,
      });
    }

    // Defer so the selection is settled before we measure it.
    const onRelease = () => window.setTimeout(readSelection, 0);
    const onScroll = () => setSelection(null);

    document.addEventListener('mouseup', onRelease);
    document.addEventListener('keyup', onRelease);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mouseup', onRelease);
      document.removeEventListener('keyup', onRelease);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [ref, enabled]);

  const clear = () => {
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  };

  return { selection, clear };
}
