# Share image clock

A systemd timer on 0o10 checks the two public Vault revisions every
ten minutes. It dispatches the Site workflow on main if a manifest is
missing or behind and no image job is active. The GitHub workflow retains
its usual checks and performs all drawing and upload. Pushes that change
drawing inputs still start it directly.

The private organization GitHub App is installed only on bach-bench-site.
Its only writable permission is Actions. The clock requests a short-lived
installation token and never needs the R2 upload credential.

## On 0o10

Everything lives in `/srv/bach-bench-image-clock`:

- `share-image-clock.py`, `bach-bench-image-clock.service` and
  `bach-bench-image-clock.timer`, copied from this folder.
- `private/` (root only, mode 0700): `app.env` with `BACH_GITHUB_APP_ID` and
  `BACH_GITHUB_INSTALLATION_ID`, and `github-app.pem` (mode 0600). Both are
  filled from the studio's 1Password vault: the app key item for the share image
  clock and the two IDs.

The service runs as a throwaway system user (`DynamicUser`) and gets the key
through systemd's `LoadCredential`. Install or update:

```sh
sudo systemctl link /srv/bach-bench-image-clock/bach-bench-image-clock.service /srv/bach-bench-image-clock/bach-bench-image-clock.timer
sudo systemctl enable --now bach-bench-image-clock.timer
journalctl -u bach-bench-image-clock --since -30min
```

A run ends with "Share images match the Vault", "An image workflow is already
active" or "Dispatched an image refresh". Stop and disable the timer to roll
back. GitHub's native schedule and drawing push trigger remain available.
