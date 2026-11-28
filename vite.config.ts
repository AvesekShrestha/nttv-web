import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import path from "path"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")

  // Backend microservice locations used by the dev-server proxy.
  // Each service owns distinct path prefixes under /api/v1, so the browser can
  // talk to a single origin (no CORS / cookie-path issues) during development.
  const AUTH_SERVICE = env.AUTH_SERVICE_URL || "http://localhost:8002"
  const TICKET_SERVICE = env.TICKET_SERVICE_URL || "http://localhost:8001"
  const NOTIFICATION_SERVICE = env.NOTIFICATION_SERVICE_URL || "http://localhost:8000"

  return {
    plugins: [
      react(),
      tailwindcss()
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        // Authentication service: auth, users, teams, categories
        "^/api/v1/(auth|user|team|category)(/|$)": {
          target: AUTH_SERVICE,
          changeOrigin: true,
        },
        // Ticket service: tickets and assignments
        "^/api/v1/(ticket|assignment)(/|$)": {
          target: TICKET_SERVICE,
          changeOrigin: true,
        },
        // Notification service: REST inbox + realtime websocket
        "^/api/v1/notifications(/|$)": {
          target: NOTIFICATION_SERVICE,
          changeOrigin: true,
          ws: true,
        },
      },
    },
  }
})
