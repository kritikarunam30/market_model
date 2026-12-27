# Global Market Contagion

A web dashboard that scores stress in India's market from 0 to 100, shows what is driving it, and estimates which markets India follows and how quickly. It uses daily closing prices for seven markets since 2018.

This is a portfolio project. It is not investment advice.

## Features

- **Risk score**: a 0 to 100 score with its full history, what it is made of, and what moved it
- **Contagion timing and source**: how many trading days India takes to react, and which market best predicts its next move
- **Next-day forecast**: an XGBoost forecast with its past error and the inputs behind it. So far it is about as accurate as assuming no change, and the dashboard says so
- **Shock simulator**: India's average response to a one-day move in the S&P 500, USD/INR or VIX, with a 95% range
- **Country comparison**: stress scores for all seven markets, and how closely each one moves with India over 60 days, a year or since 2018

## How It Works

1. **Risk score**: a weighted average of stress in India (30%), stress in six other markets (30%), India's fall from its peak (15%), how closely India is moving with the world (15%), and the VIX (10%). Each part is scaled from 0 to 100 against its own history.
2. **VAR (Vector Autoregression)**: estimates how moves in the S&P 500, USD/INR and VIX carry over to India on later days. It powers the timing card and the shock simulator.
3. **Granger causality**: tests which of those three best predicts India's next move. It shows predictive value, not proof of cause.
4. **XGBoost**: predicts the change in the risk score for the next trading day. SHAP values explain each forecast.

## Tech Stack

- **Backend**: FastAPI, pandas, statsmodels, XGBoost
- **Frontend**: React, Vite, Tailwind CSS, Plotly
- **Data**: Yahoo Finance prices through yfinance, kept in one CSV file
- **Hosting**: Vercel, updated each day by GitHub Actions

## Installation

You need Python 3.11 and Node.js 20.19+ or 22.12+.

```bash
# Backend, from the project folder
python -m venv venv
source venv/Scripts/activate   # On macOS or Linux: source venv/bin/activate
pip install -r requirements.txt

# Frontend
cd frontend
npm ci
```

`constraints.txt` and `package-lock.json` fix the version of every package, so each install is the same.

## Running the Application

Start each part in its own terminal.

```bash
# Backend: http://localhost:8000 (add --reload to restart when the code changes)
cd backend
uvicorn app.main:app
```

```bash
# Frontend: http://localhost:5173
cd frontend
npm run dev
```

To see the site as visitors will, without the backend, run `npm run build` and then `npm run preview`.

## Settings

Every setting is optional, and none of them is secret. Each `.env.example` file explains its settings. Copy it to `.env` in the same folder to change them, and start the backend with `uvicorn app.main:app --env-file .env`.

| Setting | Used by | What it does | Default |
|---|---|---|---|
| `VITE_API_URL` | Frontend, when it is built | Reads from a live API at this address instead of the saved results | Saved results, or `http://127.0.0.1:8000` with `npm run dev` |
| `CORS_ALLOW_ORIGINS` | Backend | Websites that may call the API, separated by commas | The local development addresses |
| `LOG_LEVEL` | Backend | How much to log: `DEBUG`, `INFO`, `WARNING` or `ERROR` | `INFO` |
| `MARKET_DL_BATCH_SIZE` | Downloads | Tickers to ask Yahoo Finance for at once | `4` |
| `MARKET_DL_MAX_RETRIES` | Downloads | Tries for each batch | `4` |
| `MARKET_DL_BASE_SLEEP_SECONDS` | Downloads | Pause after a failed try, longer each time | `2.0` |
| `MARKET_DL_JITTER_SECONDS` | Downloads | Random extra pause, up to this long | `0.75` |

Yahoo Finance can refuse frequent requests. Smaller batches and longer pauses help.

## Checks

GitHub runs all of these on every push. To run them yourself:

```bash
pip install -r requirements-dev.txt

cd backend
ruff check
mypy
pytest

cd ../frontend
npm run lint
npm run build
```

After changing a version in `requirements.txt` or `requirements-dev.txt`, rebuild `constraints.txt` from the project folder and check the result:

```bash
pip install uv
sed '/^-/d' requirements.txt requirements-dev.txt | uv pip compile - --universal --python-version 3.11.0 --no-annotate --no-header -o constraints.txt
```

