import type { CSSProperties } from 'react';
import { BookIcon, ChatBubbleIcon, SparkIcon, StarIcon } from '../common/icons';
import type { SlideSelection } from '../../hooks/useSlideSelection';

interface SlideSelectionToolbarProps {
  selection: SlideSelection;
  /** Fire a scoped question about the selection into the raise-a-hand chat. */
  onAsk: (message: string) => void;
}

interface SelectionAction {
  id: string;
  label: string;
  Icon: (props: { size?: number }) => JSX.Element;
  /** Turn the selected text into the message sent to Maestro. */
  build: (text: string) => string;
}

/**
 * Quick actions offered over a slide selection. Each phrases the highlighted
 * text as a natural question so it reads well as the student's chat turn and
 * lands grounded in the current slide.
 */
const ACTIONS: SelectionAction[] = [
  {
    id: 'eli5',
    label: "Explain like I'm 5",
    Icon: SparkIcon,
    build: (t) => `Explain this like I'm 5: "${t}"`,
  },
  {
    id: 'example',
    label: 'Give an example',
    Icon: BookIcon,
    build: (t) => `Give me a concrete example of this: "${t}"`,
  },
  {
    id: 'explain',
    label: 'Explain this',
    Icon: ChatBubbleIcon,
    build: (t) => `Can you explain this in more detail: "${t}"`,
  },
  {
    id: 'why',
    label: 'Why it matters',
    Icon: StarIcon,
    build: (t) => `Why does this matter: "${t}"`,
  },
];

/**
 * A floating toolbar that appears over highlighted slide text (Presentation
 * Mode). Picking an action sends a grounded question about the selection to the
 * raise-a-hand chat. It's placed above the selection, or below when there's no
 * room. Buttons use `onMouseDown` + `preventDefault` so taking focus never
 * collapses the selection before the action reads its text.
 */
export function SlideSelectionToolbar({ selection, onAsk }: SlideSelectionToolbarProps) {
  const placeBelow = selection.top < 96;
  const style: CSSProperties = {
    left: selection.centerX,
    top: placeBelow ? selection.bottom + 10 : selection.top - 10,
  };

  return (
    <div
      className={`sel-toolbar${placeBelow ? ' sel-toolbar--below' : ''}`}
      style={style}
      role="toolbar"
      aria-label="Ask Maestro about the selected text"
    >
      {ACTIONS.map((a) => (
        <button
          type="button"
          key={a.id}
          className="sel-toolbar__btn"
          onMouseDown={(e) => {
            e.preventDefault();
            onAsk(a.build(selection.text));
          }}
        >
          <a.Icon size={14} />
          {a.label}
        </button>
      ))}
    </div>
  );
}
