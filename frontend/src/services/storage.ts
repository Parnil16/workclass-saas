const ACCESS_TOKEN_KEY = "gc_office_access_token";
const CURRENT_TEAM_KEY = "gc_office_current_team_id";

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function getCurrentTeamId() {
  return localStorage.getItem(CURRENT_TEAM_KEY);
}

export function setCurrentTeamId(teamId: string) {
  localStorage.setItem(CURRENT_TEAM_KEY, teamId);
}

export function clearCurrentTeamId() {
  localStorage.removeItem(CURRENT_TEAM_KEY);
}

