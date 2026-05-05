import axios from "axios";

/**
 * Turns Axios / API failures into a user-visible message (avoids misleading generic copy).
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    if (err.code === "ERR_NETWORK" || err.message === "Network Error" || !err.response) {
      return "Cannot reach the server. From the project root run npm run dev (or npm run dev:server) and ensure MongoDB is running.";
    }
    const data = err.response.data as { error?: string } | undefined;
    if (data?.error && typeof data.error === "string") {
      return data.error;
    }
    if (err.response.status >= 500) {
      return "Server error — is MongoDB running? Try: docker compose up -d";
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
