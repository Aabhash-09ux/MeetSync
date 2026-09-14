export default function Card({ hover = false, glow = false, className = "", children, ...rest }) {
  return (
    <div
      className={`card ${hover ? "card-hover" : ""} ${glow ? "card-glow" : ""} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
