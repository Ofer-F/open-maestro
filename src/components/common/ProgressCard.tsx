import type { ReactNode } from 'react';
import { MaestroGlyph } from './icons';

interface ProgressCardProps {
  eyebrow: string;
  title: string;
  /** 0–100. Clamped, so a caller can pass a raw fraction without worrying about overflow. */
  percent: number;
  meta: ReactNode;
  cta?: { label: string; onClick: () => void };
  /** Makes the whole card clickable (e.g. "return to the lesson path"). Ignored if `cta` is set. */
  onClick?: () => void;
}

/**
 * Shared progress anatomy: crest, eyebrow, title, a thin fill bar, and a meta
 * line — used for lesson progress (classroom rail). Semantic tokens only, so
 * it works in both themes regardless of which screen it's embedded in.
 */
export function ProgressCard({
  eyebrow,
  title,
  percent,
  meta,
  cta,
  onClick,
}: ProgressCardProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const clickable = !cta && !!onClick;
  const track = (
    <div
      className="progress-card__track"
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="progress-card__fill" style={{ width: `${clamped}%` }} />
    </div>
  );

  const content = (
    <>
      <span className="progress-card__crest">
        <MaestroGlyph size={16} />
      </span>
      <span className="progress-card__eyebrow">{eyebrow}</span>
      <h3 className="progress-card__title">{title}</h3>
      {track}
      <div className="progress-card__meta">{meta}</div>
      {cta && (
        <button type="button" className="progress-card__cta" onClick={cta.onClick}>
          {cta.label}
        </button>
      )}
    </>
  );

  if (clickable) {
    return (
      <button
        type="button"
        className="progress-card progress-card--clickable"
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  return <div className="progress-card">{content}</div>;
}
