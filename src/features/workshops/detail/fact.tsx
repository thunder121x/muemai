import Image from 'next/image'

type FactProps = { art: 'calendar' | 'house' | 'pin'; label: string; detail: string }

/** A small card on phones, a row from tablet size up. */
export function Fact({ art, label, detail }: FactProps) {
  return (
    <li className="min-w-0 flex-1 rounded-(--radius-l) bg-surface px-1.5 pt-4 pb-3 text-center md:flex md:items-center md:gap-3 md:rounded-none md:bg-transparent md:p-0 md:text-left">
      <Image
        src={`/brand/art/${art}.png`}
        alt=""
        width={64}
        height={64}
        className="mx-auto mb-1.5 flex-none md:m-0"
      />
      <div>
        <p className="label">{label}</p>
        <p className="text-sm text-balance text-ink-muted md:text-base">{detail}</p>
      </div>
    </li>
  )
}
