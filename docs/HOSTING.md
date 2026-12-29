# Hosting- & Deployment-Anleitung für den IT-Admin

**Projekt:** Eintracht Dachau-Karlsfeld Handball – Website (`EDK-Website`)  
**Repository:** `https://github.com/thomassiglstetter-lab/EDK-Website.git` (Branch: `main`)  
**Tech-Stack:** Next.js `16.5.3` (App Router), React `19`, TypeScript, Node.js `>= 20`, Nodemailer `11`, Supabase (REST + Storage)

> **Wichtig – warum bleibt Supabase bei jeder Option verbunden?**  
> Alle dynamischen Inhalte (News, Teams, Trainer, Spielberichte, Sponsoren, Kontakt-Kategorien, Posteingang, SMTP-Config, nuLiga-Spiele/Tabellen und hochgeladene Bilder) liegen **extern in Supabase** – nicht auf dem Webserver. Solange die 5 Environment-Variablen korrekt gesetzt sind und der Server ausgehende HTTPS-Verbindungen (`443`) zu `*.supabase.co`, `bhv-handball.liga.nu` und dem SMTP-Server erlaubt, gehen **keine Daten verloren**.

> **Hinweis:** Reines PHP-/Shared-Hosting (nur FTP) funktioniert **nicht**. Die Website benötigt einen **laufenden Node.js-Prozess** für API-Routen (`/api/*`), serverseitige Admin-Authentifizierung, SMTP-Versand (`nodemailer`), Bild-Uploads und den Hintergrund-Worker (`src/instrumentation.ts` für den automatischen nuLiga-Sync).

---

## Überblick: Pflicht-Environment-Variablen (für alle Optionen)

Diese 5 Variablen **müssen** auf dem Zielsystem als Environment-Variablen gesetzt sein. Die echten Werte werden **separat über einen sicheren Kanal** übergeben (z. B. Passwortmanager oder verschlüsselter Link) und dürfen **niemals** ins Git-Repository committed werden.

