export default function ComingSoon({ feature = 'This Feature' }: { feature?: string }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem' }}>🚧</div>
      <h3 className="mt-3">{feature}</h3>
      <p className="text-muted mt-2">This module is under development and will be available soon.</p>
    </div>
  );
}
