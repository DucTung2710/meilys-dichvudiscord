# Meilys — dichvudiscord.xyz

Bộ mã nguồn Meilys (Backend + React UI) đã cấu hình sẵn domain `dichvudiscord.xyz`.

## Cài đặt nhanh trên VPS Ubuntu 24.04

```bash
git clone <YOUR_GITHUB_REPO_URL> /var/www/meilys-dichvudiscord
cd /var/www/meilys-dichvudiscord
bash deploy/vps-setup.sh
nano .env
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

## Cấu hình Nginx & SSL

```bash
sudo cp deploy/nginx-dichvudiscord.xyz.conf /etc/nginx/sites-available/dichvudiscord.xyz
sudo ln -sf /etc/nginx/sites-available/dichvudiscord.xyz /etc/nginx/sites-enabled/dichvudiscord.xyz
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d dichvudiscord.xyz -d www.dichvudiscord.xyz
```
