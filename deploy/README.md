# The public server

One small Linux server runs Necronomicon behind nginx, both in Docker. nginx handles HTTPS, rate limits, compression and caching. The index still comes from GitHub Pages, so nothing needs a backup.

## Set it up

You need a server (x86-64 or ARM64, 2 GB of memory is plenty) with [Docker](https://docs.docker.com/engine/install/), ports 80 and 443 open, and a domain whose DNS points at it.

```sh
git clone https://github.com/sxnzs/necronomicon.git && cd necronomicon/deploy
echo "DOMAIN=your.domain" > .env

# A free certificate. This needs port 80 to be unused, so do it before starting.
sudo docker run --rm -it -p 80:80 -v /etc/letsencrypt:/etc/letsencrypt certbot/certbot certonly --standalone -d your.domain

sudo docker compose up -d --build
python3 check.py https://your.domain
```

After a release, `docker compose pull` fetches the published image, and you can leave out `--build`.

## Renew the certificate

Certificates last 90 days. Run this every week, for example from root's crontab, in this folder:

```sh
docker run --rm -v /etc/letsencrypt:/etc/letsencrypt -v necronomicon-acme:/var/www/acme certbot/certbot renew --webroot -w /var/www/acme && docker compose exec nginx nginx -s reload
```

## Update it

```sh
git pull && sudo docker compose up -d --build && python3 check.py https://your.domain
```

## Watch it

Ask for `https://your.domain/api/v1/search?q=json` every few minutes. It answers 503 when the program is down or could not load the index. `docker compose logs` shows why.

## Limits

Each client may make:

| Address | Steady rate | Burst |
|---|---|---|
| `/mcp` | 120 a minute | 40 |
| `/api/v1/search`, `/api/v1/compare` | 60 a minute | 20 |
| `/grimoire.json`, `/api/v1/projects.json` | 6 a minute | 5 |
| Other `/api/v1/` addresses | 120 a minute | 40 |
| Website | 10 a second | 60 |

More than that gets status 429 with `Retry-After`. A client may hold 20 connections. Change these in `nginx.conf.template`.

Behind a CDN, every request seems to come from the CDN. Set nginx's `real_ip` options first, or everyone shares one allowance.
