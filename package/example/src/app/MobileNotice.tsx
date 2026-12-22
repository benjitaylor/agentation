// CSS handles display:none on desktop via media query
export function MobileNotice() {
  return (
    <div className="mobile-notice">
      <span className="mobile-notice-icon">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="2" width="12" height="20" rx="2"/>
          <line x1="10" y1="18" x2="14" y2="18"/>
        </svg>
      </span>
      Tap elements to annotate, or open Comments to review feedback.
    </div>
  );
}
