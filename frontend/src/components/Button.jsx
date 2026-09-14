/**
 * Thin wrapper around the .btn CSS classes so pages don't hand-roll
 * className strings. `as="a"`/`as={Link}` isn't needed here — pages that
 * need a link-styled-as-button just apply the same classNames directly to
 * <Link>, since this component only renders a <button>.
 */
export default function Button({
  variant = "primary", // primary | secondary | danger
  size = "md", // sm | md | lg
  icon: Icon,
  iconRight: IconRight,
  block = false,
  className = "",
  children,
  ...rest
}) {
  const sizeClass = size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : "";
  return (
    <button
      className={`btn btn-${variant} ${sizeClass} ${block ? "btn-block" : ""} ${className}`}
      {...rest}
    >
      {Icon && <Icon size={16} strokeWidth={2.25} />}
      {children}
      {IconRight && <IconRight size={16} strokeWidth={2.25} />}
    </button>
  );
}
