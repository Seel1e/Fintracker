# FinTracker

A personal finance app for iPhone — built with React Native + Expo. All data stays **100% on your device** (SQLite, no cloud, no subscriptions).

---

## Features

| Screen | What it does |
|--------|-------------|
| **Dashboard** | Net worth summary, monthly income/expense, recent transactions, budget progress |
| **Ledger** | Log income & expenses, set category budgets with visual progress bars |
| **Loans** | Track mortgages/EMIs, amortization schedules, log payments, equity tracking |
| **Risk Report** | Debt-to-income ratio, liquidity ratio, asset concentration risk |
| **Assets** | Track stocks, crypto, real estate, savings — with live AED/USD/INR/EUR conversion |
| **Reminders** | Schedule bill/EMI alerts, recurring notifications via iOS push |

**Also:** Biometric lock (Face ID / Touch ID), CSV export of all data.

---

## Quickstart (Windows — VS Code only required)

### 1. Clone the repo
Open VS Code → `Ctrl+Shift+P` → **Git: Clone** → paste:
```
https://github.com/Seel1e/Fintracker.git
```
Or in the VS Code terminal:
```bash
git clone https://github.com/Seel1e/Fintracker.git
cd Fintracker
```

### 2. One-command setup
In the VS Code terminal (`Ctrl+`` `):
```powershell
.\setup.ps1
```
This automatically installs Node.js (via winget) if missing, then installs all dependencies.

> **If you see a permissions error**, run VS Code as Administrator once, or open PowerShell and run:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

### 3. Run the app
```bash
npx expo start
```

### 4. Open on iPhone
1. Install **Expo Go** from the [App Store](https://apps.apple.com/app/expo-go/id982107779)
2. Make sure your iPhone and PC are on the **same Wi-Fi**
3. Scan the QR code shown in the terminal with your iPhone camera

---

## Quickstart (Mac)

```bash
git clone https://github.com/Seel1e/Fintracker.git
cd Fintracker
bash setup.sh
npx expo start
```

---

## VS Code Tasks (optional shortcut)

`Ctrl+Shift+B` → pick a task:
- **Setup (first time)** — runs `setup.ps1` / `setup.sh`
- **Start App** — runs `npx expo start`
- **Install Dependencies** — reruns `npm install`

---

## Install permanently on iPhone (no ongoing cost)

To get a proper installed app (not Expo Go):

1. Create a **free** [Expo account](https://expo.dev/signup)
2. Install EAS CLI: `npm install -g eas-cli && eas login`
3. Configure: `eas build:configure` (choose iOS)
4. Build: `eas build --platform ios --profile preview`
   - Free tier: ~25 builds/month, builds in the cloud (~15 min)
5. Download the `.ipa` from the EAS dashboard
6. Install via **Xcode** (Mac required, free Apple ID, 7-day certificate) or enroll in **Apple Developer Program** ($99/yr) for TestFlight

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | React Native + Expo SDK 54 |
| Navigation | Expo Router v6 (file-based) |
| Database | expo-sqlite v16 (on-device SQLite) |
| State | Zustand |
| Auth | expo-local-authentication (Face ID / Touch ID) |
| Notifications | expo-notifications v0.32 (local, scheduled) |
| Export | expo-file-system + expo-sharing (CSV) |
| Icons | @expo/vector-icons (Ionicons) |

---

## Project Structure

```
app/
  _layout.tsx          # Root layout, DB init, biometric gate
  auth.tsx             # Biometric lock screen
  (tabs)/
    index.tsx          # Dashboard
    ledger.tsx         # Transactions + Budgets
    loans.tsx          # Loan tracker
    risk.tsx           # Risk analytics
    assets.tsx         # Asset tracker
    reminders.tsx      # Reminders
components/            # Modal forms (AddTransaction, AddLoan, etc.)
database/db.ts         # SQLite schema + CRUD
store/useStore.ts      # Zustand store
utils/
  calculations.ts      # EMI, DTI, liquidity, net worth
  export.ts            # CSV export
  notifications.ts     # Scheduled push notifications
constants/             # Colors, categories
types/index.ts         # TypeScript interfaces
```

---

## Requirements

- **Node.js 18+** (setup script installs this automatically)
- **iPhone** with iOS 16+ running Expo Go (for development)
- No other software required
