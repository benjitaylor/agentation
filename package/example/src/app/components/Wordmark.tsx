export function Wordmark({ width = 96 }: { width?: number }) {
  return <span aria-hidden="true" style={{ fontSize: width / 6, fontWeight: 700, letterSpacing: "-0.05em" }}>AgentNote</span>;
}
