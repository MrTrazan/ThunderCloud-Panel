#!/usr/bin/env bash
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/MrTrazan/ThunderCloud-Panel.git}"
REPO_BRANCH="${REPO_BRANCH:-main}"
PANEL_DIR="${PANEL_DIR:-/var/www/pterodactyl}"
PHP_VERSION="8.3"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script as root: sudo bash install.sh" >&2
  exit 1
fi

if ! command -v apt-get >/dev/null 2>&1; then
  echo "This installer supports Debian/Ubuntu (apt-get)." >&2
  exit 1
fi

HAS_SYSTEMD=0
if [[ -d /run/systemd/system ]]; then
  HAS_SYSTEMD=1
fi

START_TS="$(date +%s)"
STEP_NUM=0
TOTAL_STEPS=7

elapsed() {
  local secs=$(( $(date +%s) - START_TS ))
  printf "%02d:%02d" $((secs / 60)) $((secs % 60))
}

step() {
  local label="$1"
  local est="$2"
  STEP_NUM=$((STEP_NUM + 1))
  echo ""
  echo "==> [${STEP_NUM}/${TOTAL_STEPS}] ${label} (est. ${est} | elapsed $(elapsed))"
}

log_act() {
  echo "    [$(elapsed)] $*"
}

trap 'echo "    [ERROR line ${LINENO}] Command failed: ${BASH_COMMAND}" >&2' ERR

prompt_tty() {
  local prompt_text="$1"
  local default_val="${2:-}"
  local reply=""
  if [[ -r /dev/tty ]]; then
    read -r -p "${prompt_text}" reply </dev/tty
  else
    reply="${default_val}"
  fi
  echo "${reply:-$default_val}"
}

strip_url() {
  local raw="$1"
  raw="${raw#http://}"
  raw="${raw#https://}"
  raw="${raw%%/*}"
  echo "${raw}"
}

set_env_value() {
  local env_file="$1"
  local key="$2"
  local value="$3"
  php -r '
    $file = $argv[1];
    $key = $argv[2];
    $val = $argv[3];
    $needsQuotes = preg_match("/[\s#\"'\''\\\\]/", $val) === 1;
    $formatted = $needsQuotes ? "\"" . addcslashes($val, "\\\"") . "\"" : $val;
    $content = file_exists($file) ? file_get_contents($file) : "";
    $pattern = "/^" . preg_quote($key, "/") . "=.*/m";
    $line = $key . "=" . $formatted;
    if (preg_match($pattern, $content) === 1) {
      $content = preg_replace($pattern, str_replace(["\\", "$"], ["\\\\", "\\$"], $line), $content);
    } else {
      $content = rtrim($content) . "\n" . $line . "\n";
    }
    file_put_contents($file, $content);
  ' "${env_file}" "${key}" "${value}"
}

ensure_service() {
  local svc="$1"
  if [[ "${HAS_SYSTEMD}" -eq 1 ]]; then
    systemctl enable --now "${svc}" 2>/dev/null || service "${svc}" start 2>/dev/null || true
  else
    service "${svc}" start 2>/dev/null || true
  fi
}

