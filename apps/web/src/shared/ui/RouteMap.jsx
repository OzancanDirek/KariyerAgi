/** Yönetici ana sayfasındaki koyu alan. */
export function MapPanel({ className = '', children, ...props }) {
  return <section className={`route-panel relative overflow-hidden rounded-xl bg-ink text-white ${className}`} {...props}>{children}</section>;
}
