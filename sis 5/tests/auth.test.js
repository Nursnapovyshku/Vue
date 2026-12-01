// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { AUTH_STORAGE_KEY, useAuthStore } from "../src/stores/auth";

function response(ok, data) {
  return { ok, json: async () => data };
}

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => vi.unstubAllGlobals());

describe("authorization store", () => {
  it("logs in with the API and restores the saved token in a new store", async () => {
    fetch.mockResolvedValueOnce(response(true, { accessToken: "server-token" }));
    const auth = useAuthStore();

    await auth.login("emilys", "emilyspass");

    expect(auth.isAuthenticated).toBe(true);
    expect(auth.token).toBe("server-token");
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe("server-token");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("https://dummyjson.com/auth/login");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toMatchObject({
      username: "emilys",
      password: "emilyspass",
    });

    setActivePinia(createPinia());
    const restored = useAuthStore();
    expect(restored.token).toBe("server-token");
    fetch.mockResolvedValueOnce(response(true, { id: 1, username: "emilys" }));
    expect(await restored.checkAuth()).toBe(true);
    expect(fetch.mock.lastCall[0]).toBe("https://dummyjson.com/auth/me");
    expect(fetch.mock.lastCall[1].headers.Authorization).toBe("Bearer server-token");
  });

  it("rejects invalid credentials without creating a session", async () => {
    fetch.mockResolvedValueOnce(response(false, { message: "Invalid credentials" }));
    const auth = useAuthStore();

    await expect(auth.login("emilys", "wrong-password")).rejects.toThrow();

    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it("rejects a login response without a token", async () => {
    fetch.mockResolvedValueOnce(response(true, { username: "emilys" }));
    const auth = useAuthStore();

    await expect(auth.login("emilys", "emilyspass")).rejects.toThrow();

    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it("logs out while keeping saved tasks", () => {
    localStorage.setItem(AUTH_STORAGE_KEY, "saved-token");
    localStorage.setItem("taskly.tasks.v1", "saved-tasks");
    const auth = useAuthStore();

    auth.logout();

    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem("taskly.tasks.v1")).toBe("saved-tasks");
  });

  it("does not request the API when no token is saved", async () => {
    expect(await useAuthStore().checkAuth()).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["rejected token", "network error"])("clears the session after a %s", async (failure) => {
    localStorage.setItem(AUTH_STORAGE_KEY, "expired-token");
    if (failure === "network error") {
      fetch.mockRejectedValueOnce(new Error("Offline"));
    } else {
      fetch.mockResolvedValueOnce(response(false, { message: "Token expired" }));
    }
    const auth = useAuthStore();

    expect(await auth.checkAuth()).toBe(false);
    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});
