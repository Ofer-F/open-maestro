import { ChevronRight } from './icons';

export interface Crumb {
  label: string;
  onClick?: () => void;
  current?: boolean;
}

export function Breadcrumb({ segments }: { segments: Crumb[] }) {
  return (
    <nav className="breadcrumb">
      {segments.map((seg, i) => (
        <span className="breadcrumb__seg" key={i}>
          {i > 0 && (
            <span className="breadcrumb__sep">
              <ChevronRight />
            </span>
          )}
          <button
            type="button"
            className={`breadcrumb__link${seg.current ? ' is-current' : ''}`}
            onClick={seg.current ? undefined : seg.onClick}
          >
            {seg.label}
          </button>
        </span>
      ))}
    </nav>
  );
}