| Variable | Pflicht | Beschreibung |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ja | URL des Supabase-Projekts (`https://<projekt-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ja | Öffentlicher Supabase-Key (durch RLS auf öffentliche Keys beschränkt) |
| `SUPABASE_SERVICE_ROLE_KEY` | Ja | Serverseitiger Admin-Key (umgeht RLS; **streng geheim!**) |
| `ADMIN_PASSCODE` | Ja | Passwort für den Login unter `/admin` (wird mit `timingSafeEqual` geprüft) |
| `ADMIN_SESSION_SECRET` | Ja | Zufälliger String (min. 32 Zeichen, z. B. `openssl rand -hex 32`) für `HttpOnly`-Session-Cookies |

> **Achtung – E-Mail-DNS nicht anfassen!**  
> Wenn die Vereinsdomain (z. B. `handballeintracht.de`) umgeroutet wird, dürfen **MX-, SPF-, DKIM- und DMARC-Einträge** keinesfalls gelöscht oder überschrieben werden – sonst bricht der E-Mail-Empfang/-Versand ab. Nur **`A`**, **`AAAA`** bzw. **`CNAME`** für die Website anpassen.

---

## Option 1: Nur Domain auf bestehendes Vercel-Hosting routen *(Empfohlen)*

**Aufwand:** ~10 Minuten | **Wartung:** minimal | **Ausfallzeit:** keine  
Die Website bleibt auf Vercel gehostet, inkl. automatischer Deployments bei jedem `git push` auf `main`, automatischem SSL/TLS-Zertifikat und CDN.

### Schritte
1. **Environment-Variablen in Vercel hinterlegen** *(einmalig vor dem Umschalten)*:
   - Vercel Dashboard → Projekt `edk-website` → **Settings → Environment Variables**
   - Alle 5 Variablen aus der Tabelle oben für **Production** eintragen (oder `.env.local` importieren) und **Save** klicken.
   - Anschließend unter **Deployments → letztes Deployment → `⋯` → Redeploy**.
   - Kurz prüfen, dass auf der Vercel-Preview-/Production-URL alle News, die 14 Teams/Trainer und der `/admin`-Login funktionieren.
2. **Eigene Domain in Vercel hinzufügen:**
   - **Settings → Domains → Add** → z. B. `handballeintracht.de` und `www.handballeintracht.de` eintragen.
   - Vercel zeigt daraufhin exakt die benötigten DNS-Einträge an.
3. **DNS-Einträge beim Domain-Provider setzen:**
   - Apex-Domain (`@`): **`A`-Record** auf die von Vercel angezeigte IP-Adresse (üblicherweise `76.76.21.21`)
   - Subdomain (`www`): **`CNAME`-Record** auf `cname.vercel-dns.com` (bzw. den exakt von Vercel angezeigten Wert)
   - Vorhandene `MX`-/Mail-Records unverändert lassen!
4. **SSL & Weiterleitung prüfen:**
   - Vercel stellt nach DNS-Propagierung automatisch Let's-Encrypt-Zertifikate aus und leitet `www` ↔ Apex sauber um.

**Vorteile:** Zero-Ops, geringe laufende Kosten, automatische Deployments, hohe Ausfallsicherheit.  
**Nachteile:** Hosting läuft in der Vercel-Cloud (nicht auf dem eigenen Server).

---

## Option 2: Komplett auf eigenem Linux-Webserver / VPS hosten (Node.js + PM2 + Nginx)

**Aufwand:** ~30–60 Minuten | **Wartung:** mittel (OS-/Node-Updates)  
Ideal, wenn die Website vollständig auf der eigenen Infrastruktur (z. B. Ubuntu/Debian-VPS) laufen soll.

### Voraussetzungen auf dem Server
- Ubuntu 22.04/24.04 oder Debian 12
- **Node.js `>= 20` LTS** (empfohlen `22 LTS`)
- **Nginx** (oder Caddy) als Reverse Proxy mit HTTPS (Let's Encrypt / Certbot)
- Ausgehende Ports offen: `443/tcp` (Supabase, nuLiga), `465/tcp` oder `587/tcp` (SMTP)

### Schritte
1. **Node.js & PM2 installieren:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs git nginx certbot python3-certbot-nginx
   sudo npm install -g pm2
   ```
2. **Repository klonen:**
   ```bash
   sudo mkdir -p /var/www/edk-website
   sudo chown -R $USER:$USER /var/www/edk-website
   git clone https://github.com/thomassiglstetter-lab/EDK-Website.git /var/www/edk-website
   cd /var/www/edk-website
   ```
3. **Environment-Variablen anlegen (`.env.local`):**
   ```bash
   cat << 'EOF' > /var/www/edk-website/.env.local
   NEXT_PUBLIC_SUPABASE_URL="https://<projekt-ref>.supabase.co"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="<anon-key>"
   SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
   ADMIN_PASSCODE="<starkes-admin-passwort>"
   ADMIN_SESSION_SECRET="<mindestens-32-zeichen-zufall>"
   EOF
   chmod 600 /var/www/edk-website/.env.local
   ```
4. **Abhängigkeiten installieren & Production-Build erstellen:**
   ```bash
   npm ci
   npm run build
   ```
5. **App mit PM2 starten & Autostart aktivieren:**
   ```bash
   NODE_ENV=production pm2 start npm --name "edk-website" -- start -- -p 3000
   pm2 save
   pm2 startup
   ```
6. **Nginx Reverse Proxy einrichten** (`/etc/nginx/sites-available/edk-website`):
   ```nginx
   server {
       listen 80;
       server_name handballeintracht.de www.handballeintracht.de;

       client_max_body_size 16M; # für Bild-Uploads (max. 15 MB)

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```
   Aktivieren & HTTPS-Zertifikat ausstellen:
   ```bash
   sudo ln -s /etc/nginx/sites-available/edk-website /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d handballeintracht.de -d www.handballeintracht.de
   ```
7. **Updates einspielen (Workflow für später):**
   ```bash
   cd /var/www/edk-website
   git pull origin main
   npm ci
   npm run build
   pm2 restart edk-website
   ```

> **Tipps:**  
> - `client_max_body_size 16M;` in Nginx ist nötig, sonst werden Bild-Uploads über `/api/upload` (Standard-Limit `1 MB`) mit HTTP `413` abgelehnt.  
> - `X-Forwarded-For` / `X-Real-IP` müssen gesetzt sein, damit das eingebaute Rate-Limiting für Login & Kontaktformular pro Client-IP funktioniert.

**Vorteile:** Volle Kontrolle, EU-Rechenzentrum, kein Vendor-Lock-in, der nuLiga-Auto-Sync-Worker läuft durchgehend im Node-Prozess.  
**Nachteile:** Eigene Verantwortung für Server-Updates, Backups, Monitoring und SSL-Erneuerung.

---

## Option 3: Docker / Docker Compose auf dem eigenen Server

**Aufwand:** ~20–30 Minuten | **Wartung:** niedrig bis mittel  
Ideal, wenn auf dem Server bereits Docker-Container (z. B. mit Traefik, Caddy oder Nginx Proxy Manager) laufen.

### `Dockerfile` (im Projektstamm anlegen)
```dockerfile
FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=base /app/package.json /app/package-lock.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/.next ./.next
COPY --from=base /app/public ./public
COPY --from=base /app/src/data ./src/data
COPY --from=base /app/next.config.mjs ./next.config.mjs

EXPOSE 3000
CMD ["npm", "run", "start", "--", "-p", "3000", "-H", "0.0.0.0"]
```

### `docker-compose.yml`
```yaml
services:
  edk-website:
    build: .
    container_name: edk-website
    restart: unless-stopped
    env_file:
      - .env.local
    ports:
      - "127.0.0.1:3000:3000"
```

Starten & aktualisieren:
```bash
docker compose up -d --build
```
*(Den Reverse Proxy inkl. HTTPS und `client_max_body_size 16M` wie in Option 2 vor `127.0.0.1:3000` schalten.)*

**Vorteile:** Reproduzierbare Builds, saubere Isolation, schneller Rollback.  
**Nachteile:** Docker muss auf dem Server betrieben werden; `.env.local` sicher mit `chmod 600` auf dem Host ablegen.

---

## Option 4: Self-Hosted PaaS (Coolify) oder EU-PaaS (Railway / Render)

**Aufwand:** ~15–20 Minuten | **Wartung:** gering  
Guter Mittelweg zwischen Option 1 (Vercel) und Option 2 (VPS) – insbesondere wenn **DSGVO / Serverstandort Deutschland** gewünscht ist:

- **Coolify** (Open-Source Vercel-Alternative) auf einem kleinen VPS installieren.
- GitHub-Repository `thomassiglstetter-lab/EDK-Website` (Branch `main`) verbinden.
- Die 5 Environment-Variablen in der Coolify-UI eintragen.
- Domain eintragen → Coolify baut automatisch via Node/Nixpacks oder Dockerfile, richtet Let's-Encrypt-SSL ein und deployt bei jedem `git push` neu.

**Vorteile:** Auto-Deploy wie bei Vercel, aber komplett auf eigener EU-Hardware.

---

## Vergleich der Optionen

| Option | Aufwand | Betrieb/Wartung | Auto-Deploy via Git | EU-/Eigenhosting | Empfehlung |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. Domain → Vercel** | Sehr gering | Minimal | Ja | Nein (Vercel Edge) | Beste Wahl für schnellen, wartungsfreien Betrieb |
| **2. Eigener Server (PM2 + Nginx)** | Mittel | Mittel | Manuell (`git pull`) | Ja | Beste Wahl bei vorhandenem Linux-VPS |
| **3. Docker Compose** | Mittel | Niedrig–Mittel | Optional (CI/CD) | Ja | Beste Wahl bei bestehender Docker-Infrastruktur |
| **4. Coolify / EU-PaaS** | Gering–Mittel | Gering | Ja | Ja (z. B. DE) | Bester Kompromiss aus Komfort & DSGVO/Kontrolle |

---

## Sicherheits- & Go-Live-Checkliste (für alle Optionen)

- [ ] **Keine Secrets in Git:** `.env.local` bleibt durch `.gitignore` lokal; Werte werden verschlüsselt/per Passwortmanager übergeben.
- [ ] **Startseite prüfen:** Werden der aktuelle News-Artikel und die **14 echten Teams** inkl. korrekter Trainer aus Supabase geladen (und nicht die alten lokalen Fallback-Dateien)?
- [ ] **Admin-Login testen:** `/admin` aufrufen → mit `ADMIN_PASSCODE` anmelden → Cookie wird als `HttpOnly`, `SameSite=Lax`, `Secure` gesetzt.
- [ ] **Datenschutz-Check API:** Anonym (ohne Login) `GET /api/contact` aufrufen → **darf weder `smtp` noch `messages` enthalten**, nur öffentliche Kategorien.
- [ ] **Kontaktformular & SMTP testen:** Testanfrage abschicken → Eingang im `/admin`-Postfach und Mail-Zustellung prüfen.
- [ ] **Supabase RLS bestätigt:** Anonymer Zugriff auf `site_data` zeigt nur öffentliche Keys (kein `contact_settings` / `contact_messages`).
- [ ] **Uploads testen:** Im Admin ein Testbild hochladen und wieder löschen (prüft `client_max_body_size` und Supabase Storage).
- [ ] **nuLiga-Sync prüfen:** `/api/matches` liefert aktuelle Spiele und Tabellen.
- [ ] **E-Mail-Zustellung der Vereinsdomain prüfen:** `MX`-/Mail-Records weiterhin aktiv und funktionsfähig.
- [ ] **Key-Rotation (empfohlen):** Falls alte Supabase-Keys oder das SMTP-Passwort früher im Umlauf waren, rotieren und im Zielsystem aktualisieren.
