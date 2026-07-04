interface IconProps {
  size?: number;
}

export function ChevronRight({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function HomeIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 11l9-8 9 8" />
      <path d="M5 10v10h14V10" />
    </svg>
  );
}

export function ArrowRight({ size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function BookIcon({ size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 6c-1.8-1.2-4-1.5-6-1.5v12c2 0 4.2.3 6 1.5 1.8-1.2 4-1.5 6-1.5v-12c-2 0-4.2.3-6 1.5z"
        fill="currentColor"
        opacity=".22"
      />
      <path
        d="M12 6v12M3 4.5C5 4.5 7.2 4.8 9 6M3 4.5v12C5 16.5 7.2 16.8 9 18M21 4.5C19 4.5 16.8 4.8 15 6M21 4.5v12c-2 0-4.2.3-6 1.5"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PointerIcon({ size = 13 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="m4 4 7.07 17 2.51-7.39L21 11.07Z" />
    </svg>
  );
}

export function SparkIcon({ size = 13 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6z" />
    </svg>
  );
}

export function PlayIcon({ size = 10 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 4l14 8-14 8V4z" />
    </svg>
  );
}

export function CheckIcon({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12l5 5L19 7" />
    </svg>
  );
}

export function LockIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function LayersIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 13l9 5 9-5" />
    </svg>
  );
}

export function CapIcon({ size = 26 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <circle cx="12" cy="8" r="5" />
      <path d="M9 12.5L7.5 21 12 18.5 16.5 21 15 12.5" />
    </svg>
  );
}

export function SendIcon({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M13 2L4 14h6l-1 8 9-12h-6z" />
    </svg>
  );
}

export function ArrowUp({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function MicIcon({ size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

/** The Maestro brand mark: a shield with a diamond of checkerboard squares cut out of it. */
export function MaestroGlyph({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" fill="none">
      <path
        fill="currentColor"
        d="M36.0024 12C36.9114 12.0178 37.8185 12.232 38.6567 12.6387L54.6196 20.8623C56.0737 21.469 57.02 22.8917 57.02 24.4678V36.0732C57.02 41.5463 54.8038 47.0497 51.0854 50.4814C51.0447 50.521 41.268 59.9996 36.0005 60C30.722 60 20.9146 50.4814 20.9146 50.4814C17.1963 47.0497 14.98 41.5463 14.98 36.0732V24.4678C14.98 22.8917 15.9263 21.4708 17.3804 20.8623L33.3472 12.6387C34.1856 12.2319 35.0915 12.0177 36.0024 12ZM33.4458 42.0332C33.3633 42.0332 33.2867 42.0585 33.2231 42.1016C33.1176 42.1732 33.0475 42.2939 33.0474 42.4307V47.54C33.0474 47.5952 33.0593 47.6476 33.0796 47.6953C33.0897 47.7189 33.1015 47.7417 33.1157 47.7627C33.1443 47.805 33.1809 47.8415 33.2231 47.8701C33.2442 47.8843 33.2669 47.8962 33.2905 47.9062C33.3383 47.9265 33.3907 47.9375 33.4458 47.9375H38.5542C38.6914 47.9375 38.8127 47.8684 38.8843 47.7627C38.9274 47.6991 38.9526 47.6224 38.9526 47.54V42.4316C38.9526 42.2946 38.8826 42.1732 38.7769 42.1016C38.7133 42.0586 38.6366 42.0332 38.5542 42.0332H33.4458ZM27.4263 36.0137C27.207 36.0137 27.0279 36.1919 27.0278 36.4111V41.5195C27.0278 41.602 27.053 41.6795 27.0962 41.7432C27.1677 41.8489 27.289 41.9179 27.4263 41.918H32.5347C32.727 41.918 32.8882 41.782 32.9253 41.6006C32.9306 41.5748 32.9331 41.5479 32.9331 41.5205V36.4121C32.9331 36.2201 32.796 36.0586 32.6147 36.0215L32.5347 36.0137H27.4263ZM39.478 36.0137C39.2587 36.0137 39.0797 36.1919 39.0796 36.4111V41.5195C39.0796 41.7389 39.2587 41.918 39.478 41.918H44.5884C44.8081 41.9179 44.9858 41.7402 44.9858 41.5205V36.4121C44.9858 36.1923 44.8081 36.0137 44.5884 36.0137H39.478ZM21.4438 30.0039C21.389 30.0039 21.3362 30.0149 21.2886 30.0352C21.1934 30.0754 21.1169 30.1519 21.0767 30.2471C21.0564 30.2947 21.0454 30.3474 21.0454 30.4023V35.5107C21.0454 35.6204 21.0905 35.7199 21.1626 35.792C21.1986 35.828 21.241 35.8578 21.2886 35.8779C21.3362 35.8981 21.389 35.9092 21.4438 35.9092H26.5522C26.5797 35.9092 26.6065 35.9057 26.6323 35.9004C26.71 35.8844 26.7794 35.8461 26.8335 35.792C26.8695 35.756 26.8993 35.7136 26.9194 35.666C26.9396 35.6184 26.9507 35.5656 26.9507 35.5107V30.4023C26.9507 30.3474 26.9397 30.2947 26.9194 30.2471C26.8792 30.1519 26.8027 30.0755 26.7075 30.0352C26.6599 30.0149 26.6072 30.0039 26.5522 30.0039H21.4438ZM33.4458 30.0039C33.3908 30.0039 33.3382 30.015 33.2905 30.0352C33.1479 30.0958 33.0474 30.238 33.0474 30.4023V35.5107C33.0474 35.593 33.0727 35.6699 33.1157 35.7334C33.1443 35.7757 33.1809 35.8122 33.2231 35.8408C33.2443 35.8551 33.2668 35.8678 33.2905 35.8779C33.3382 35.8981 33.3908 35.9092 33.4458 35.9092H38.5542C38.5819 35.9092 38.6092 35.9058 38.6353 35.9004C38.6868 35.8898 38.7347 35.8693 38.7769 35.8408C38.8827 35.7692 38.9526 35.6478 38.9526 35.5107V30.4023C38.9526 30.3474 38.9416 30.2947 38.9214 30.2471C38.8711 30.1282 38.7646 30.0383 38.6353 30.0117C38.6092 30.0063 38.5818 30.0039 38.5542 30.0039H33.4458ZM45.4624 30.0039C45.4075 30.0039 45.3548 30.0149 45.3071 30.0352C45.2119 30.0754 45.1355 30.1519 45.0952 30.2471C45.075 30.2947 45.064 30.3474 45.064 30.4023V35.5107C45.064 35.6204 45.1091 35.7199 45.1812 35.792C45.2172 35.828 45.2595 35.8578 45.3071 35.8779C45.3548 35.8982 45.4075 35.9092 45.4624 35.9092H50.5708C50.5982 35.9092 50.625 35.9057 50.6509 35.9004C50.7285 35.8844 50.798 35.8461 50.8521 35.792C50.888 35.756 50.9178 35.7136 50.938 35.666C50.9582 35.6184 50.9692 35.5656 50.9692 35.5107V30.4023C50.9692 30.3474 50.9582 30.2947 50.938 30.2471C50.8977 30.1519 50.8213 30.0755 50.7261 30.0352C50.6784 30.0149 50.6257 30.0039 50.5708 30.0039H45.4624ZM27.3462 24.0078C27.3202 24.0131 27.2949 24.0211 27.271 24.0312C27.2005 24.0612 27.1409 24.1113 27.0981 24.1738C27.0542 24.2378 27.0278 24.3151 27.0278 24.3984V29.5068C27.0278 29.7262 27.2069 29.9053 27.4263 29.9053H32.5347C32.6992 29.9053 32.8413 29.8049 32.9019 29.6621C32.9221 29.6144 32.9331 29.5619 32.9331 29.5068V24.3984C32.9331 24.2336 32.8328 24.0917 32.6899 24.0312C32.6423 24.011 32.5895 24 32.5347 24H27.4263C27.3989 24 27.372 24.0025 27.3462 24.0078ZM39.4634 24.001C39.4137 24.003 39.3661 24.0127 39.3228 24.0312C39.1801 24.0918 39.0796 24.234 39.0796 24.3984V29.5068C39.0796 29.7262 39.2587 29.9053 39.478 29.9053H44.5864C44.6421 29.9053 44.6955 29.8938 44.7437 29.873C44.8862 29.8125 44.9858 29.6714 44.9858 29.5068V24.3984C44.9858 24.1787 44.8081 24.0001 44.5884 24H39.478C39.4732 24 39.4682 24.0008 39.4634 24.001Z"
      />
    </svg>
  );
}

export function ChevronDown({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** A raised hand — the "Raise a hand" affordance in Presentation Mode. */
export function HandIcon({ size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M11 10.5V4a1.5 1.5 0 0 1 3 0v7" />
      <path d="M14 10.5V6a1.5 1.5 0 0 1 3 0v7" />
      <path d="M8 11V9a1.5 1.5 0 0 0-3 0v4.5c0 3.6 2.4 6.5 6 6.5h1.5c3 0 4.5-2 4.5-5V8" />
    </svg>
  );
}

export function ChevronLeft({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

export function TrendUpIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 15l5-5 3 3 7-7" />
      <path d="M15 6h6v6" />
    </svg>
  );
}

export function RefreshIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 5v5h5" />
      <path d="M20 19v-5h-5" />
      <path d="M18 9a7 7 0 0 0-12-2L4 10M6 15a7 7 0 0 0 12 2l2-3" />
    </svg>
  );
}

export function BriefcaseIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
    </svg>
  );
}

export function CodeIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" />
    </svg>
  );
}

export function BrainIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5.5A3 3 0 0 0 6.5 7 3 3 0 0 0 5 12a3 3 0 0 0 1.5 5A3 3 0 0 0 12 18.5z" />
      <path d="M12 5.5A3 3 0 0 1 17.5 7 3 3 0 0 1 19 12a3 3 0 0 1-1.5 5A3 3 0 0 1 12 18.5z" />
    </svg>
  );
}

