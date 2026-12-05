import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: "http://127.0.0.1:5173" },
  webServer: [
    {
      command: "python backend/manage.py migrate && python backend/manage.py runserver 127.0.0.1:8000",
      url: "http://127.0.0.1:8000/api/health/",
      env: { SQLITE_NAME: ".e2e.sqlite3" },
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --host 127.0.0.1",
      url: "http://127.0.0.1:5173",
      reuseExistingServer: false,
    },
  ],
});
