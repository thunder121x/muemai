export type Place = { latitude: number; longitude: number }

const EARTH_RADIUS_KM = 6371
/** Houses are only placed by district, so more exact numbers would be made up. */
const STEP_KM = 5

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** In a straight line (haversine). */
export function getDistanceKm(from: Place, to: Place): number {
  const half = (a: number, b: number) => Math.sin(toRadians(b - a) / 2) ** 2
  const part =
    half(from.latitude, to.latitude) +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      half(from.longitude, to.longitude)
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(part)))
}

/** To the nearest 5 km, and never less than that. */
export const roundDistance = (km: number) => Math.max(STEP_KM, Math.round(km / STEP_KM) * STEP_KM)
