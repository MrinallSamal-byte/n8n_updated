# Single Droplet Deployment

This stack runs all core pieces on one DigitalOcean Droplet:

- public website UI
- n8n automation
- PostgreSQL
- HTTPS reverse proxy

It expects two DNS names pointed at the same droplet IP:

- `APP_HOST` for the public website
- `N8N_HOST` for the n8n editor and webhook host

## 1. Prepare the droplet

Use Ubuntu 24.04 or another recent Linux image.

Install Docker and the Docker Compose plugin:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo \"$VERSION_CODENAME\") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```

Log out and back in once so Docker works without `sudo`.

## 2. Point DNS

Create A records for both hostnames and point them to the droplet public IP:

- `app.example.com`
- `n8n.example.com`

HTTPS depends on those DNS records resolving correctly before Caddy starts.

## 3. Configure environment

Copy the example env file:

```bash
cp .env.example .env
```

Set real values in `.env`:

- `APP_HOST`
- `N8N_HOST`
- `LETSENCRYPT_EMAIL`
- `POSTGRES_PASSWORD`
- `N8N_ENCRYPTION_KEY`

Keep `GENERIC_TIMEZONE=Asia/Kolkata` unless you want another timezone.

## 4. Start the stack

```bash
docker compose up -d --build
```

This starts:

- `postgres`
- `n8n`
- `website`
- `caddy`

## 5. Open n8n and create the owner account

Visit:

```text
https://YOUR_N8N_HOST
```

Complete the first-run n8n owner setup in the browser.

## 6. Import the workflow JSON

The workflow file is already mounted into the n8n container at:

```text
/imports/shramsaathi-workflow.json
```

You can import it either from the n8n UI or from the CLI:

```bash
docker compose exec n8n n8n import:workflow --input=/imports/shramsaathi-workflow.json
```

After import:

- open the workflow in n8n
- attach the correct PostgreSQL credential
- attach the OpenRouter credential
- save it
- activate it

## 7. Initialize the database tables

Run the manual DB initialization path once inside the imported workflow so all required tables exist.

## 8. Verify the public website

Visit:

```text
https://YOUR_APP_HOST
```

Leave the base URL field blank.

The website will use its internal proxy to talk to n8n at `http://n8n:5678`.

## 9. Update and restart later

```bash
docker compose pull
docker compose up -d --build
```

## 10. Useful commands

Show running containers:

```bash
docker compose ps
```

View logs:

```bash
docker compose logs -f website
docker compose logs -f n8n
docker compose logs -f caddy
docker compose logs -f postgres
```

Restart only one service:

```bash
docker compose restart website
docker compose restart n8n
```

## Notes

- The public website has no login.
- n8n still uses its own normal user login and should stay on the separate `N8N_HOST`.
- The workflow JSON still must be imported into n8n once. The website alone is not enough.
