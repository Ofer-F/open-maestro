import { CheckIcon, XIcon } from '../common/icons';

function formatTrialEnd(endsAt: number): string {
  return new Date(endsAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

const PERKS = [
  'Practice any lesson as a quick drill on your phone',
  'A personal summary of what’s working after every lesson',
  'Priority access to new Maestro Pro tools',
  'Cancel anytime, no questions asked',
];

interface ProOfferModalProps {
  trialEndsAt: number;
  onStart: () => void;
  onDismiss: () => void;
}

/** Step 1 of the Pro trial: the offer, shown after "Try Pro free" in the rail upsell. */
export function ProOfferModal({ trialEndsAt, onStart, onDismiss }: ProOfferModalProps) {
  return (
    <div className="modal-center">
      <div className="modal-card modal-card--wide" role="dialog" aria-modal="true">
        <button
          type="button"
          className="modal-card__close"
          onClick={onDismiss}
          aria-label="Close"
        >
          <XIcon size={14} />
        </button>
        <span className="pro-modal__badge">Maestro Pro</span>
        <h2 className="modal-card__title">Try Pro free for 7 days</h2>
        <p className="modal-card__body">
          Everything in Maestro, plus the tools that help you practice and reflect between
          lessons.
        </p>
        <ul className="pro-modal__perks">
          {PERKS.map((perk) => (
            <li key={perk}>
              <span className="pro-modal__perk-check">
                <CheckIcon size={12} />
              </span>
              {perk}
            </li>
          ))}
        </ul>
        <p className="pro-modal__terms">
          Free until {formatTrialEnd(trialEndsAt)} · then $19/mo · cancel anytime
        </p>
        <button type="button" className="modal-card__cta" onClick={onStart}>
          Start my free trial →
        </button>
        <button type="button" className="modal-card__ghost" onClick={onDismiss}>
          Not now
        </button>
      </div>
    </div>
  );
}

interface ProSuccessModalProps {
  trialEndsAt: number;
  ctaLabel: string;
  onOpenFeature: () => void;
  onDismiss: () => void;
}

/** Step 2 of the Pro trial: confirmation, then a deep link into whichever feature triggered the upsell. */
export function ProSuccessModal({
  trialEndsAt,
  ctaLabel,
  onOpenFeature,
  onDismiss,
}: ProSuccessModalProps) {
  return (
    <div className="modal-center">
      <div className="modal-card modal-card--wide" role="dialog" aria-modal="true">
        <span className="pro-modal__success-check">
          <CheckIcon size={26} />
        </span>
        <h2 className="modal-card__title">You&rsquo;re Pro.</h2>
        <p className="modal-card__body">
          Your trial runs through {formatTrialEnd(trialEndsAt)}. We&rsquo;ll let you know
          before it ends — no surprise charges.
        </p>
        <button type="button" className="modal-card__cta" onClick={onOpenFeature}>
          {ctaLabel}
        </button>
        <button type="button" className="modal-card__ghost" onClick={onDismiss}>
          Back to the lesson
        </button>
      </div>
    </div>
  );
}
