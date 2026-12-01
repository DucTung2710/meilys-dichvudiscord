#!/usr/bin/env bash
set -euo pipefail

# Run inside /var/www/meilys-dichvudiscord on Ubuntu 24.04 VPS
if [ ! -f "package.json" ]; then
  echo "Hãy chạy script này bên trong thư mục meilys-dichvudiscord!"
  exit 1
fi

echo "==> 1. Hoàn tất cài gói hệ thống (nếu trước đó bị ngắt)"
sudo dpkg --configure -a || true
sudo apt-get update
sudo apt-get install -y git unzip curl nginx certbot python3-certbot-nginx ffmpeg

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if ! command -v pnpm >/dev/null 2>&1; then
  npm install -g pnpm
fi
if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

if ! command -v yt-dlp >/dev/null 2>&1; then
  sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
  sudo chmod a+rx /usr/local/bin/yt-dlp
fi

echo "==> 2. Cài dependencies & build backend"
npm install
npm run build

echo "==> 3. Cài dependencies & build React UI (web-app)"
cd web-app
pnpm install
pnpm build
cd ..

echo "==> 4. Kiểm tra file .env"
if [ ! -f ".env" ]; then
  cp .env.example .env
  KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  sed -i "s/^TOKEN_ENCRYPTION_KEY=.*/TOKEN_ENCRYPTION_KEY=$KEY/" .env
  echo "Đã tạo .env mới với TOKEN_ENCRYPTION_KEY ngẫu nhiên."
  echo "Vui lòng mở .env điền BOT_TOKEN, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, ADMIN_IDS..."
fi

echo "==> Hoàn tất build! Tiếp theo điền .env rồi chạy:"
echo "    pm2 start deploy/ecosystem.config.cjs && pm2 save"
