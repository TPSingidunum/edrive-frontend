import axios from 'axios'

const middlewareClient = axios.create({
  baseURL: 'https://localhost:8443',
  headers: {
    'Content-Type': 'application/json',
  },
})

export interface Certificate {
  name: string
  keyId: string
}

export interface PublicKeyResult {
  keyId: string
  publicKey: string
}

export class DecryptDownloadError extends Error {
  fileId: number
  status?: number
  correlationId?: string

  constructor(fileId: number, message: string, status?: number, correlationId?: string) {
    super(message)
    this.name = 'DecryptDownloadError'
    this.fileId = fileId
    this.status = status
    this.correlationId = correlationId
  }
}

function getCorrelationId(headers: Record<string, unknown>) {
  const value =
    headers['x-correlation-id'] ??
    headers['x-request-id'] ??
    headers['correlation-id'] ??
    headers['request-id']

  return typeof value === 'string' ? value : undefined
}

function getDecryptErrorMessage(status?: number) {
  if (status === 401) return 'PIN entry was canceled or failed.'
  if (status === 404) return 'No keyId/envelope metadata was found for this file.'
  if (status === 500) return 'The file could not be decrypted.'
  return 'The decrypted file could not be downloaded.'
}

function logDecryptTelemetry(fileId: number, status?: number, correlationId?: string) {
  console.warn('Token Manager decrypt request failed', {
    fileId,
    statusCode: status,
    correlationId,
  })
}

function getDownloadFilename(headers: Record<string, unknown>, fallback: string) {
  const contentDisposition = headers['content-disposition']
  if (typeof contentDisposition !== 'string') return fallback

  const filename = contentDisposition
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('filename='))

  return filename?.replace('filename=', '').replaceAll('"', '') || fallback
}

export async function checkMiddlewareStatus(): Promise<boolean> {
  try {
    const response = await middlewareClient.get('/api/status')
    return response.status === 200
  } catch (error) {
    console.error('Middleware service not available:', error)
    return false
  }
}

export async function getCertificates(): Promise<Certificate[]> {
  try {
    const response = await middlewareClient.get<Certificate[]>('/api/tokens')
    return response.data
  } catch (error) {
    console.error('Failed to get certificates:', error)
    return []
  }
}

export async function getPublicKey(keyId: string): Promise<PublicKeyResult | undefined> {
  try {
    const response = await middlewareClient.get(`/api/${encodeURIComponent(keyId)}/public-key`, {
      responseType: 'text',
      headers: {
        Accept: 'text/plain',
      },
    })
    const returnedKeyId = response.headers['x-key-id']
    return {
      keyId: typeof returnedKeyId === 'string' ? returnedKeyId : keyId,
      publicKey: response.data,
    }
  } catch (error) {
    console.error('Failed to get public key:', error)
  }
}

export async function downloadDecrypted(fileId: number): Promise<void> {
  const accessToken = localStorage.getItem('access_token')!

  try {
    const { data: blob, headers } = await middlewareClient.get(`/api/decrypt/file/${fileId}`, {
      responseType: 'blob',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    const filename = getDownloadFilename(headers, `file-${fileId}`)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      const correlationId = error.response ? getCorrelationId(error.response.headers) : undefined
      logDecryptTelemetry(fileId, status, correlationId)
      throw new DecryptDownloadError(fileId, getDecryptErrorMessage(status), status, correlationId)
    }

    logDecryptTelemetry(fileId)
    throw new DecryptDownloadError(fileId, getDecryptErrorMessage())
  }
}
