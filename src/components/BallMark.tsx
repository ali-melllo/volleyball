export default function BallMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs><clipPath id="bm"><circle cx="24" cy="24" r="22" /></clipPath></defs>
      <circle cx="24" cy="24" r="22" fill="#ffd21f" />
      <g clipPath="url(#bm)" fill="none" stroke="#1f5fd1" strokeWidth="5" strokeLinecap="round">
        <path d="M2 16c12 4 24-2 34-16" /><path d="M46 18c-10 6-12 18-8 32" /><path d="M0 36c10-8 22-8 36 4" />
      </g>
      <circle cx="24" cy="24" r="22" fill="none" stroke="#0b3d91" strokeWidth="2" />
    </svg>
  );
}
