import type { RefundStep } from './detail/round-options'

export function RefundStepList({ steps }: { steps: readonly RefundStep[] }) {
  return (
    <ol className="mm-steps max-w-[460px]">
      {steps.map(({ stage, when, result, isCurrent }) => (
        <li key={stage} aria-current={isCurrent ? 'step' : undefined}>
          <span className="whitespace-nowrap">{when}</span>
          <b className="text-right text-balance whitespace-normal">{result}</b>
        </li>
      ))}
    </ol>
  )
}
