const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const normalizedApiUrl = rawApiUrl.replace(/\/+$/, "");

const derivedWsUrl = normalizedApiUrl.startsWith("https://")
  ? normalizedApiUrl.replace("https://", "wss://")
  : normalizedApiUrl.replace("http://", "ws://");

export const APP_CONFIG = {
  apiBaseUrl: `${normalizedApiUrl}/api/v1`,
  wsBaseUrl: `${(process.env.NEXT_PUBLIC_WS_URL || derivedWsUrl).replace(/\/+$/, "")}/api/v1`,
};