## Daily Data Update

`.github/workflows/update-market-data.yml` runs early each morning, India time, from Tuesday to Saturday. It downloads new closing prices, checks that the dashboard works with them, and saves the prices and the results the website shows. If the download or the check fails, the last good data stays in place.

- It starts running once the file is on the `main` branch.
- To run it straight away, open the **Actions** tab on GitHub, choose **Update market data**, then **Run workflow**.
- To update locally, use **Update data** on the dashboard, or run `python download_data.py` and then `python check_market_data.py` in `backend`. The button only appears on the computer running the backend, so visitors to a public site cannot start downloads.
- Run `python export_results.py` in `backend` after changing the prices or any calculation. It rebuilds the files in `frontend/public/data`.
- Once the daily job is running, run `git pull` for new prices instead of committing a local update, so the two don't conflict.

## Deployment

The public site needs no server. Results only change once a day, so the daily job saves them as files and Vercel serves them with the website. The backend is for development and for calculating the results.

### First time

1. Merge your work into `main` and push it to GitHub.
2. In Vercel, choose **Add New > Project** and import this repository.
3. Set **Root Directory** to `frontend`. Vercel finds Vite and fills in the rest.
4. Leave the environment variables empty and choose **Deploy**.
5. On GitHub, open **Actions > Update market data > Run workflow** once to confirm that the daily job works.

### After that

Every push to `main` goes live by itself, including the daily data update. Other branches get their own preview address.

### Check that it works

- The home page graph and all the dashboard sections load.
- Reloading `/dashboard` shows the dashboard, not an error.
- **Data as of** shows the last trading day.

### Roll back

**A bad code change:** undo it with a new commit. The daily updates keep working.

```bash
git revert <commit>
git push
```

**The site is broken and you need it back now:** in Vercel, open the project and choose **Instant Rollback** on the production deployment. The free plan can go back to the previous deployment only. New pushes, including the daily data, **stop going live** until you undo it: choose **Manage** on the production deployment, pick the fixed deployment, then **Confirm**.

**Bad data:** revert the "Update market data" commit in the same way. The next daily run downloads the last two weeks again.

### Running the API as well

You only need this if you want a public API. On any host that runs Python 3.11, install `requirements.txt`, then start it in the `backend` folder:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Set `CORS_ALLOW_ORIGINS` to the site's address on the API, and `VITE_API_URL` to the API's address when building the site. Use `/api/ready` as the host's health check. It answers 503 when there are no usable prices.

## API Endpoints

- `GET /api/risk-index` - Current risk score, its parts, and its history (add `?history_range=all` for every day's score)
- `GET /api/var-analysis` - Find how many days India takes to react, from a VAR model
- `GET /api/shock-response` - Estimate India's response to a 1% move in the S&P 500, USD/INR or VIX
- `GET /api/granger-analysis` - Find which market best predicts India
- `GET /api/ml-forecast` - Forecast the next trading day's score, with SHAP values
- `GET /api/ml-forecast-metrics` - Compare the forecast's past error with assuming no change
- `GET /api/contagion-network` - Correlation between India and six other markets
- `GET /api/health` - The server is running
- `GET /api/ready` - The server has usable prices, and their newest date
- `GET /api/data-update` and `POST /api/data-update` - Check on or start a data update (only from the computer running the backend)

## Project Structure

```
market_model/
├── .github/workflows/       # Daily data update, and checks on every push
├── requirements.txt         # Backend packages
├── requirements-dev.txt     # Also the test and lint tools
├── constraints.txt          # Exact version of every package
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routes/          # API endpoints
│   │   └── services/        # Risk score, models and data
│   ├── tests/
│   ├── data/market_data.csv
│   ├── download_data.py     # Adds new prices
│   ├── check_market_data.py # Checks the dashboard works with them
│   └── export_results.py    # Saves the results for the public site
└── frontend/
    ├── vercel.json
    ├── public/data/         # The saved results
    └── src/
        ├── api/
        ├── components/
        ├── pages/
        └── theme.js         # Colours and fonts
```

## Customizing the Design

Colours and fonts are set in `frontend/src/theme.js`, which Tailwind and the charts both use.

## License

[MIT](LICENSE)

## Author

Kriti Karunam