write_version_stamp() {
  local src_dir="${1:-${PANEL_DIR}}"
  local install_source="${2:-installer}"
  local commit=""
  local msg=""
  local cdate=""
  if [[ -d "${src_dir}/.git" ]] && command -v git >/dev/null 2>&1; then
    commit="$(git -C "${src_dir}" rev-parse HEAD 2>/dev/null || true)"
    msg="$(git -C "${src_dir}" log -1 --pretty=%s 2>/dev/null || true)"
    cdate="$(git -C "${src_dir}" log -1 --pretty=%cI 2>/dev/null || true)"
  elif command -v curl >/dev/null 2>&1 && command -v php >/dev/null 2>&1; then
    local api_json=""
    api_json="$(curl -fsSL --connect-timeout 5 --max-time 10 -H "User-Agent: ThunderCloud-Installer" "https://api.github.com/repos/MrTrazan/ThunderCloud-Panel/commits/${REPO_BRANCH}" 2>/dev/null || true)"
    if [[ -n "${api_json}" ]]; then
      commit="$(php -r '$d=json_decode($argv[1],true); echo $d["sha"] ?? "";' "${api_json}" 2>/dev/null || true)"
      msg="$(php -r '$d=json_decode($argv[1],true); echo strtok((string)($d["commit"]["message"] ?? ""), "\r\n");' "${api_json}" 2>/dev/null || true)"
      cdate="$(php -r '$d=json_decode($argv[1],true); echo $d["commit"]["author"]["date"] ?? "";' "${api_json}" 2>/dev/null || true)"
    fi
  fi
  php -r '
    $out = [
      "commit" => $argv[1],
      "short_commit" => $argv[1] !== "" ? substr($argv[1], 0, 7) : "",
      "message" => $argv[2],
      "commit_date" => $argv[3],
      "installed_at" => gmdate("c"),
      "branch" => $argv[4],
      "repo" => "https://github.com/MrTrazan/ThunderCloud-Panel",
      "source" => $argv[5],
    ];
    file_put_contents($argv[6] . "/.thundercloud-version", json_encode($out, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
  ' "${commit}" "${msg}" "${cdate}" "${REPO_BRANCH}" "${install_source}" "${PANEL_DIR}" || true
}

MYSQL_SOCK=""
start_mariadb() {
  if mariadb -u root -e "SELECT 1" >/dev/null 2>&1; then
    return 0
  fi
  if [[ -S /tmp/mysqld.sock ]] && mariadb -u root --socket=/tmp/mysqld.sock -e "SELECT 1" >/dev/null 2>&1; then
    MYSQL_SOCK="/tmp/mysqld.sock"
    return 0
  fi

  mkdir -p /run/mysqld /tmp/mysqld
  chown -R mysql:mysql /run/mysqld /var/lib/mysql 2>/dev/null || true
  chmod 775 /run/mysqld 2>/dev/null || true
  ensure_service mariadb

  if mariadb -u root -e "SELECT 1" >/dev/null 2>&1; then
    return 0
  fi

  echo "==> Retrying MariaDB with /tmp/mysqld.sock (container fallback)..."
  pkill -x mariadbd >/dev/null 2>&1 || true
  pkill -x mysqld >/dev/null 2>&1 || true
  sleep 1
  MYSQL_SOCK="/tmp/mysqld.sock"
  rm -f "${MYSQL_SOCK}" /tmp/mysqld.pid
  nohup mariadbd --user=root --datadir=/var/lib/mysql --socket="${MYSQL_SOCK}" --pid-file=/tmp/mysqld.pid --bind-address=127.0.0.1 --port=3306 --skip-name-resolve >/tmp/mariadb.log 2>&1 &

  for _ in $(seq 1 20); do
    if mariadb -u root --socket="${MYSQL_SOCK}" -e "SELECT 1" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done

  echo "MariaDB failed to start. Log tail:" >&2
  tail -n 30 /tmp/mariadb.log >&2 || true
  exit 1
}

ensure_packages() {
  local is_sandbox="$1"
  export DEBIAN_FRONTEND=noninteractive

  # Prevent overlayfs cross-device-link error when upgrading pre-mounted binaries like git
  if [[ "${is_sandbox}" -eq 1 ]] && command -v git >/dev/null 2>&1; then
    apt-mark hold git >/dev/null 2>&1 || true
  fi
  dpkg --configure -a || true

  apt-get update -y

  local base_pkgs=()
  command -v curl >/dev/null 2>&1 || base_pkgs+=(curl)
  command -v git >/dev/null 2>&1 || base_pkgs+=(git)
  command -v unzip >/dev/null 2>&1 || base_pkgs+=(unzip)
  command -v tar >/dev/null 2>&1 || base_pkgs+=(tar)
  command -v openssl >/dev/null 2>&1 || base_pkgs+=(openssl)
  command -v gpg >/dev/null 2>&1 || base_pkgs+=(gnupg)
  command -v crontab >/dev/null 2>&1 || base_pkgs+=(cron)
  command -v lsb_release >/dev/null 2>&1 || base_pkgs+=(lsb-release)
  command -v add-apt-repository >/dev/null 2>&1 || base_pkgs+=(software-properties-common)
  base_pkgs+=(ca-certificates apt-transport-https)

  apt-get install -y --no-upgrade "${base_pkgs[@]}"

  local os_id
  os_id="$(. /etc/os-release && echo "${ID}")"

  if [[ "${os_id}" == "ubuntu" ]]; then
    if ! compgen -G "/etc/apt/sources.list.d/ondrej-ubuntu-php*.list" >/dev/null && ! compgen -G "/etc/apt/sources.list.d/ondrej-ubuntu-php*.sources" >/dev/null; then
      add-apt-repository -y ppa:ondrej/php
    fi
  else
    if [[ ! -f /etc/apt/sources.list.d/sury-php.list ]]; then
      curl -fsSL https://packages.sury.org/php/apt.gpg | gpg --dearmor -o /usr/share/keyrings/sury-php.gpg
      echo "deb [signed-by=/usr/share/keyrings/sury-php.gpg] https://packages.sury.org/php/ $(lsb_release -sc) main" > /etc/apt/sources.list.d/sury-php.list
    fi
  fi

  apt-get update -y
  local stack_pkgs=(
    "php${PHP_VERSION}"
    "php${PHP_VERSION}-cli"
    "php${PHP_VERSION}-common"
    "php${PHP_VERSION}-gd"
    "php${PHP_VERSION}-mysql"
    "php${PHP_VERSION}-mbstring"
    "php${PHP_VERSION}-bcmath"
    "php${PHP_VERSION}-xml"
    "php${PHP_VERSION}-fpm"
    "php${PHP_VERSION}-curl"
    "php${PHP_VERSION}-zip"
    "php${PHP_VERSION}-intl"
    "php${PHP_VERSION}-redis"
    "mariadb-server"
    "redis-server"
  )
  if [[ "${is_sandbox}" -eq 0 ]]; then
    stack_pkgs+=("nginx")
  fi
  apt-get install -y "${stack_pkgs[@]}"

  start_mariadb
  ensure_service redis-server
  ensure_service cron
  if [[ "${is_sandbox}" -eq 0 ]]; then
    ensure_service "php${PHP_VERSION}-fpm"
    ensure_service nginx
  fi

  if ! command -v composer >/dev/null 2>&1; then
    echo "==> Installing Composer..."
    curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
  fi
}

extract_env_host() {
  local env_file="$1"
  if [[ ! -f "${env_file}" ]]; then
    echo "_"
    return
  fi
  local raw=""
  raw="$(grep -E '^APP_URL=' "${env_file}" | head -n 1 | cut -d= -f2- | tr -d "\"'\r" || true)"
  local host=""
  host="$(strip_url "${raw}")"
  echo "${host:-_}"
}

setup_queue_and_cron() {
  local is_sandbox="$1"
  if [[ "${is_sandbox}" -eq 1 || "${HAS_SYSTEMD}" -eq 0 ]]; then
    log_act "Starting background queue worker (log: /tmp/pteroq.log)"
    pkill -f "artisan queue:work" >/dev/null 2>&1 || true
    nohup php "${PANEL_DIR}/artisan" queue:work --queue=high,standard,low --sleep=3 --tries=3 >/tmp/pteroq.log 2>&1 &
    return
  fi

  log_act "Writing file: /etc/systemd/system/pteroq.service"
  cat > /etc/systemd/system/pteroq.service <<EOF
[Unit]
Description=Pterodactyl Queue Worker
After=redis-server.service

[Service]
User=www-data
Group=www-data
Restart=always
ExecStart=/usr/bin/php ${PANEL_DIR}/artisan queue:work --queue=high,standard,low --sleep=3 --tries=3
StartLimitInterval=180
StartLimitBurst=30
RestartSec=5s

[Install]
WantedBy=multi-user.target
EOF

  systemctl daemon-reload
  systemctl enable --now pteroq.service

  log_act "Updating root crontab with schedule:run"
  local cron_line="* * * * * /usr/bin/php ${PANEL_DIR}/artisan schedule:run >> /dev/null 2>&1"
  local current_cron=""
  current_cron="$(crontab -l 2>/dev/null || true)"
  if ! grep -Fq "${PANEL_DIR}/artisan schedule:run" <<< "${current_cron}"; then
    (printf "%s\n%s\n" "${current_cron}" "${cron_line}" | sed '/^$/d') | crontab -
  fi
}

setup_nginx() {
  local fqdn="$1"
  local use_ssl="$2"
  local php_sock="/run/php/php${PHP_VERSION}-fpm.sock"

  local listen_ipv6=""
  if [[ -f /proc/net/if_inet6 ]]; then
    listen_ipv6="    listen [::]:80 default_server;"
  fi

  rm -f /etc/nginx/sites-enabled/default

  ensure_service "php${PHP_VERSION}-fpm"

  log_act "Writing file: /etc/nginx/sites-available/pterodactyl.conf"
  cat > /etc/nginx/sites-available/pterodactyl.conf <<EOF
server {
    listen 80 default_server;
${listen_ipv6}
    server_name ${fqdn};

    root ${PANEL_DIR}/public;
    index index.html index.htm index.php;
    charset utf-8;

    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    location ^~ /assets/ {
        expires 365d;
        add_header Cache-Control "public, immutable";
        access_log off;
        try_files \$uri =404;
    }

    location ~* \.(?:css|js|jpg|jpeg|gif|png|webp|ico|svg|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public";
        access_log off;
        try_files \$uri =404;
    }

    gzip on;
    gzip_vary on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript image/svg+xml;

    server_tokens off;
    access_log off;
    error_log  /var/log/nginx/pterodactyl.app-error.log error;

    client_max_body_size 100m;
    client_body_timeout 120s;

    sendfile on;

    location ~ \.php$ {
        fastcgi_split_path_info ^(.+\.php)(/.+)$;
        fastcgi_pass unix:${php_sock};
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param PHP_VALUE "upload_max_filesize = 100M \n post_max_size=100M";
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
        fastcgi_param HTTP_PROXY "";
        fastcgi_intercept_errors off;
        fastcgi_buffer_size 16k;
        fastcgi_buffers 4 16k;
        fastcgi_connect_timeout 300;
        fastcgi_send_timeout 300;
        fastcgi_read_timeout 300;
    }

    location ~ /\.ht {
        deny all;
    }
}
EOF

  log_act "Enabling symlink: /etc/nginx/sites-enabled/pterodactyl.conf"
  ln -sf /etc/nginx/sites-available/pterodactyl.conf /etc/nginx/sites-enabled/pterodactyl.conf
  nginx -t
  systemctl reload nginx || systemctl restart nginx

  if [[ "${use_ssl}" == "y" || "${use_ssl}" == "Y" ]]; then
    apt-get install -y certbot python3-certbot-nginx
    certbot --nginx -d "${fqdn}" --non-interactive --agree-tos --register-unsafely-without-email --redirect || {
      echo "Certbot did not complete. Check DNS for ${fqdn} and rerun: certbot --nginx -d ${fqdn}" >&2
    }
  fi
}

fix_permissions() {
  mkdir -p "${PANEL_DIR}/public/themes/thundercloud/uploads"
  log_act "Setting permissions: chown www-data ${PANEL_DIR}, chmod 755 storage bootstrap/cache public/assets public/themes"
  chown -R www-data:www-data "${PANEL_DIR}" 2>/dev/null || true
  chmod -R 755 "${PANEL_DIR}/storage" "${PANEL_DIR}/bootstrap/cache"
  [[ -d "${PANEL_DIR}/public/assets" ]] && chmod -R 755 "${PANEL_DIR}/public/assets" || true
  [[ -d "${PANEL_DIR}/public/themes" ]] && chmod -R 755 "${PANEL_DIR}/public/themes" || true
  [[ -d "${PANEL_DIR}/public/themes/thundercloud/uploads" ]] && chmod 775 "${PANEL_DIR}/public/themes/thundercloud/uploads" || true
}

SCRIPT_DIR=""
if [[ -n "${BASH_SOURCE[0]:-}" && -f "${BASH_SOURCE[0]}" ]]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi

if [[ -n "${SCRIPT_DIR}" && -f "${SCRIPT_DIR}/.env" && "${HAS_SYSTEMD}" -eq 0 ]]; then
  PANEL_DIR="${SCRIPT_DIR}"
fi

if [[ -f "${PANEL_DIR}/.env" ]]; then
  TOTAL_STEPS=5
  step "Backing up .env and pulling updates" "~5-15s"
  log_act "Writing file: ${PANEL_DIR}/.env.bak.$(date +%Y%m%d-%H%M%S)"
  cp "${PANEL_DIR}/.env" "${PANEL_DIR}/.env.bak.$(date +%Y%m%d-%H%M%S)"
  cd "${PANEL_DIR}"
  php artisan down || true

  if [[ -d "${PANEL_DIR}/.git" ]]; then
    log_act "Running: git fetch & pull origin ${REPO_BRANCH}"
    git -C "${PANEL_DIR}" remote set-url origin "${REPO_URL}" || true
    git fetch origin "${REPO_BRANCH}"
    git checkout "${REPO_BRANCH}"
    git pull --ff-only origin "${REPO_BRANCH}"
    write_version_stamp "${PANEL_DIR}" "git-update"
  else
    log_act "Pulling latest tarball from GitHub (${REPO_URL})..."
    TARBALL_URL="https://github.com/MrTrazan/ThunderCloud-Panel/archive/refs/heads/${REPO_BRANCH}.tar.gz"
    TMP_UPD_DIR="$(mktemp -d)"
    if curl -fSL --connect-timeout 15 --max-time 120 "${TARBALL_URL}" | tar -xz --strip-components=1 -C "${TMP_UPD_DIR}"; then
      tar -C "${TMP_UPD_DIR}" --exclude='./.env' --exclude='./storage' --exclude='./bootstrap/cache' --exclude='./public/themes/thundercloud/uploads' --exclude='./node_modules' --exclude='./.git' -cf - . | tar -C "${PANEL_DIR}" -xf -
      write_version_stamp "${PANEL_DIR}" "github-tarball-update"
    else
      echo "Warning: Could not download ${TARBALL_URL}; running Composer/artisan/repair steps on existing files." >&2
    fi
    rm -rf "${TMP_UPD_DIR}"
  fi

  step "Installing PHP packages (Composer)" "~20-60s"
  log_act "Writing packages into: ${PANEL_DIR}/vendor/"
  COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --optimize-autoloader --profile
  step "Running database migrations" "~5-15s"
  php artisan migrate --force
  step "Clearing caches and setting permissions" "~5s"
  php artisan view:clear
  php artisan route:clear
  php artisan config:clear
  php artisan cache:clear
  fix_permissions
  step "Verifying services, queue worker, and panel" "~5s"
  UPDATE_SANDBOX=0
  if [[ -n "${CODESANDBOX_SSE:-}" || -n "${CSB:-}" || "${HAS_SYSTEMD}" -eq 0 ]]; then
    UPDATE_SANDBOX=1
  fi
  if [[ "${UPDATE_SANDBOX}" -eq 0 ]]; then
    if [[ ! -f /etc/systemd/system/pteroq.service ]] || ! crontab -l 2>/dev/null | grep -Fq "${PANEL_DIR}/artisan schedule:run"; then
      log_act "Repairing missing pteroq.service / schedule:run crontab"
      setup_queue_and_cron 0
    else
      systemctl restart pteroq.service 2>/dev/null || true
    fi
    if [[ ! -L /etc/nginx/sites-enabled/pterodactyl.conf && ! -f /etc/nginx/sites-enabled/pterodactyl.conf ]]; then
      EXISTING_HOST="$(extract_env_host "${PANEL_DIR}/.env")"
      log_act "Repairing missing Nginx site (/etc/nginx/sites-enabled/pterodactyl.conf) for host '${EXISTING_HOST}'"
      setup_nginx "${EXISTING_HOST}" "n"
    else
      ensure_service "php${PHP_VERSION}-fpm"
      nginx -t && (systemctl reload nginx || systemctl restart nginx)
    fi
    if [[ "$(extract_env_host "${PANEL_DIR}/.env")" == *.boxd.sh ]] && ! grep -q '^TRUSTED_PROXIES=' "${PANEL_DIR}/.env"; then
      log_act "Setting TRUSTED_PROXIES=* for boxd HTTPS proxy"
      set_env_value "${PANEL_DIR}/.env" "TRUSTED_PROXIES" "*"
      php artisan config:clear
    fi
  fi
  php artisan queue:restart || true
  php artisan up
  echo "Done in $(elapsed)! ThunderCloud panel updated."
  echo "  Admin Panel:    /admin"
  echo "  Admin Theme:    /admin/theme"
  echo "  Addon Manager:  /admin/addons"
  echo "  PANEL-UPDATE:   /admin/update"
  echo "  Monitoring:     /admin/logs/admin | /admin/overloads | /admin/logs/servers"
  exit 0
fi

RAW_FQDN="$(prompt_tty "Panel domain or IP (e.g. panel.example.com): ")"
if [[ -z "${RAW_FQDN}" ]]; then
  echo "Domain or IP is required." >&2
  exit 1
fi

HAD_HTTPS=0
[[ "${RAW_FQDN}" == https://* ]] && HAD_HTTPS=1
FQDN="$(strip_url "${RAW_FQDN}")"

IS_SANDBOX=0
if [[ -n "${CODESANDBOX_SSE:-}" || -n "${CSB:-}" || "${FQDN}" == *.csb.app || "${HAS_SYSTEMD}" -eq 0 ]]; then
  IS_SANDBOX=1
fi

SANDBOX_PORT="${PORT:-50000}"
if [[ "${FQDN}" =~ -([0-9]+)\.csb\.app$ ]]; then
  SANDBOX_PORT="${BASH_REMATCH[1]}"
fi

USE_SSL="n"
EXTERNAL_PROXY=0
if [[ "${IS_SANDBOX}" -eq 1 ]]; then
  if [[ "${HAD_HTTPS}" -eq 1 || "${FQDN}" == *.csb.app ]]; then
    APP_URL="https://${FQDN}"
  else
    APP_URL="http://${FQDN}"
  fi
  PANEL_DIR="${PANEL_DIR:-/var/www/pterodactyl}"
  if [[ -n "${SCRIPT_DIR}" && -f "${SCRIPT_DIR}/artisan" ]]; then
    PANEL_DIR="${SCRIPT_DIR}"
  fi
  echo "==> Container/CodeSandbox detected — skipping Nginx/Certbot/systemd and serving on port ${SANDBOX_PORT}."
else
  APP_URL="http://${FQDN}"
  if [[ "${FQDN}" == *.boxd.sh ]]; then
    EXTERNAL_PROXY=1
    APP_URL="https://${FQDN}"
    echo "==> boxd.sh domain detected — configuring Nginx on port 80 behind boxd HTTPS proxy (TRUSTED_PROXIES=*)."
  elif [[ ! "${FQDN}" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "HTTPS mode:"
    echo "  1) Free Let's Encrypt SSL (Certbot on this VDS)"
    echo "  2) External HTTPS reverse proxy (Cloudflare / boxd / Caddy — skip Certbot)"
    echo "  3) Plain HTTP only"
    SSL_DEFAULT="1"
    [[ "${HAD_HTTPS}" -eq 1 ]] && SSL_DEFAULT="2"
    SSL_MODE="$(prompt_tty "Choose HTTPS mode [1/2/3] (default ${SSL_DEFAULT}): " "${SSL_DEFAULT}")"
    case "${SSL_MODE}" in
      2)
        EXTERNAL_PROXY=1
        APP_URL="https://${FQDN}"
        ;;
      3)
        APP_URL="http://${FQDN}"
        ;;
      *)
        USE_SSL="Y"
        APP_URL="https://${FQDN}"
        ;;
    esac
  fi
fi

DB_NAME="$(prompt_tty "Database name [panel]: " "panel")"
DB_USER="$(prompt_tty "Database username [pterodactyl]: " "pterodactyl")"
if [[ ! "${DB_NAME}" =~ ^[a-zA-Z0-9_]+$ || ! "${DB_USER}" =~ ^[a-zA-Z0-9_]+$ ]]; then
  echo "Database name and username may only contain letters, numbers, and underscores." >&2
  exit 1
fi
DB_PASS="$(openssl rand -hex 18)"

echo ""
echo "Estimated total time: ~1-2 min if PHP/MariaDB are already installed, ~3-6 min on a fresh server."
step "Installing system dependencies (PHP ${PHP_VERSION}, MariaDB, Redis, Composer)" "~1-3 min"
ensure_packages "${IS_SANDBOX}"

step "Preparing ThunderCloud panel in ${PANEL_DIR}" "~5-30s"
mkdir -p "${PANEL_DIR}"
if [[ -n "${SCRIPT_DIR}" && "${SCRIPT_DIR}" == "${PANEL_DIR}" ]]; then
  log_act "Already inside ${PANEL_DIR} — using existing files"
  write_version_stamp "${PANEL_DIR}" "local-install"
elif [[ -n "${SCRIPT_DIR}" && -f "${SCRIPT_DIR}/artisan" && "${SCRIPT_DIR}" != "${PANEL_DIR}" ]]; then
  log_act "Copying panel files: ${SCRIPT_DIR} -> ${PANEL_DIR} (excluding node_modules, .git, logs)"
  tar -C "${SCRIPT_DIR}" --exclude='./node_modules' --exclude='./.git' --exclude='./storage/logs/*.log' -cf - . | tar -C "${PANEL_DIR}" -xf -
  write_version_stamp "${SCRIPT_DIR}" "local-copy"
elif [[ -f "${PANEL_DIR}/artisan" ]]; then
  log_act "Reusing existing panel files in ${PANEL_DIR}"
  if [[ -d "${PANEL_DIR}/.git" && ! -f "${PANEL_DIR}/.env.example" ]]; then
    log_act "Pulling latest repo files into ${PANEL_DIR}..."
    git -C "${PANEL_DIR}" remote set-url origin "${REPO_URL}" || true
    GIT_TERMINAL_PROMPT=0 timeout 60 git -C "${PANEL_DIR}" pull --ff-only origin "${REPO_BRANCH}" || true
  fi
  write_version_stamp "${PANEL_DIR}" "reuse-install"
else
  if [[ -d "${PANEL_DIR}" && ! -f "${PANEL_DIR}/artisan" ]]; then
    log_act "Cleaning incomplete directory: ${PANEL_DIR}"
    rm -rf "${PANEL_DIR}"
    mkdir -p "${PANEL_DIR}"
  fi
  log_act "Trying fast shallow clone (timeout 60s): ${REPO_URL}"
  if ! GIT_TERMINAL_PROMPT=0 timeout 60 git clone --depth 1 --progress --branch "${REPO_BRANCH}" "${REPO_URL}" "${PANEL_DIR}"; then
    log_act "git clone failed or timed out — trying GitHub tarball download via curl..."
    rm -rf "${PANEL_DIR}"
    mkdir -p "${PANEL_DIR}"
    TARBALL_URL="https://github.com/MrTrazan/ThunderCloud-Panel/archive/refs/heads/${REPO_BRANCH}.tar.gz"
    if ! curl -fSL --connect-timeout 15 --max-time 120 "${TARBALL_URL}" | tar -xz --strip-components=1 -C "${PANEL_DIR}"; then
      echo "" >&2
      echo "ERROR: Could not download ${REPO_URL}." >&2
      echo "If the repo is PRIVATE, make it Public or run with a GitHub token:" >&2
      echo "  REPO_URL=https://YOUR_TOKEN@github.com/MrTrazan/ThunderCloud-Panel.git bash install.sh" >&2
      exit 1
    fi
    write_version_stamp "${PANEL_DIR}" "github-tarball"
  else
    write_version_stamp "${PANEL_DIR}" "git-clone"
  fi
fi

step "Configuring MariaDB database" "~5-15s"
log_act "Starting MariaDB service..."
start_mariadb
MYSQL_CLI=(mariadb -u root)
if [[ -n "${MYSQL_SOCK}" ]]; then
  log_act "Using MariaDB socket: ${MYSQL_SOCK} (log: /tmp/mariadb.log)"
  MYSQL_CLI=(mariadb -u root --socket="${MYSQL_SOCK}")
fi
log_act "Creating database '${DB_NAME}' and user '${DB_USER}'"
"${MYSQL_CLI[@]}" <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;
CREATE USER IF NOT EXISTS '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'127.0.0.1' WITH GRANT OPTION;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost' WITH GRANT OPTION;
FLUSH PRIVILEGES;
SQL

cd "${PANEL_DIR}"
log_act "Ensuring Laravel storage & cache directories exist"
mkdir -p "${PANEL_DIR}/storage/framework/sessions" "${PANEL_DIR}/storage/framework/views" "${PANEL_DIR}/storage/framework/cache/data" "${PANEL_DIR}/storage/logs" "${PANEL_DIR}/bootstrap/cache"
log_act "Copying file: ${PANEL_DIR}/.env.example -> ${PANEL_DIR}/.env"
cp .env.example .env

step "Installing PHP packages (Composer)" "~30-90s"
log_act "Installing vendor/ dependencies (showing package progress)..."
COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --optimize-autoloader --profile

step "Writing .env and generating app key" "~5s"
log_act "Generating APP_KEY in ${PANEL_DIR}/.env"
php artisan key:generate --force
log_act "Writing keys to ${PANEL_DIR}/.env: APP_NAME, APP_URL, DB_*, REDIS_*"
set_env_value "${PANEL_DIR}/.env" "APP_NAME" "ThunderCloud"
set_env_value "${PANEL_DIR}/.env" "APP_URL" "${APP_URL}"
set_env_value "${PANEL_DIR}/.env" "APP_ENVIRONMENT_ONLY" "false"
set_env_value "${PANEL_DIR}/.env" "DB_CONNECTION" "mysql"
set_env_value "${PANEL_DIR}/.env" "DB_HOST" "127.0.0.1"
set_env_value "${PANEL_DIR}/.env" "DB_PORT" "3306"
set_env_value "${PANEL_DIR}/.env" "DB_DATABASE" "${DB_NAME}"
set_env_value "${PANEL_DIR}/.env" "DB_USERNAME" "${DB_USER}"
set_env_value "${PANEL_DIR}/.env" "DB_PASSWORD" "${DB_PASS}"
set_env_value "${PANEL_DIR}/.env" "CACHE_DRIVER" "redis"
set_env_value "${PANEL_DIR}/.env" "SESSION_DRIVER" "redis"
set_env_value "${PANEL_DIR}/.env" "QUEUE_CONNECTION" "redis"
set_env_value "${PANEL_DIR}/.env" "REDIS_HOST" "127.0.0.1"
set_env_value "${PANEL_DIR}/.env" "REDIS_PORT" "6379"
HASH_SALT="$(openssl rand -hex 16)"
set_env_value "${PANEL_DIR}/.env" "HASHIDS_SALT" "${HASH_SALT}"
if [[ "${IS_SANDBOX}" -eq 1 || "${EXTERNAL_PROXY}" -eq 1 ]]; then
  log_act "Setting TRUSTED_PROXIES=* for HTTPS reverse proxy"
  set_env_value "${PANEL_DIR}/.env" "TRUSTED_PROXIES" "*"
fi

step "Running database migrations & seeds" "~10-30s"
log_act "Applying migrations and seeding nests/eggs..."
php artisan migrate --seed --force

step "Creating admin account, queue worker, and starting panel" "~10s"
if [[ -r /dev/tty ]]; then
  php artisan p:user:make </dev/tty
else
  echo "Skipping interactive user creation; run: php ${PANEL_DIR}/artisan p:user:make"
fi

fix_permissions
setup_queue_and_cron "${IS_SANDBOX}"

php artisan config:clear
php artisan route:clear
php artisan view:clear
php artisan cache:clear

if [[ "${IS_SANDBOX}" -eq 1 ]]; then
  echo ""
  echo "Installed in $(elapsed)! Open: ${APP_URL}"
  echo "Admin Panel:    ${APP_URL}/admin"
  echo "Admin Theme:    ${APP_URL}/admin/theme"
  echo "Addon Manager:  ${APP_URL}/admin/addons"
  echo "Starting Laravel server on 0.0.0.0:${SANDBOX_PORT} (Ctrl+C to stop)..."
  exec php artisan serve --host=0.0.0.0 --port="${SANDBOX_PORT}"
fi

echo "==> Configuring Nginx..."
setup_nginx "${FQDN}" "${USE_SSL}"
fix_permissions

echo ""
echo "Installed in $(elapsed)!"
echo "  Panel:            ${APP_URL}"
echo "  Login:            ${APP_URL}/auth/login"
echo "  Register:         ${APP_URL}/auth/register"
echo "  Admin Panel:      ${APP_URL}/admin"
echo "  Admin Theme:      ${APP_URL}/admin/theme"
echo "  Addon Manager:    ${APP_URL}/admin/addons"
echo "  PANEL-UPDATE:     ${APP_URL}/admin/update"
echo "  Admin Logs:       ${APP_URL}/admin/logs/admin"
echo "  Server Overloads: ${APP_URL}/admin/overloads"
echo "  Server Logs:      ${APP_URL}/admin/logs/servers"
echo "  Database:         ${DB_NAME} | User: ${DB_USER} (password stored in ${PANEL_DIR}/.env)"
if [[ ! -f "${PANEL_DIR}/public/assets/manifest.json" ]]; then
  echo "  WARNING: public/assets/manifest.json is missing — run yarn build:production!" >&2
fi
echo ""
echo "Next steps on your VDS:"
echo "  1. Allow firewall ports: ufw allow 22,80,443/tcp (plus 8080 & 2022 if Wings runs on this host)"
echo "  2. Log into ${APP_URL}/admin to configure mail/SMTP, locations, nodes, and Wings"
echo "  3. Customize colors, logo, effects & links inside /admin -> Admin Theme"
echo "  4. Manage registration & UI flags inside /admin -> Addon Manager"
