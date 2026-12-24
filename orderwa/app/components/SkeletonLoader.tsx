type Props = {
  label?: string;
  size?: number;
  inline?: boolean;
  className?: string;
  variant?: "content" | "chart" | "dashboard" | "store";
};

export default function SkeletonLoader({
  label = "Loading...",
  size = 42,
  inline = false,
  className = "",
  variant = "content",
}: Props) {
  if (inline) {
    return (
      <span
        className={`odl-skeleton-loader is-inline${className ? ` ${className}` : ""}`}
        role="status"
        aria-label={label || "Loading"}
        style={{ height: Math.max(8, Math.round(size / 2)) }}
      >
        <span className="odl-skeleton-shape" aria-hidden="true" />
      </span>
    );
  }

  if (variant === "dashboard") {
    return (
      <div className="odl-skeleton-dashboard" role="status" aria-label={label || "Loading"}>
        <span className="odl-skeleton-sr-only">{label || "Loading"}</span>
        <header className="odl-skeleton-dashboard-header" aria-hidden="true">
          <span className="odl-skeleton-shape is-avatar" />
          <div><span className="odl-skeleton-shape is-brand" /><span className="odl-skeleton-shape is-caption" /></div>
          <span className="odl-skeleton-shape is-action" />
        </header>
        <nav className="odl-skeleton-dashboard-nav" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((item) => <span key={item} className="odl-skeleton-shape" />)}
        </nav>
        <main className="odl-skeleton-dashboard-main" aria-hidden="true">
          <span className="odl-skeleton-shape is-page-title" />
          <div className="odl-skeleton-dashboard-cards">{[1, 2, 3, 4].map((item) => <span key={item} className="odl-skeleton-shape" />)}</div>
          <section className="odl-skeleton-dashboard-panel">
            <span className="odl-skeleton-shape is-panel-title" />
            {[1, 2, 3, 4, 5].map((item) => <span key={item} className="odl-skeleton-shape is-panel-row" />)}
          </section>
        </main>
      </div>
    );
  }

  if (variant === "store") {
    return (
      <div className="odl-skeleton-store" role="status" aria-label={label || "Loading"}>
        <span className="odl-skeleton-sr-only">{label || "Loading"}</span>
        <header className="odl-skeleton-store-header" aria-hidden="true">
          <span className="odl-skeleton-shape is-store-logo" />
          <div><span className="odl-skeleton-shape is-store-name" /><span className="odl-skeleton-shape is-store-caption" /></div>
          <span className="odl-skeleton-shape is-store-action" />
        </header>
        <main className="odl-skeleton-store-main" aria-hidden="true">
          <div className="odl-skeleton-store-controls">
            <span className="odl-skeleton-shape is-store-search" />
            <div className="odl-skeleton-store-filters"><span className="odl-skeleton-shape" /><span className="odl-skeleton-shape" /></div>
          </div>
          <div className="odl-skeleton-store-products">{[1, 2, 3, 4, 5, 6, 7, 8].map((item) => <div key={item} className="odl-skeleton-store-product"><span className="odl-skeleton-shape is-product-image" /><span className="odl-skeleton-shape is-product-category" /><span className="odl-skeleton-shape is-product-title" /><span className="odl-skeleton-shape is-product-price" /><span className="odl-skeleton-shape is-product-button" /></div>)}</div>
        </main>
      </div>
    );
  }

  return (
    <div className={`odl-skeleton-loader${className ? ` ${className}` : ""}`} role="status" aria-label={label || "Loading"}>
      <span className="odl-skeleton-sr-only">{label || "Loading"}</span>
      <div className={`odl-skeleton-content${variant === "chart" ? " is-chart" : ""}`} style={{ minHeight: Math.max(112, size * 3) }} aria-hidden="true">
        {variant === "chart" ? (
          <div className="odl-skeleton-chart-bars">
            {[42, 68, 52, 84, 60, 74, 48, 90].map((height, index) => (
              <span key={index} className="odl-skeleton-shape" style={{ height: `${height}%` }} />
            ))}
          </div>
        ) : (
          <>
            <span className="odl-skeleton-shape odl-skeleton-heading" />
            <div className="odl-skeleton-cards">
              <span className="odl-skeleton-shape" />
              <span className="odl-skeleton-shape" />
              <span className="odl-skeleton-shape" />
            </div>
            <span className="odl-skeleton-shape odl-skeleton-row" />
            <span className="odl-skeleton-shape odl-skeleton-row is-short" />
          </>
        )}
      </div>
    </div>
  );
}
