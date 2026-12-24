import axios, { AxiosError } from 'axios';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

interface NestErrorBody {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

/**
 * Extracts a clean human-readable message from NestJS/Axios error responses.
 */
export function extractApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<NestErrorBody>;
    const data = axiosError.response?.data;

    if (data?.message) {
      return Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message;
    }

    if (axiosError.code === 'ERR_NETWORK' || !axiosError.response) {
      return 'Unable to reach the server. Please make sure the backend API is running.';
    }

    return axiosError.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
