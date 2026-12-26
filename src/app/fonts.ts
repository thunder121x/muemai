import { Anuphan, Mitr } from 'next/font/google'

const mitr = Mitr({
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600'],
  variable: '--font-mitr',
})

const anuphan = Anuphan({ subsets: ['latin', 'thai'], variable: '--font-anuphan' })

export const fontVariables = `${mitr.variable} ${anuphan.variable}`
