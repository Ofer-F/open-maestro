import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Lesson } from '../../types/curriculum';
import { XIcon } from '../common/icons';
import { useModel } from '../../hooks/useModel';
import {
  buildPracticeUrl,
  DRILL_KINDS,
  generateDrill,
  type DrillKind,
  type PracticeDrill,
} from '../../utils/practiceDrill';
import { createLogger } from '../../utils/logger';

const log = createLogger('practice');

interface PracticeMobileModalProps {
  lesson: Lesson;
  onClose: () => void;
}

type Phase = 'gate' | 'options' | 'generating' | 'ready' | 'empty';

/**
 * Pro feature: practice on mobile. The student picks which game types to
 * include, then we generate those grounded games from this lesson on-device,
 * pack them into a URL, and render a QR they scan to play on their phone —
 * self-contained (no backend, no companion app), so it holds up as a live demo
 * without leaving the app's local-first model.
 */
export function PracticeMobileModal({ lesson, onClose }: PracticeMobileModalProps) {
  const { status } = useModel();
  const [phase, setPhase] = useState<Phase>(status === 'ready' ? 'options' : 'gate');
  const [selectedKinds, setSelectedKinds] = useState<DrillKind[]>(
    DRILL_KINDS.map((k) => k.kind),
  );
  const [drill, setDrill] = useState<PracticeDrill | null>(null);
  const [url, setUrl] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Once the model finishes loading, move off the gate into the picker.
  useEffect(() => {
    if (status === 'ready') setPhase((p) => (p === 'gate' ? 'options' : p));
    else setPhase((p) => (p === 'options' ? 'gate' : p));
  }, [status]);

  function toggleKind(kind: DrillKind) {
    setSelectedKinds((cur) =>
      cur.includes(kind) ? cur.filter((k) => k !== kind) : [...cur, kind],
    );
  }

  function build() {
    if (status !== 'ready' || selectedKinds.length === 0) return;
    setPhase('generating');
    void (async () => {
      const built = await generateDrill(lesson, { kinds: selectedKinds });
      if (built.items.length === 0) {
        setPhase('empty');
        return;
      }
      setDrill(built);
      setUrl(buildPracticeUrl(built));
      setPhase('ready');
    })();
  }

  // Paint the QR once we have a URL and the canvas is mounted.
  useEffect(() => {
    if (phase !== 'ready' || !url || !canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, url, { width: 180, margin: 1 }, (err) => {
      if (err) log.error('qr: render failed', err);
    });
  }, [phase, url]);

  return (
    <div className="modal-center">
      <div className="modal-card" role="dialog" aria-modal="true">
        <button
          type="button"
          className="modal-card__close"
          onClick={onClose}
          aria-label="Close"
        >
          <XIcon size={14} />
        </button>
        <span className="pro-modal__badge">Maestro Pro</span>
        <h2 className="modal-card__title">Practice on your phone</h2>

        {phase === 'gate' && (
          <p className="modal-card__body">
            Load the on-device tutor (banner on the lesson) and Maestro will build a
            quick drill from this lesson you can scan to your phone.
          </p>
        )}

        {phase === 'options' && (
          <>
            <p className="modal-card__body">
              Pick your games — Maestro builds them from this lesson, then hands you a
              QR to play on your phone.
            </p>
            <div className="game-picker">
              {DRILL_KINDS.map(({ kind, label }) => {
                const on = selectedKinds.includes(kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    className={`game-chip${on ? ' is-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleKind(kind)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="modal-card__cta"
              onClick={build}
              disabled={selectedKinds.length === 0}
            >
              Build my drill
            </button>
          </>
        )}

        {phase === 'generating' && (
          <>
            <p className="modal-card__body">Building your drill from this lesson…</p>
            <div className="qr-box qr-box--placeholder" aria-hidden="true">
              <span className="qr-spinner" />
            </div>
          </>
        )}

        {phase === 'empty' && (
          <>
            <p className="modal-card__body">
              Couldn&rsquo;t put together a drill just now — learn a bit more of this
              lesson on the board, then try again.
            </p>
            <button
              type="button"
              className="modal-card__cta"
              onClick={() => setPhase('options')}
            >
              Back to games
            </button>
          </>
        )}

        {phase === 'ready' && drill && (
          <>
            <p className="modal-card__body">
              Scan to play a {drill.items.length}-game drill from this lesson on your
              phone. No app needed — it works offline once it loads.
            </p>
            <div className="qr-box">
              <canvas ref={canvasRef} />
            </div>
            <a className="modal-card__ghost" href={url}>
              Or open it on this device
            </a>
            <button
              type="button"
              className="modal-card__ghost"
              onClick={() => setPhase('options')}
            >
              Build another
            </button>
          </>
        )}

        <button type="button" className="modal-card__ghost" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
