import { Link } from "react-router-dom";

const VARIANTS = {
  primary: "bg-moss-600 text-white hover:bg-moss-700 active:bg-moss-800 shadow-soft",
  dark: "bg-ink text-paper hover:bg-ink/90 shadow-soft",
  outline: "bg-transparent text-ink border border-ink/20 hover:border-ink/40 hover:bg-ink/[0.03]",
  ghost: "bg-transparent text-ink-soft hover:bg-ink/[0.05]",
  brass: "bg-brass-500 text-white hover:bg-brass-600 shadow-soft",
};

const SIZES = {
  sm: "text-sm px-3.5 py-2 rounded-lg gap-1.5",
  md: "text-[15px] px-5 py-2.5 rounded-xl gap-2",
  lg: "text-base px-6 py-3.5 rounded-xl gap-2.5",
};

export default function Button({
  as, to, href, variant = "primary", size = "md", className = "", children, icon: Icon, iconRight: IconRight, ...props
}) {
  const cls = `inline-flex items-center justify-center font-semibold font-sans transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap ${VARIANTS[variant]} ${SIZES[size]} ${className}`;

  const content = (
    <>
      {Icon && <Icon size={size === "lg" ? 20 : 17} strokeWidth={2.2} />}
      {children}
      {IconRight && <IconRight size={size === "lg" ? 20 : 17} strokeWidth={2.2} />}
    </>
  );

  if (to) return <Link to={to} className={cls} {...props}>{content}</Link>;
  if (href) return <a href={href} className={cls} {...props}>{content}</a>;
  return <button className={cls} {...props}>{content}</button>;
}
