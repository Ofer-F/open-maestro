import { ArrowRight } from '../common/icons';

/**
 * The freemium "Pro moment" (Phase 6.2/6.3). Shown in place of the tutor's
 * out-of-scope refusal: the on-device model stays grounded in the current
 * lesson (free), and going beyond it is framed as an upgrade rather than a
 * dead end. The CTA is intentionally inert for the MVP — Phase 6.4 (stretch)
 * wires it to a real cloud `provider` endpoint.
 */
export function UpsellCard() {
  return (
    <div className="upsell">
      <span className="upsell__badge">Maestro Pro</span>
      <p className="upsell__title">That's beyond this lesson — unlock it with Pro</p>
      <p className="upsell__body">
        Your on-device tutor stays laser-focused on the current lesson, grounded and free.
        Maestro Pro adds a more powerful cloud model that goes beyond the syllabus — ask
        anything, across every course.
      </p>
      <ul className="upsell__perks">
        <li>Ask anything, well beyond the current lesson</li>
        <li>A more powerful cloud "Professor" model</li>
        <li>Full access to every program</li>
      </ul>
      <button type="button" className="upsell__cta">
        Upgrade to Maestro Pro <ArrowRight />
      </button>
    </div>
  );
}
