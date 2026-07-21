let accessToken: string | null = null;
let refreshHandler: (() => Promise<boolean>) | null = null;
let activeRefresh: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function setRefreshHandler(handler: (() => Promise<boolean>) | null) {
  refreshHandler = handler;
}

export async function refreshAccessToken() {
  if (!refreshHandler) return false;
  if (!activeRefresh) {
    activeRefresh = refreshHandler().finally(() => {
      activeRefresh = null;
    });
  }
  return activeRefresh;
}
