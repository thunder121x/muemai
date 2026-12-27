import { MAX_RATING } from './tags'

const STAR = 'M12 3.2l2.7 5.5 6 .9-4.3 4.2 1 6L12 17l-5.4 2.8 1-6L3.3 9.6l6-.9z'

export function Star({ isOn, size = 18 }: { isOn: boolean; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      strokeLinejoin="round"
      aria-hidden="true"
      className={isOn ? undefined : 'off'}
    >
      <path d={STAR} />
    </svg>
  )
}

export function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <span className="mm-stars" role="img" aria-label={label}>
      {Array.from({ length: MAX_RATING }, (_, index) => (
        <Star key={index} isOn={index < Math.round(rating)} />
      ))}
    </span>
  )
}
