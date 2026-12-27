import { AwsClient } from 'aws4fetch'
import { env } from '@/env'

const TIMEOUT_MS = 15_000

const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = env

const client =
  S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY
    ? new AwsClient({
        accessKeyId: S3_ACCESS_KEY_ID,
        secretAccessKey: S3_SECRET_ACCESS_KEY,
        service: 's3',
        region: 'auto',
        retries: 2,
      })
    : null

export const isStorageReady = client !== null

function request(name: string, init?: RequestInit) {
  if (!client) throw new Error('Photo storage is not set up')
  return client.fetch(`${S3_ENDPOINT}/${S3_BUCKET}/${name}`, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}

export async function saveFile(name: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
  const response = await request(name, {
    method: 'PUT',
    body: bytes,
    headers: { 'content-type': contentType },
  })
  if (!response.ok) throw new Error(`Photo storage answered ${response.status}`)
}

/** Null when there is no such file. */
export async function readFile(name: string) {
  const response = await request(name)
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Photo storage answered ${response.status}`)
  return response.body
}
