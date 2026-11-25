# CareerPath VPS deployment

The Compose stack builds the API and web app from the repository root. Nginx
serves the web app and forwards `/api/` to the API container. Its port is bound
to `127.0.0.1:8080` so it is not exposed publicly before HTTPS is configured.

On the server, place production settings in `/etc/careerpath/api.env` with
permissions `0600`. Required entries are `ASPNETCORE_ENVIRONMENT`,
`Supabase__Url`, `Supabase__PublishableKey`, `Supabase__SecretKey`,
`Gemini__ApiKey`, and `Web__Origin`. Never commit this file.

Run from the repository root on the server:

```sh
docker compose -f deploy/vps/compose.yaml up -d --build
curl --fail http://127.0.0.1:8080/api/health
```

After the domain has an A record pointing to the server, set `Web__Origin` to
its HTTPS origin and start the public Caddy proxy with
`CAREERPATH_DOMAIN=example.com docker compose --profile public -f deploy/vps/compose.yaml up -d`.
Caddy obtains and renews the TLS certificate automatically. Update Supabase
Auth redirect URLs before directing users to the new site. Keep the existing
Render deployment available until HTTPS and authentication flows are verified.
