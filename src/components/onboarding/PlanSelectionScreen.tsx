import { useState } from 'react';
import maestroIcon from '../../assets/maestro-icon.png';
import { useModel } from '../../hooks/useModel';
import { startProTrial, useProTrial } from '../../utils/proTrial';
import { ArrowRight, CheckIcon, XIcon } from '../common/icons';

const FREE_PERKS = [
  'A complete AI tutor, no account needed',
  'Works offline after one download',
  'Nothing you type leaves your computer',
];

const PRO_PERKS = [
  'A smarter tutor for tougher questions',
  'Practice drills on your phone, built from each lesson',
  'A personal summary after every lesson',
];

const PHASE_LABEL: Record<string, string> = {
  metadata: 'Preparing',
  download: 'Downloading weights',
  split: 'Unpacking',
  store: 'Saving to your device',
  load: 'Starting up',
};

interface PlanSelectionScreenProps {
  /** Advances to the program (roadmap), once the on-device tutor is ready. */
  onContinue: () => void;
}

/**
 * Shown once, right after onboarding: the moment a visitor becomes a
 * learner. Both plans still need the same on-device tutor to teach, so
 * "Start free" and the Pro trial share one real download (`useModel`) —
 * whichever card the student picks, the Free card's progress/ready state is
 * where they actually watch it happen and continue.
 */
export function PlanSelectionScreen({ onContinue }: PlanSelectionScreenProps) {
  const { status, progress, error, load } = useModel();
  const { isPro } = useProTrial();
  const [showTrialModal, setShowTrialModal] = useState(false);

  const pct =
    progress?.percent ??
    (progress?.totalBytes ? (progress.loadedBytes / progress.totalBytes) * 100 : null);
  const phaseLabel = progress ? (PHASE_LABEL[progress.phase] ?? 'Loading') : 'Loading';

  function confirmTrial() {
    startProTrial();
    setShowTrialModal(false);
    // Pro doesn't replace the on-device tutor — it still needs to download.
    void load();
  }

  return (
    <div className="plans">
      <header className="plans__header">
        <span className="plans__icon">
          <img src={maestroIcon} alt="" width={32} height={32} />
        </span>
        <h1 className="plans__title">Start free. Upgrade when you&rsquo;re ready.</h1>
        <p className="plans__sub">
          Every plan runs on the same private, on-device tutor — pick how much of the
          degree you want alongside it.
        </p>
      </header>

      <div className="plans__grid">
        <div className="plan-card">
          <div className="plan-card__head">
            <span className="plan-card__name">Free</span>
            <div className="plan-card__price">
              <span className="plan-card__amount">$0</span>
              <span className="plan-card__period">forever</span>
            </div>
          </div>
          <p className="plan-card__pitch">
            The Maestro tutor runs privately on your own device — no subscription needed
            to start learning.
          </p>
          <ul className="plan-card__perks">
            {FREE_PERKS.map((perk) => (
              <li key={perk}>
                <span className="plan-card__perk-check">
                  <CheckIcon size={12} />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          <div className="plan-card__action">
            {status === 'ready' ? (
              <>
                <div className="plan-card__status is-ready">
                  <span className="plan-card__status-dot" />
                  Maestro is ready · running on your device
                </div>
                <button
                  type="button"
                  className="plan-card__cta plan-card__cta--evergreen"
                  onClick={onContinue}
                >
                  Open the lesson path <ArrowRight size={15} />
                </button>
              </>
            ) : status === 'loading' ? (
              <div className="plan-card__progress">
                <div className="plan-card__progress-row">
                  <span>
                    {phaseLabel}
                    {pct != null ? `… ${Math.round(Math.min(100, pct))}%` : '…'}
                  </span>
                </div>
                <div className="plan-card__track">
                  <div
                    className="plan-card__fill"
                    style={{ width: `${Math.min(100, pct ?? 4)}%` }}
                  />
                </div>
              </div>
            ) : status === 'unsupported' ? (
              <p className="plan-card__note">
                WebGPU isn&rsquo;t available in this browser — try a recent desktop Chrome
                or Edge.
              </p>
            ) : status === 'error' ? (
              <>
                <p className="plan-card__note is-error">
                  {error ?? 'Something went wrong loading the tutor.'}
                </p>
                <button
                  type="button"
                  className="plan-card__cta plan-card__cta--evergreen"
                  onClick={() => void load()}
                >
                  Retry
                </button>
              </>
            ) : (
              <button
                type="button"
                className="plan-card__cta plan-card__cta--evergreen"
                onClick={() => void load()}
              >
                Start free
              </button>
            )}
          </div>
        </div>

        <div className="plan-card plan-card--pro">
          <span className="plan-card__flag">7 days free</span>
          <div className="plan-card__head">
            <span className="plan-card__name">Pro</span>
            <div className="plan-card__price">
              <span className="plan-card__amount">$19</span>
              <span className="plan-card__period">/month</span>
            </div>
          </div>
          <p className="plan-card__pitch">Everything in Free, plus the whole degree.</p>
          <ul className="plan-card__perks">
            {PRO_PERKS.map((perk) => (
              <li key={perk}>
                <span className="plan-card__perk-check">
                  <CheckIcon size={12} />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          <div className="plan-card__action">
            {isPro ? (
              <div className="plan-card__status is-ready">
                <span className="plan-card__status-dot" />
                You&rsquo;re Pro · everything unlocked
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="plan-card__cta plan-card__cta--dark"
                  onClick={() => setShowTrialModal(true)}
                >
                  Try Pro free for 7 days
                </button>
                <p className="plan-card__footnote">
                  Cancel anytime — you keep your notes and progress.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {showTrialModal && (
        <div className="modal-center">
          <div className="modal-card modal-card--wide" role="dialog" aria-modal="true">
            <button
              type="button"
              className="modal-card__close"
              onClick={() => setShowTrialModal(false)}
              aria-label="Close"
            >
              <XIcon size={14} />
            </button>
            <span className="pro-modal__badge">Maestro Pro</span>
            <h2 className="modal-card__title">Try Pro free for 7 days</h2>
            <p className="modal-card__body">
              Everything in Free, plus the whole degree — unlimited tutoring, phone
              drills, and a summary after every lesson.
            </p>
            <ul className="pro-modal__perks">
              {PRO_PERKS.map((perk) => (
                <li key={perk}>
                  <span className="pro-modal__perk-check">
                    <CheckIcon size={12} />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
            <p className="pro-modal__terms">
              Cancel anytime — you keep your notes and progress.
            </p>
            <button type="button" className="modal-card__cta" onClick={confirmTrial}>
              Start my free trial
            </button>
            <button
              type="button"
              className="modal-card__ghost"
              onClick={() => setShowTrialModal(false)}
            >
              Not now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
