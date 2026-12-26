import type { BookingDetail } from './queries'

type Place = Pick<BookingDetail['workshop'], 'house' | 'district' | 'province'>

/** "บ้านขนม พระนคร กรุงเทพฯ" */
export const getPlace = ({ house, district, province }: Place) => `${house} ${district} ${province}`

export const getMapUrl = (place: Place) =>
  `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: getPlace(place) })}`
