export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production"
      && process.env.TRUST_CADDY === "1" && process.env.POSTGRES_PRISMA_URL) {
    const { monitorTelegram } = await import("@/features/notifications/server/telegram-monitor");
    monitorTelegram();
  }
}
