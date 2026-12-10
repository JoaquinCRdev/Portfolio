export default function JourneyIcon(props) {
  return (
    <svg
      className="journey-icon"
      viewBox="0 0 24 48"
      width="1em"
      height="2em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 10v28" />
      <circle cx="12" cy="6" r="4" fill="#08060e" />
      <circle cx="12" cy="24" r="4" fill="#08060e" />
      <circle cx="12" cy="42" r="4" fill="#08060e" />
    </svg>
  );
}