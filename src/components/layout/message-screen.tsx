import Image from 'next/image'
import type { ReactNode } from 'react'
import { ArrivalHeading } from './arrival-heading'
import { SiteHeader } from './site-header'

type MessageScreenProps = { art: string; title: string; body: string; action: ReactNode }

/** A full-page message with one piece of 3D art and one way forward. */
export function MessageScreen({ art, title, body, action }: MessageScreenProps) {
  return (
    <div className="mm-scene min-h-page pb-16">
      <SiteHeader />
      <main id="main" className="gutter flex flex-col items-center pt-10 text-center">
        <Image src={art} alt="" width={280} height={280} preload />
        <ArrivalHeading className="title-l mt-4">{title}</ArrivalHeading>
        <p className="body-l mt-1 mb-8">{body}</p>
        {action}
      </main>
    </div>
  )
}
