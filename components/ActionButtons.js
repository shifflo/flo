"use client";

function Icon({ name, className = "h-[18px] w-[18px]" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    viewBox: "0 0 24 24",
    className,
  };
  switch (name) {
    case "like":
      return (
        <svg {...common}>
          <path d="M12 20s-7-4.6-9.5-9C1 8 2.5 4.5 6 4.5c2 0 3.2 1.2 4 2.5.8-1.3 2-2.5 4-2.5 3.5 0 5 3.5 3.5 6.5C19 15.4 12 20 12 20z" />
        </svg>
      );
    case "dislike":
      return (
        <svg {...common}>
          <path d="M5 4h2v10H5zM7 4h8.6c1 0 1.9.7 2 1.7l1 6c.2 1.2-.8 2.3-2 2.3H13l.8 3.2c.2.9-.5 1.8-1.4 1.8-.5 0-1-.3-1.3-.8L7 14" />
        </svg>
      );
    case "save":
      return (
        <svg {...common}>
          <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z" />
        </svg>
      );
    case "saved":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z" />
        </svg>
      );
    case "skip":
      return (
        <svg {...common}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "store":
      return (
        <svg {...common}>
          <path d="M7 17 17 7M9 7h8v8" />
        </svg>
      );
    default:
      return null;
  }
}

export function CircleButton({ name, label, onClick, active, tone = "neutral", size = "md" }) {
  const sizes = size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const tones = {
    like: active
      ? "bg-ink text-bone border-ink"
      : "border-stone text-ink hover:border-ink",
    dislike: active
      ? "bg-ink text-bone border-ink"
      : "border-stone text-ash hover:border-ink hover:text-ink",
    save: active
      ? "bg-clay text-ink border-clay"
      : "border-stone text-ink hover:border-clay",
    neutral: "border-stone text-ash hover:border-ink hover:text-ink",
  };
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex ${sizes} items-center justify-center rounded-full border bg-bone/60 transition-all active:scale-90 ${tones[tone] || tones.neutral}`}
    >
      <Icon name={active && name === "save" ? "saved" : name} />
    </button>
  );
}

export { Icon };
