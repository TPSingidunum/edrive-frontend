import axios, { type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ApiError } from '@/types/ApiError'
import type { FailedRequest } from '@/types/FailedRequest'

const baseURL = import.meta.env.VITE_BACKEND_URL
let isRefreshing = false
let failedQueue: FailedRequest[] = []

type ApiErrorResponse = {
  statusCode: number
  errorCode: number
  message: string
}

type RetryRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
}

export async function makeRequest<T>(requestFunc: () => Promise<AxiosResponse<T>>): Promise<T> {
  try {
    const response = await requestFunc()
    return response.data
  } catch (error: unknown) {
    if (axios.isAxiosError<ApiErrorResponse>(error) && error.response?.data) {
      const { statusCode, errorCode, message } = error.response.data
      throw new ApiError(statusCode, errorCode, message)
    }

    throw new Error('Network error or unexpected error occurred')
  }
}

const apiClient = axios.create({
  baseURL,
})

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })

  failedQueue = []
}

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers['Authorization'] = 'Bearer ' + token
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  async (error) => {
    const originalRequest = error.config as RetryRequestConfig | undefined

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers['Authorization'] = 'Bearer ' + token
            return apiClient(originalRequest)
          })
          .catch((err) => {
            return Promise.reject(err)
          })
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem('refresh_token')
      try {
        const { data } = await axios.post(`${baseURL}/api/auth/refresh`, {
          refreshToken: refreshToken,
        })

        localStorage.setItem('access_token', data.accessToken)
        apiClient.defaults.headers.common['Authorization'] = 'Bearer ' + data.accessToken
        originalRequest.headers['Authorization'] = 'Bearer ' + data.accessToken
        processQueue(null, data.accessToken)
        return apiClient(originalRequest)
      } catch (err) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')

        processQueue(err, null)
        return Promise.reject(err)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

export default apiClient