export function BarChartIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 20V10M12 20V4M18 20v-7" />
    </svg>
  );
}

export function ClockIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </svg>
  );
}

export function BoltIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M13 2L4 14h6l-1 8 9-12h-6z" />
    </svg>
  );
}

export function SunriseIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v3M4.5 10.5L6 12M19.5 10.5L18 12M3 18h18M8 18a4 4 0 0 1 8 0" />
    </svg>
  );
}

export function SunIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" />
    </svg>
  );
}

export function SunsetIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 9V3M4.5 10.5L6 12M19.5 10.5L18 12M3 18h18M8 18a4 4 0 0 1 8 0M8 5l4 4 4-4" />
    </svg>
  );
}

export function MoonIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z" />
    </svg>
  );
}

export function StarIcon({ size = 13 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z" />
    </svg>
  );
}

export function GlobeIcon({ size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 3.8 5.7 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.7-3.8-9S9.5 5.5 12 3z" />
    </svg>
  );
}

export function ShieldCheckIcon({ size = 18 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l7 2.4v5.6c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V5.4L12 3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export function BookmarkIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export function PhoneIcon({ size = 17 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 18h.01" />
    </svg>
  );
}

export function PencilIcon({ size = 13 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  );
}

export function MarkerIcon({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 11-6 6v3h9l3-3" />
      <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
    </svg>
  );
}

export function FileTextIcon({ size = 17 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
    </svg>
  );
}

export function ChatBubbleIcon({ size = 24 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" />
    </svg>
  );
}

export function XIcon({ size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export function TableIcon({ size = 17 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 4v16" />
    </svg>
  );
}

export function TrashIcon({ size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6M10 11v6M14 11v6" />
    </svg>
  );
}

export function UserIcon({ size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

/** The standard multi-color "G" mark — decorative only (see `PlanSelectionScreen`-style demo CTAs; this app has no real OAuth). */
export function GoogleIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

/** Decorative only — see `GoogleIcon`. */
export function AppleIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 384 512" fill="currentColor">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76-19.7C63.3 141 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

export function CalendarIcon({ size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" />
    </svg>
  );
}

export function LogOutIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}
