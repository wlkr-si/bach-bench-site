# Share image clock

The Octal8 lab job
[`jobs/bach-bench-image-clock`](https://github.com/scwlkr/0o10/tree/main/jobs/bach-bench-image-clock)
runs `share-image-clock.py` from `main` every ten minutes. It checks the two
public Vault revisions and dispatches the Site workflow on main if a manifest is
missing or behind and no image job is active. The GitHub workflow retains
its usual checks and performs all drawing and upload. Pushes that change
drawing inputs still start it directly.

The private organization GitHub App is installed only on bach-bench-site.
Its only writable permission is Actions. The clock requests a short-lived
installation token and never needs the R2 upload credential. Its private
key is held in the studio's private credential store; the lab job reads its copy
and the application and installation IDs from the 1Password item named in the
entry.

Change the schedule or stop the clock in the catalog entry. Read a run's log
with `kubectl -n lab-apps logs job/NAME`. GitHub's native schedule and drawing
push trigger remain available.
