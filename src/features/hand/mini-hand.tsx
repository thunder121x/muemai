import Image from 'next/image'
import type { Craft } from '@/features/workshops/crafts'

type MiniHandProps = { crafts: readonly Craft[]; size: number; className?: string }

/** Someone's own hand as a picture beside other things. The page about it is `/hand`. */
export function MiniHand({ crafts, size, className = '' }: MiniHandProps) {
  const art = ['hand-clean', ...crafts.map((craft) => `stains/${craft}`)]

  return (
    <div aria-hidden className={`relative ${className}`} style={{ width: size, height: size }}>
      {art.map((name) => (
        <Image
          key={name}
          src={`/brand/art/${name}.png`}
          alt=""
          width={size}
          height={size}
          className="absolute inset-0"
        />
      ))}
    </div>
  )
}
