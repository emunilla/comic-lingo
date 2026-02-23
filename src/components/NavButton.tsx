import React from "react";

type NavButtonProps = {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  primary?: boolean;
};

export function NavButton({
  active,
  onClick,
  icon,
  label,
  primary,
}: NavButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 transition-all ${
        primary ? "bg-comic-yellow comic-border -mt-8 px-4 py-3" : ""
      } ${active && !primary ? "text-comic-blue scale-110" : "text-slate-600"}`}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}
