'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A heading that takes the focus when it appears. For a screen that replaces the button
 * someone just pressed, so a screen reader says what happened.
 */
export function ArrivalHeading({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <h1 ref={heading} tabIndex={-1} className={`${className} outline-none`}>
      {children}
    </h1>
  )
}
