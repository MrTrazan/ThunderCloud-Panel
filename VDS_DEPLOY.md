# ThunderCloud (Hyper V1) — VDS & boxd Deployment Guide

This repository ships with **prebuilt frontend assets** in `public/assets/` (`manifest.json` + hashed bundles) and Minecraft server artwork in `public/themes/thundercloud/images/`, so **Node/Yarn is NOT required on your VDS**.

## Requirements
- Fresh **Debian 12/13** or **Ubuntu 22.04/24.04** VDS (or **boxd** cloud VM) with root / sudo access
- Recommended: 2+ vCPU, 2+ GB RAM
- Domain pointing to your VDS IP (A record) for Let's Encrypt HTTPS, OR an external HTTPS proxy (boxd `*.boxd.sh`, Cloudflare Proxy, Caddy)

## 1. Upload & Install
Upload the project folder (skipping `node_modules/` and `.git/`) to `/root/thundercloud` on your VDS, then run:

```bash
sudo chmod +x /root/thundercloud/install.sh
sudo bash /root/thundercloud/install.sh
```

> Tip: `/root` is mode `0700` on Ubuntu/Debian, so invoke `sudo bash /root/thundercloud/install.sh` directly rather than `cd /root/thundercloud` as a non-root user.

What `install.sh` sets up automatically:
- PHP 8.3 + required extensions, MariaDB, Redis, Nginx, `cron`, and Composer
- Copies the panel to `/var/www/pterodactyl` (excluding `node_modules`, `.git`, and log files)
- Generates `.env` with `APP_NAME=ThunderCloud`, random `DB_PASSWORD`, random `HASHIDS_SALT`, and Redis cache/session/queue
- Detects `*.boxd.sh` automatically (sets `APP_URL=https://...` and `TRUSTED_PROXIES=*`, skips Certbot, serves port `80` `default_server`)
- Prompts HTTPS mode (`1` Let's Encrypt Certbot, `2` external reverse proxy like Cloudflare/boxd/Caddy, `3` plain HTTP)
- Runs `composer install --no-dev --no-interaction --optimize-autoloader` and `php artisan migrate --seed --force`
- Prompts you to create the initial **Admin account** (`php artisan p:user:make`)
- Configures systemd queue worker (`pteroq.service`), root `schedule:run` crontab, Nginx (`listen 80 default_server`), writable `public/themes/thundercloud/uploads/`, and optional Let's Encrypt HTTPS
- On re-runs when `.env` already exists, backs up `.env`, runs updates/migrations/cache clears, and **auto-repairs** missing `pterodactyl.conf`, `pteroq.service`, `schedule:run` crontab, or `TRUSTED_PROXIES` for `*.boxd.sh` without overwriting credentials or database data

## 2. Firewall & Ports
```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
# If Wings daemon runs on the same VDS:
sudo ufw allow 8080/tcp
sudo ufw allow 2022/tcp
```

## 3. Post-Install Checklist & Routes
1. **Admin Panel**: Sign in as a `rootAdmin` account and click the top-right **Settings Gear** icon (or open `/admin`). Non-admin users never see the Gear icon and are blocked server-side by `AdminAuthenticate`.
2. **Admin Theme**: `/admin/theme` — database-backed (`settings::hyper:prefs`) logo mode (`Artwork only`, `Text only`, `Artwork and text`), dark/light logo upload, 17 Hyper V1 preset colors + custom hex, aurora/stars/3D globe toggles, custom background image/video, Discord/Billing/Knowledgebase links, and footer copyright text.
3. **Addon Manager**: `/admin/addons` — global toggles for `Allow Username Change`, `Allow Email Change`, `User Registration` (enforced server-side on `/auth/register`), `3D Flip Server Cards`, `Server Sorter Bar`, `Demo Mode`, and `Cloudflare Turnstile` placeholders.
4. **PANEL-UPDATE**: `/admin/update` — compares your installed build / `.thundercloud-version` stamp against `https://github.com/MrTrazan/ThunderCloud-Panel` (`main` branch).
5. **Monitoring & Logs**:
   - **Admin Logs**: `/admin/logs/admin` — filterable audit log stream (`admin:theme.*`, `admin:addons.*`, `admin:server.create`, and activity events)
   - **Server Overloads**: `/admin/overloads` — live CPU/RAM/Disk threshold monitor across nodes with fast Wings timeouts and 15s caching
   - **Server Create Logs**: `/admin/logs/servers` — creation history with creator metadata, node/address, limits, and status
5. **SMTP / Mail**: Configure mail settings inside `/admin/settings/mail` (or `.env`) so password resets and welcome emails send cleanly.
6. **reCAPTCHA**: Replace the default demo site/secret keys inside `/admin/settings/advanced` with your own Google reCAPTCHA v2/Enterprise keys to remove the quota banner.
7. **Auth routes**:
   - Login: `/auth/login`
   - Register: `/auth/register` (controlled server-side by `User Registration` in `/admin/addons`, creates non-admin users with `root_admin = false`)
8. **Wings**: Create a Location + Node in `/admin`, install Wings, and connect it to your panel.

## 4. Rebuilding Frontend Assets (only if you edit TypeScript/CSS)
On a dev machine (Node 22+):
```bash
yarn install --frozen-lockfile
npx tsc --noEmit
npx webpack --mode production
```
Then upload the updated `public/assets/` folder to `/var/www/pterodactyl/public/assets/` and run:
```bash
sudo chown -R www-data:www-data /var/www/pterodactyl/public/assets
sudo chmod -R 755 /var/www/pterodactyl/public/assets
```

## 5. Security & Persistence Notes
- Theme colors, logo branding, effects, links, copyright text, and addon toggles are stored **server-side in the database** (`settings` table under `settings::hyper:prefs`) and cached client-side in `localStorage` (`hyper-v1-prefs`) for zero-flash hydration.
- All `/admin/*` pages (including `/admin/theme`, `/admin/addons`, `/admin/logs/admin`, `/admin/overloads`, and `/admin/logs/servers`) are enforced server-side by Pterodactyl's `AdminAuthenticate` middleware.
- `POST /auth/register` is protected by rate limiting (`throttle:authentication`), `recaptcha` middleware, and the server-side `allowUserRegistration` check, and hardcodes `root_admin => false`.
- `Cloudflare Turnstile` fields in `Addon Settings` are configuration placeholders only; server-side Turnstile verification requires backend middleware/keys in `.env`.
