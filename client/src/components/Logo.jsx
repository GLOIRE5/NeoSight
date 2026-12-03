export default function Logo({ className = "h-8 w-8" }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#0f766e" />
      <path d="M8 24c4-7 9.5-11 16-11s12 4 16 11c-4 7-9.5 11-16 11S12 31 8 24z" fill="#fff" />
      <circle cx="24" cy="24" r="6.5" fill="#0f766e" />
      <circle cx="26.2" cy="21.8" r="2" fill="#fff" />
    </svg>
  );
}