type MeterProps = { label: string; value: number; max: number }

export function Meter({ label, value, max }: MeterProps) {
  const share = max === 0 ? 0 : (value / max) * 100

  return (
    <div className="mm-meter">
      <span>{label}</span>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <i style={{ width: `${share}%` }} />
      </div>
    </div>
  )
}
