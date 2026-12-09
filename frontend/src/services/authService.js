import { api, refreshSession, setAccessToken } from "./api";

// Login and register return { user, accessToken, ... } and set the refresh
// cookie. We keep the access token in memory (see api.js) and hand back the user.
const startSession = ({ data }) => {
  setAccessToken(data.accessToken);
  return data.user;
};

export const registerUser = async ({ email, password }) =>
  startSession(await api.post("/auth/register", { email, password }));

export const loginUser = async ({ email, password }) =>
  startSession(await api.post("/auth/login", { email, password }));

export const logoutUser = async () => {
  try {
    await api.post("/auth/logout"); // revokes the refresh token server-side
  } finally {
    setAccessToken(null);
  }
};

// App start / page reload: the in-memory access token is gone, but the refresh
// cookie may still be valid. Exchange it for a new pair. null = not logged in.
export const getCurrentUser = async () => {
  try {
    const { user } = await refreshSession();
    return user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
};
