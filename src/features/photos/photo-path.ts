const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'
const PHOTO_NAME = new RegExp(`^(${UUID})\\.webp$`)
const PHOTO_PATH = new RegExp(`^/photos/(${UUID})\\.webp$`)

export const getPhotoName = (id: string) => `${id}.webp`
export const getPhotoPath = (id: string) => `/photos/${getPhotoName(id)}`
export const isPhotoName = (name: string) => PHOTO_NAME.test(name)
/** Null for anything that isn't an added photo, such as the sample pictures. */
export const getPhotoId = (path: string) => PHOTO_PATH.exec(path)?.[1] ?? null
