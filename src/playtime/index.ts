import "dotenv/config"
import { embeddedSessionContext, reportTokenInvalid } from "../multi/embedded-context.js"
import { loadPlaytimeConfig, resolveToken } from "./config.js"
import { loadDetectableGames } from "../badges/games.js"
import { ScienceClient } from "../badges/science-client.js"
import type { ScienceEvent } from "../badges/types.js"

const embeddedSession = embeddedSessionContext(import.meta.url)
const logger = embeddedSession.logger

const {
  PLAYTIME_CONFIG_PATH = "playtime.json",
  TOKEN_PATH,
  TOKEN,
  TOTAL_HOURS,
  TITLES,
  COOKIE,
  FINGERPRINT,
  DELAY_MS
} = embeddedSession.env

async function run() {
  logger.log("=== KHỞI CHẠY MODULE THỜI GIAN CHƠI (GAME TIME BADGE - 5000+ HOURS) ===")

  const fileConfig = await loadPlaytimeConfig(PLAYTIME_CONFIG_PATH)
  const token = await resolveToken(TOKEN_PATH, fileConfig.token || TOKEN)

  if (!token) {
    logger.error("Thiếu Discord token. Vui lòng cung cấp qua TOKEN, TOKEN_PATH hoặc file playtime.json")
    if (embeddedSession.active) throw new Error("Missing token for playtime module")
    process.exit(1)
  }

  const totalHours = Math.max(1, Number(fileConfig.totalHours || TOTAL_HOURS || 6000))
  const titles = Math.max(10, Math.min(500, Number(fileConfig.titles || TITLES || 250)))
  const cookie = fileConfig.cookie || COOKIE || ""
  const fingerprint = fileConfig.fingerprint || FINGERPRINT || ""
  const delayMs = Math.max(100, Number(fileConfig.delayMs || DELAY_MS || 400))

  logger.log("Đang tải danh sách game PC từ Discord CDN...")
  const allGames = await loadDetectableGames()
  logger.log(`Đã tải ${allGames.length} game PC hợp lệ.`)

  const shuffled = [...allGames].sort(() => Math.random() - 0.5)
  const selectedGames = shuffled.slice(0, Math.min(titles, shuffled.length))
  const hoursPerGame = totalHours / Math.max(1, selectedGames.length)
  const durationMsPerGame = Math.floor(hoursPerGame * 3600 * 1000)

  logger.log(`Mục tiêu: Đăng ký ${totalHours} giờ chơi trên ${selectedGames.length} game PC riêng biệt (~${hoursPerGame.toFixed(1)} giờ/game)`)

  logger.log(`Đang khởi tạo phiên Science Telemetry (User Token: ${token.slice(0, 10)}...)`)
  const client = new ScienceClient({
    token,
    cookie,
    fingerprint,
    logger
  })

  try {
    await client.initialize()
    logger.log(`Đã xác thực thành công. User ID: ${client.getUserId()}`)
  } catch (error) {
    logger.error("Khởi tạo ScienceClient thất bại:", error instanceof Error ? error.message : String(error))
    if (String(error).includes("401")) {
      reportTokenInvalid()
    }
    process.exit(1)
  }

  const BATCH_GAMES_LIMIT = 16 // 16 games * 3 events = 48 events (đảm bảo dưới giới hạn 50 event của Discord Science API)
  let successfulGames = 0
  let loggedHours = 0
  let batchIndex = 0
  const totalBatches = Math.ceil(selectedGames.length / BATCH_GAMES_LIMIT)

  for (let i = 0; i < selectedGames.length; i += BATCH_GAMES_LIMIT) {
    batchIndex += 1
    const chunk = selectedGames.slice(i, i + BATCH_GAMES_LIMIT)
    const events: ScienceEvent[] = []
    let chunkHours = 0

    for (const game of chunk) {
      events.push(...client.buildGameSessionEvents(game, durationMsPerGame))
      chunkHours += hoursPerGame
    }

    const status = await client.postBatch(events)
    if (status === 204 || status === 200) {
      successfulGames += chunk.length
      loggedHours += chunkHours
      logger.log(`[Batch ${batchIndex}/${totalBatches}] Gửi thành công: ${successfulGames}/${selectedGames.length} game (+${chunkHours.toFixed(1)}h | Tổng: ${loggedHours.toFixed(1)}h)`)
    } else if (status === 401 || status === 403) {
      logger.error(`[Batch ${batchIndex}/${totalBatches}] Bị từ chối (HTTP ${status}). Vui lòng kiểm tra lại token hoặc cung cấp cookie cf_clearance nếu có bảo vệ Cloudflare.`)
      break
    } else {
      logger.warn(`[Batch ${batchIndex}/${totalBatches}] Discord phản hồi mã HTTP ${status}.`)
    }

    if (i + BATCH_GAMES_LIMIT < selectedGames.length) {
      const jitter = delayMs + Math.floor((Math.random() - 0.5) * 150)
      await new Promise(resolve => setTimeout(resolve, Math.max(100, jitter)))
    }
  }

  logger.log(`=== HOÀN TẤT: Đã ghi nhận ${successfulGames}/${selectedGames.length} game (~${loggedHours.toFixed(1)}/${totalHours} giờ) ===`)
  logger.log("Lưu ý: Discord xử lý tiến trình huy hiệu theo chu kỳ phân tích (khoảng 24-48 giờ) để cập nhật đầy đủ trên hồ sơ.")
}

run().catch(err => {
  logger.error("Playtime runner exception:", err)
  process.exit(1)
})
