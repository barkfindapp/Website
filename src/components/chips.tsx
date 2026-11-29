import React from "react";

// The app's location-category chip system (barkfind-category-chips.html), shared
// across the site: trust bar, standalone badges and small card tags all use it.
// Each category has a full colour (c), a pale tint (t) and a readable dark text
// colour (d). The icon sits in a white circle in the category colour.
export const CAT = {
  rust: { c: "#B74217", t: "#F5E6DE", d: "#B74217" },
  teal: { c: "#4FA4A1", t: "#DCF0EF", d: "#2F6F6C" },
  nature: { c: "#96BD99", t: "#E3EFDF", d: "#3F6B44" },
  ink: { c: "#2F291E", t: "#E7E4E0", d: "#2F291E" },
  woodland: { c: "#2E7D4F", t: "#E0EBE5", d: "#2E7D4F" },
  deepTeal: { c: "#2C6E6B", t: "#DFE9E9", d: "#2C6E6B" },
} as const;
export type CatKey = keyof typeof CAT;

// 20px Lucide-style icon (24 grid, stroke 2, round caps) to match the app chips.
export const Lu = ({ children, size = 20 }: { children: React.ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

// The BarkFind paw, the app's "All" chip icon (filled, 32 grid).
export const Paw = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
    <path d="M9.04106 15.5949C9.48594 16.2776 10.1823 16.6737 10.8529 16.6954C11.1823 16.706 11.5059 16.626 11.7891 16.4425C12.2124 16.1673 12.4752 15.7117 12.531 15.159C12.5861 14.6297 12.4436 14.0706 12.1266 13.5846C11.8096 13.0987 11.3571 12.7426 10.8517 12.5774C10.3232 12.4056 9.79899 12.4616 9.37859 12.737C8.52594 13.2931 8.37369 14.5723 9.04106 15.5949Z" />
    <path d="M13.9912 13.5953C14.4897 13.5209 14.9227 13.2168 15.2038 12.7385C15.4754 12.2803 15.5783 11.7146 15.4948 11.1398C15.3177 9.93463 14.3591 9.07481 13.3534 9.22032C12.8548 9.29468 12.4247 9.59888 12.1409 10.0742C11.8693 10.5323 11.7662 11.101 11.8499 11.6728C11.9335 12.2475 12.1941 12.7609 12.5851 13.1237C12.9167 13.4292 13.3111 13.5966 13.7135 13.6096C13.8068 13.6126 13.9003 13.6069 13.9912 13.5953Z" />
    <path d="M20.1443 11.9407C20.2647 11.3755 20.1986 10.8014 19.9571 10.3266C19.7046 9.834 19.295 9.50265 18.8023 9.39625C18.3095 9.29277 17.8003 9.42806 17.3688 9.776C16.9551 10.1128 16.6619 10.6083 16.5414 11.1735C16.287 12.3647 16.8892 13.5078 17.8804 13.7208C17.9732 13.7384 18.0633 13.75 18.1537 13.7529C19.0545 13.7821 19.9137 13.0248 20.1443 11.9407Z" />
    <path d="M18.6877 16.8201C18.4393 16.742 18.2471 16.549 18.1591 16.2922C17.8181 15.2831 16.9351 14.6125 15.9089 14.5793C14.8797 14.5461 13.9551 15.1612 13.5498 16.1432C13.4453 16.3967 13.2411 16.5739 12.9911 16.6359C11.8205 16.9162 10.9467 17.9444 10.91 19.0785C10.8638 20.51 11.9456 21.7123 13.3246 21.7569C13.8085 21.7725 14.2971 21.6453 14.7372 21.3911C15.3441 21.0371 16.0554 21.0601 16.6381 21.4525C17.058 21.7346 17.5373 21.8931 18.0213 21.9087C19.4003 21.9533 20.5575 20.8233 20.6037 19.3919C20.6405 18.2549 19.8349 17.1753 18.6877 16.8201Z" />
    <path d="M23.202 14.4909C23.1791 13.9357 22.9463 13.4641 22.5417 13.1621C22.1399 12.8602 21.6204 12.7705 21.0819 12.9077C20.5669 13.0399 20.0894 13.3659 19.7446 13.8305C19.0155 14.808 19.0848 16.0943 19.8969 16.7043C20.1619 16.9025 20.4795 17.0091 20.8176 17.02C20.9926 17.0257 21.1742 17.0053 21.3566 16.9587C21.8745 16.8266 22.3491 16.5004 22.6939 16.0359C23.0416 15.5714 23.2228 15.0228 23.202 14.4909Z" />
  </svg>
);

// Full category chip: 40px white icon circle, 16px label. Selected fills with the
// full colour and the label turns white; otherwise a pale tint pill, dark label.
export function Chip({ label, cat, selected, icon }: { label: string; cat: CatKey; selected?: boolean; icon: React.ReactNode }) {
  const { c } = CAT[cat];
  return (
    <span
      style={{ background: selected ? c : CAT[cat].t }}
      className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white" style={{ color: c }}>
        {icon}
      </span>
      <span className="whitespace-nowrap text-base font-semibold leading-6" style={{ color: selected ? "#fff" : "#585858" }}>
        {label}
      </span>
    </span>
  );
}

// Compact chip for small card tags: same tint pill and round white icon badge,
// scaled down (22px badge, 13px label) so it fits inside a card. The icon is
// optional: amenity tags with no natural icon render as a plain tint pill.
export function MiniChip({ label, cat, icon }: { label: string; cat: CatKey; icon?: React.ReactNode }) {
  const { c, t, d } = CAT[cat];
  return (
    <span
      style={{ background: t }}
      className={`inline-flex items-center gap-1.5 rounded-full py-[3px] ${icon ? "pl-[3px]" : "pl-2.5"} pr-2.5`}
    >
      {icon && (
        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white" style={{ color: c }}>
          {icon}
        </span>
      )}
      <span className="whitespace-nowrap text-xs font-bold" style={{ color: d }}>
        {label}
      </span>
    </span>
  );
}

// Small shared tag icons (14px) for card MiniChips.
export const TagIcon = {
  reactive: <Lu size={14}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" /></Lu>,
  welcome: <Lu size={14}><path d="M5 13l4 4L19 7" /></Lu>,
  restricted: <Lu size={14}><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></Lu>,
};
