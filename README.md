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

## Installation

You need Python 3.11 and Node.js 20.19+ or 22.12+.

```bash
# Backend, from the project folder
python -m venv venv
source venv/Scripts/activate   # On macOS or Linux: source venv/bin/activate
pip install -r requirements.txt

# Frontend
cd frontend
npm install
```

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

## Daily Data Update

`.github/workflows/update-market-data.yml` downloads new closing prices after each trading day, checks that the dashboard works with them, and commits `backend/data/market_data.csv`. If the download or the check fails, the last good data stays in place.

- It starts running once the file is on the default branch.
- To run it straight away, open the **Actions** tab on GitHub, choose **Update market data**, then **Run workflow**.
- To update locally, use **Update data** on the dashboard, or run `python download_data.py` and then `python check_market_data.py` in `backend`. The button only appears on the computer running the backend, so visitors to a public site cannot start downloads.
- Once the daily job is running, run `git pull` for new prices instead of committing a local update, so the two don't conflict.

### Download Tuning

Yahoo Finance can refuse frequent requests. These environment variables control batching and retries in:

- `backend/download_data.py`
- `backend/app/services/data_service.py` when `data/market_data.csv` is missing

Available variables:

- `MARKET_DL_BATCH_SIZE` (default: `4`)
- `MARKET_DL_MAX_RETRIES` (default: `4`)
- `MARKET_DL_BASE_SLEEP_SECONDS` (default: `2.0`)
- `MARKET_DL_JITTER_SECONDS` (default: `0.75`)

Example (Git Bash):

```bash
cd backend
MARKET_DL_BATCH_SIZE=2 \
MARKET_DL_MAX_RETRIES=5 \
MARKET_DL_BASE_SLEEP_SECONDS=1.5 \
MARKET_DL_JITTER_SECONDS=0.8 \
python download_data.py
```

## Deployment Settings

- `VITE_API_URL` (frontend, at build time): the backend's address, for example `https://api.example.com`. Default: `http://127.0.0.1:8000`
- `CORS_ALLOW_ORIGINS` (backend): the website addresses allowed to call the API, separated by commas. Default: the local development addresses

## API Endpoints

- `GET /api/risk-index` - Current risk score, its parts, and its history (add `?history_range=all` for every day's score)
- `GET /api/var-analysis` - Find how many days India takes to react, from a VAR model
- `GET /api/shock-response` - Estimate India's response to a 1% move in the S&P 500, USD/INR or VIX
- `GET /api/granger-analysis` - Find which market best predicts India
- `GET /api/ml-forecast` - Forecast the next trading day's score, with SHAP values
- `GET /api/ml-forecast-metrics` - Compare the forecast's past error with assuming no change
- `GET /api/contagion-network` - Correlation between India and six other markets
- `GET /api/data-update` and `POST /api/data-update` - Check on or start a data update (only from the computer running the backend)

## Project Structure

```
market_model/
├── .github/workflows/       # Daily data update
├── requirements.txt
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routes/          # API endpoints
│   │   └── services/        # Risk score, models and data
│   ├── data/market_data.csv
│   ├── download_data.py
│   └── check_market_data.py
└── frontend/
    └── src/
        ├── api/
        ├── components/
        ├── pages/
        └── theme.js         # Colours and fonts
```

## Customizing the Design

Colours and fonts are set in `frontend/src/theme.js`, which Tailwind and the charts both use.

## License

MIT

## Author

Kriti Karunam
