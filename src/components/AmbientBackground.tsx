/** Three slowly drifting, blurred colour orbs behind the page. */
export function AmbientBackground() {
  const orb = 'absolute rounded-full blur-[140px] animate-orb-float'
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className={`${orb} -top-[280px] -right-[180px] size-[650px] bg-gold opacity-[0.055]`} />
      <div className={`${orb} -bottom-[200px] -left-[150px] size-[500px] bg-steel opacity-[0.045] [animation-delay:-9s]`} />
      {/* The float animation overrides this transform, exactly as in the original design. */}
      <div
        className={`${orb} top-1/2 left-1/2 size-[400px] bg-rose opacity-[0.03] [animation-delay:-17s] [transform:translate(-50%,-50%)]`}
      />
    </div>
  )
}
