import { ButtonHTMLAttributes } from "react";

export function Button({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const hasBg = /(?:^|\s)!?bg-[\w/-]+/.test(className);
  const base = "rounded-md px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50";
  const background = hasBg ? "" : " bg-slate-900";
  return <button className={`${base}${background} ${className}`.trim()} {...props} />;
}
