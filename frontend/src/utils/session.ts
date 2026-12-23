import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { API_URL, fetchData, refreshAccessToken } from "./apiHelper";

export const loadCurrentUser = () => fetchData(`${API_URL}api/auth/user/`);

/** Returns the user, or throws an error with a message ready to show. */
export const signIn = async (username: string, password: string) => {
  try {
    const { data } = await axios.post(`${API_URL}api/token/`, { username, password }, { timeout: 15000 });
    await SecureStore.setItemAsync("accessToken", data.access);
    await SecureStore.setItemAsync("refreshToken", data.refresh);
  } catch (error: any) {
    throw new Error(
      error.response?.status === 401
        ? "That username and password don't match."
        : "Can't reach WalkSafe. Check your connection and try again."
    );
  }
  try {
    return await loadCurrentUser();
  } catch {
    throw new Error("You're logged in, but your profile didn't load. Try again.");
  }
};

/** Restores the last session, or returns null when there isn't one. */
export const restoreSession = async () => {
  if (!(await SecureStore.getItemAsync("refreshToken"))) return null;
  try {
    await refreshAccessToken();
    return await loadCurrentUser();
  } catch {
    return null;
  }
};
