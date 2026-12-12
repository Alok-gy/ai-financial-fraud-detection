# AI Financial Fraud & Anomaly Detection

End-to-end machine learning and risk-monitoring platform for real-time credit card fraud detection and anomaly detection using the **Sparkov Credit Card Transactions** dataset (`fraudTrain.csv`, `fraudTest.csv`).

## Architecture & Features
- **Shared Feature Engineering** ([features.py](features.py), used by `train_models.py`, `api.py`, and `app.py`):
  - Transaction amount (`amt`), hour of day, day of week, cardholder age
  - Haversine distance (`distance_km`) between cardholder and merchant
  - Velocity & behavioral features: `mins_since_last_tx` and `amt_vs_avg_ratio`
  - One-hot encoded `category` and `gender`
- **Dual-Model Scoring** ([train_models.py](train_models.py)):
  1. **Supervised Fraud Classifier**: `RandomForestClassifier` trained with `RandomUnderSampler(sampling_strategy=0.1)` (`ROC-AUC: 0.9962`, `PR-AUC: 0.8800`, `Recall: 89.93%`)
  2. **Unsupervised Anomaly Detector**: `IsolationForest` trained on normal transactions
- **Institutional React Risk Dashboard** ([frontend/](frontend), design tokens in [DESIGN.md](DESIGN.md)):
  - Obsidian dark UI (`Inter` + `JetBrains Mono` with `tabular-nums`) built with React, TypeScript, Tailwind CSS, Recharts, and Lucide icons
  - Live Sparkov KPI strip, dual-axis Transaction Volume vs. Flagged Fraud chart, feature importance breakdown, and interactive **Live High-Risk Transaction Triage** table
  - Slide-over attribution drawer with persisted analyst **Approve / 2FA / Block** overrides backed by SQLite
- **FastAPI REST Microservice** ([api.py](api.py)):
  - Real-time `POST /score` and `GET /health` endpoints with SQLite audit logging ([db.py](db.py))
  - Live dashboard endpoints (`GET /api/dashboard`, `GET /api/stream/next`, `POST /api/transactions/{tx_hash}/override`)
- **Interactive Streamlit Dashboard** ([app.py](app.py)):
  - Single-transaction scoring, batch CSV scoring, live stream simulator, analytics charts, and analyst review tab
- **Docker, CI & Automated Tests**: [Dockerfile](Dockerfile), GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)), and `pytest` + FastAPI `TestClient` suite ([tests/test_project.py](tests/test_project.py)).

## Setup & Usage

### 1. Install Python Dependencies
```powershell
pip install -r requirements-dev.txt
```

### 2. Run the React + FastAPI Risk Dashboard
```powershell
# Terminal 1: Start the FastAPI backend (port 8001 matches Vite's default proxy)
uvicorn api:app --reload --port 8001

# Terminal 2: Install frontend packages (first time) and launch Vite
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. *(You can override the backend proxy target with `VITE_API_TARGET`.)*

### 3. Train Models *(optional — pre-trained `models/fraud_bundle.joblib` included)*
Download the **Sparkov Credit Card Transactions Fraud Detection** dataset (`fraudTrain.csv`, `fraudTest.csv`) into the project root and run:
```powershell
python train_models.py
```

### 4. Launch the Streamlit Dashboard *(optional)*
```powershell
streamlit run app.py
```

### 5. Run Automated Tests & Frontend Build
```powershell
python -m pytest -v

cd frontend
npm run build
```

### 6. Run Backend API with Docker
```powershell
docker build -t fraud-detection-api .
docker run -p 8000:8000 fraud-detection-api
```
