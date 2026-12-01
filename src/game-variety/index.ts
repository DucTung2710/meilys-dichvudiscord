import 'dotenv/config'
import { embeddedSessionContext, reportTokenInvalid } from '../multi/embedded-context.js'
import { loadVarietyConfig, resolveToken } from './config.js'
import { loadDetectableGames } from '../badges/games.js'
import { ScienceClient } from '../badges/science-client.js'
import type { ScienceEvent } from '../badges/types.js'

const embeddedSession = embeddedSessionContext(import.meta.url)
const logger = embeddedSession.logger

const {
  VARIETY_CONFIG_PATH = 'variety.json',
  TOKEN_PATH,
  TOKEN,
  TARGET_GAMES,
  MINUTES_PER_GAME,
  COOKIE,
  FINGERPRINT,
  DELAY_MS
} = embeddedSession.env

async function run() {
  logger.log('=== KHỞI CHẠY MODULE TRÒ CHƠI ĐA DẠNG (GAME VARIETY BADGE) ===')

  const fileConfig = await loadVarietyConfig(VARIETY_CONFIG_PATH)
  const token = await resolveToken(TOKEN_PATH, fileConfig.token || TOKEN)

  if (!token) {
    logger.error('Thiếu Discord token. Vui lòng cung cấp qua TOKEN, TOKEN_PATH hoặc file variety.json')
    if (embeddedSession.active) throw new Error('Missing token for variety module')
    process.exit(1)
  }

  const targetGames = Math.max(1, Number(fileConfig.targetGames || TARGET_GAMES || 105))
  const minutesPerGame = Math.max(0.5, Number(fileConfig.minutesPerGame || MINUTES_PER_GAME || 1))
  const durationMsPerGame = Math.round(minutesPerGame * 60 * 1000)
  const cookie = fileConfig.cookie || COOKIE || ''
  const fingerprint = fileConfig.fingerprint || FINGERPRINT || ''
  const delayMs = Math.max(100, Number(fileConfig.delayMs || DELAY_MS || 300))

  logger.log(`Mục tiêu: Đăng ký chơi ${targetGames} tựa game PC riêng biệt (${minutesPerGame} phút/game)`)

  logger.log('Đang tải danh sách game PC từ Discord CDN...')
  const allGames = await loadDetectableGames()
  logger.log(`Đã tải ${allGames.length} game PC hợp lệ.`)

  const selectedGames = allGames.slice(0, targetGames)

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
    logger.error('Khởi tạo ScienceClient thất bại:', error instanceof Error ? error.message : String(error))
    if (String(error).includes('401')) {
      reportTokenInvalid()
    }
    process.exit(1)
  }

  const BATCH_GAMES_LIMIT = 16 // 16 games * 3 events = 48 events (dưới mức giới hạn 50 của Discord)
  let successfulGames = 0
  let batchIndex = 0

  for (let i = 0; i < selectedGames.length; i += BATCH_GAMES_LIMIT) {
    batchIndex += 1
    const chunk = selectedGames.slice(i, i + BATCH_GAMES_LIMIT)
    const events: ScienceEvent[] = []

    for (const game of chunk) {
      events.push(...client.buildGameSessionEvents(game, durationMsPerGame))
    }

    const status = await client.postBatch(events)
    if (status === 204) {
      successfulGames += chunk.length
      logger.log(`[Batch ${batchIndex}] Gửi thành công: ${successfulGames}/${selectedGames.length} game riêng biệt`)
    } else if (status === 401 || status === 403) {
      logger.error(`[Batch ${batchIndex}] Bị từ chối (HTTP ${status}). Vui lòng kiểm tra lại token hoặc cung cấp cookie cf_clearance nếu có bảo vệ Cloudflare.`)
      break
    } else {
      logger.warn(`[Batch ${batchIndex}] Discord phản hồi mã HTTP ${status}.`)
    }

    if (i + BATCH_GAMES_LIMIT < selectedGames.length) {
      await new Promise(resolve => setTimeout(resolve, delayMs))
    }
  }

  logger.log(`=== HOÀN TẤT: Đã ghi nhận ${successfulGames}/${selectedGames.length} trò chơi PC riêng biệt ===`)
  logger.log('Lưu ý: Discord xử lý tiến trình huy hiệu theo chu kỳ phân tích (khoảng 24-48 giờ) để cập nhật đầy đủ trên hồ sơ.')
}

run().catch(err => {
  logger.error('Variety runner exception:', err)
  process.exit(1)
})
