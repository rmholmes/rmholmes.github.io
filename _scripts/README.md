# BOM forecast plots

Powers the weather forecasts page ([_pages/weather-forecasts.md](../_pages/weather-forecasts.md)).
Scrapes BOM detailed forecasts and nearby observations, and draws a plot per location.

## Pieces

| Piece | Role |
|---|---|
| `_scripts/bom_scraper.py` | Scrapes forecast and observation data from BOM pages |
| `_scripts/generate_forecast.py` | Makes the plots (`images/bom_forecast_<location>.png`) and `files/forecast_metadata.json` (timestamp, per-location status) |
| `.github/workflows/update-bom-forecast.yml` | GitHub Action that runs the script and publishes the output |
| `bom-forecast-data` branch | Holds only the latest generated plots and metadata, as a single commit that is amended and force-pushed each run, so no history builds up |
| `assets/js/forecast.js` | In the browser, loads the images and `forecast_metadata.json` from the `bom-forecast-data` branch via raw.githubusercontent.com and fills in "Last updated" |
| cron-job.org job (external) | Triggers the workflow on a schedule (see below) |

The generated files are git-ignored on `master`. The site never rebuilds when the forecast updates; the page just fetches fresh files from the data branch.

## Triggering updates

GitHub's own `schedule:` trigger was dropping most runs (2-3 a day instead of 12), so the workflow has only `workflow_dispatch`. A free cron-job.org job calls the GitHub API:

- URL: `POST https://api.github.com/repos/rmholmes/rmholmes.github.io/actions/workflows/update-bom-forecast.yml/dispatches`
- Body: `{"ref":"master"}`
- Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `Content-Type: application/json`, `User-Agent: forecast-trigger`
- Success is HTTP 204.

### Schedule

The Bureau issues its routine public forecasts 4 times a day, at the same fixed instant nationwide: 05:00, 11:00, 17:00 and 23:00 UTC. Source: [Weather forecast update times align nationwide](https://www.bom.gov.au/news-and-media/weather-forecast-update-times-align-nationwide) (BOM, 8 Oct 2025), cross-checked against the "Issue and Update times" on the [About MetEye](https://www.bom.gov.au/australia/meteye/about/forecast-weather.shtml) page, which gives the same 4 UTC hours for the underlying forecast database.

To follow those times without having to adjust for AEDT/AEST, the cron-job.org job's timezone is set to **UTC** (not Australia/Sydney):

- Schedule (timezone UTC): minute 30, hours 1, 3, 5, 7, 9, 11, 17, 23 — i.e. `30 1,3,5,7,9,11,17,23 * * *`.
- Hours 5, 11, 17, 23 are 30 minutes after each of the Bureau's 4 official issue times.
- Hours 1, 3, 7, 9 are extra runs spaced 2 hours apart around the 05:30 and 11:30 runs, added to refresh the observations plot throughout the Sydney afternoon/evening.

In Sydney local time, that works out to:

| UTC run | Sydney (AEDT, UTC+11, summer) | Sydney (AEST, UTC+10, winter) | Type |
|---|---|---|---|
| 01:30 | 12:30pm | 11:30am | extra (afternoon) |
| 03:30 | 2:30pm | 1:30pm | extra (afternoon) |
| 05:30 | 4:30pm | 3:30pm | official issue + 30 min |
| 07:30 | 6:30pm | 5:30pm | extra (afternoon) |
| 09:30 | 8:30pm | 7:30pm | extra (afternoon) |
| 11:30 | 10:30pm | 9:30pm | official issue + 30 min |
| 17:30 | 4:30am (next day) | 3:30am (next day) | official issue + 30 min |
| 23:30 | 10:30am (next day) | 9:30am (next day) | official issue + 30 min |

This gives runs every 2 hours from about midday to 10:30pm Sydney time, plus the 2 official overnight/morning runs, with a single fixed UTC schedule that never needs changing for daylight saving. The only trade-off is that the "afternoon" window itself shifts about an hour earlier in winter (since UTC is fixed but Sydney's local afternoon is not), but it stays within the midday-to-10pm range either way.

### The token expires

The job uses a fine-grained GitHub personal access token (repo `rmholmes/rmholmes.github.io` only, permission **Actions: Read and write**) with a 1-year expiry. When it expires the API returns 401 and updates stop with no other sign except the stale "Last updated" time.

To renew: generate a new token with the same settings (GitHub -> Settings -> Developer settings -> Fine-grained tokens), then replace the value of the `Authorization` header in the cron-job.org job. The header name must be spelled `Authorization`.

## Running locally

```
pip install requests beautifulsoup4 pandas matplotlib numpy
python _scripts/generate_forecast.py
```

Run it from the repo root; output goes to `images/` and `files/` (git-ignored).

## Troubleshooting

- **Page shows an old "Last updated" time:** check the Actions tab for recent `workflow_dispatch` runs. None means the cron-job.org job is failing (check its history; 401 means an expired or mistyped token). Runs that fail point to a scraper problem, probably a BOM page change.
- **Manual update:** Actions -> Update BOM Forecast -> Run workflow.
