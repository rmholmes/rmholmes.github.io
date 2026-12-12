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
- Schedule (timezone Australia/Sydney): minute 40, hours 7, 10, 13, 16, 19, 22. That is every 3 hours, and the 10:40, 16:40 and 22:40 runs follow BOM forecast issues (about 4am, 10am, 4pm and 10pm Sydney in summer).
- Success is HTTP 204.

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
