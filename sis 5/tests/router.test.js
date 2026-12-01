// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import { AUTH_STORAGE_KEY, useAuthStore } from "../src/stores/auth";
import { createAppRouter } from "../src/router";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => vi.unstubAllGlobals());

describe("protected routes", () => {
  it("blocks direct access for a guest, opens tasks after login and blocks them again after logout", async () => {
    const pinia = createPinia();
    const router = createAppRouter(pinia, createMemoryHistory());
    const auth = useAuthStore(pinia);

    await router.push("/tasks");
    expect(router.currentRoute.value.path).toBe("/login");
    expect(fetch).not.toHaveBeenCalled();

    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ accessToken: "server-token" }) });
    await auth.login("emilys", "emilyspass");
    fetch.mockResolvedValue({ ok: true, json: async () => ({ id: 1 }) });
    await router.push("/tasks");
    expect(router.currentRoute.value.path).toBe("/tasks");

    await router.push("/login");
    expect(router.currentRoute.value.path).toBe("/tasks");

    auth.logout();
    await router.push("/login");
    await router.push("/tasks");
    expect(router.currentRoute.value.path).toBe("/login");
  });

  it("restores a valid saved session and redirects the root URL to tasks", async () => {
    localStorage.setItem(AUTH_STORAGE_KEY, "saved-token");
    fetch.mockResolvedValue({ ok: true, json: async () => ({ id: 1 }) });
    const router = createAppRouter(createPinia(), createMemoryHistory());

    await router.push("/");

    expect(router.currentRoute.value.path).toBe("/tasks");
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer saved-token");
  });

  it("rejects an expired saved token on direct navigation", async () => {
    localStorage.setItem(AUTH_STORAGE_KEY, "expired-token");
    fetch.mockResolvedValue({ ok: false, json: async () => ({ message: "Token expired" }) });
    const router = createAppRouter(createPinia(), createMemoryHistory());

    await router.push("/tasks");

    expect(router.currentRoute.value.path).toBe("/login");
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});
