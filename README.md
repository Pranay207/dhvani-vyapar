# 🎙️ DhvaniVyapar (ध्वनि व्यापार)
### Zero-Touch Ambient Voice Ledger for Bharat's 65 Million Micro-Merchants

## [Engineering Deep Dive →](ENGINEERING_DEEP_DIVE.md)

Inside DhvaniVyapar: from spoken transactions to a browser ledger.
Design decisions, standalone/source differences, parser checks, and prototype limits.

[![Live App](https://img.shields.io/badge/Live_App-pranay207.github.io-emerald?style=for-the-badge&logo=googlechrome)](https://pranay207.github.io/dhvani-vyapar/)
[![Demo Video](https://img.shields.io/badge/YouTube_Demo-Watch_Video-red?style=for-the-badge&logo=youtube)](https://www.youtube.com/watch?v=7-fQWl4Ncew)
[![Hackathon](https://img.shields.io/badge/Scaler_x_Wispr_Flow-Round_2-amber?style=for-the-badge)](https://hackos.scaler.com/wispr/dashboard.html)
[![No Application API Keys](https://img.shields.io/badge/Application_API_Keys-Not_Required-blue?style=for-the-badge)](ENGINEERING_DEEP_DIVE.md#practical-limits)

<p align="center">
  <a href="https://www.youtube.com/watch?v=7-fQWl4Ncew" target="_blank">
    <img src="assets/youtube-thumbnail.jpg" alt="DhvaniVyapar Demo Video - Click to Watch on YouTube" width="750" style="border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  </a>
</p>

---

## 🚀 Quick Start (Zero Setup Friction)

You can run and test **DhvaniVyapar** immediately:

### Option A: Direct Browser Execution (Instant)
Simply double-click or open `index.html` in **Google Chrome** or **Microsoft Edge**:
```bash
# Or via simple static server:
npx serve .
# Or Python:
python -m http.server 3000
```
Open [http://localhost:3000](http://localhost:3000) (or file path in Chrome).

### Option B: One-Command Docker Setup
```bash
docker compose up
```
Open [http://localhost:3000](http://localhost:3000) directly. Starts instantly without any keys.

---

## 🎯 The Real Problem We Solve

Over 65 million kirana stores, mandi wholesalers, and roadside vendors power India's retail trade. While UPI solved digital payments, credit tracking (*udhaar*) remains trapped in physical paper ledgers (*bahi-khata*).

Existing apps like Khatabook and Vyapar fail during peak business hours because **shopkeepers' hands are physically busy** measuring grains, cutting produce, or counting cash. Keyboards cannot capture fast, code-switched Indian dialects. Consequently:
* **10% to 15% revenue leakage** occurs from forgotten debts.
* Merchants waste **1.5 to 2 hours every night** on stressful manual reconciliation.
* Debt recovery is socially awkward, straining community trust.

---

## 💰 Proposed Economic Impact & Bharat ROI

The following table contains **illustrative pitch targets, not measured merchant outcomes**. No controlled before/after study, revenue-leakage measurement, or debt-recovery evaluation is recorded here. See the [engineering verification](ENGINEERING_DEEP_DIVE.md#recorded-outcomes) for the checks actually performed.

| Core Business Metric | Before DhvaniVyapar (Paper / Manual Apps) | With DhvaniVyapar (Ambient Voice OS) | Illustrative Target |
| :--- | :--- | :--- | :---: |
| **Nightly Ledger Balancing** | 90 minutes of stressful manual tallying | **Under 5 minutes** (1-click CSV export) | **>94% time saved every single day** |
| **Unrecorded Credit Leakage** | 10% to 15% of credit forgotten during peak rush | **0% leakage** (recorded hands-free at second of sale) | **+₹8,000–₹15,000 / month retained** |
| **Debt Recovery Cycle (DSO)** | 28 to 30 days (delayed until next monthly salary) | **Under 10 days** (polite vernacular WhatsApp + UPI) | **3x faster working capital rotation** |
| **Software & Running Cost** | Expensive SaaS subscriptions or paid API tokens | **₹0.00 / Zero Secret Keys** | **100% free and open for micro-merchants** |
| **Formal Credit Access** | Ineligible for bank loans due to lack of records | **Verifiable digital transaction history** | **Unlocks Mudra & PM SVANidhi micro-loans** |

---

## ✨ The Voice-First Solution

**DhvaniVyapar** is an ambient voice operating system where the merchant records transactions 100% hands-free:

1. **Continuous Hands-Free Listening:** Uses the browser **Web Speech API** (`webkitSpeechRecognition`) supporting mixed Hindi, Hinglish, and English.
2. **Deterministic Indic NLP Extraction:** Extracts:
   * **Relational Names:** *"Ramesh bhai"*, *"Sharma ji"*, *"Sunita didi"*
   * **Trade Units:** *bori, pao, ser, kilo, packet, dabba*
   * **Spoken Numbers:** *"aath sau"* $\rightarrow$ ₹800, *"baarah sau"* $\rightarrow$ ₹1,200
   * **Relative Dates:** *"Somwar ko"* $\rightarrow$ resolved to calendar due date
3. **Conversational Error Correction:**
   * If the merchant says *"nahi, 800 nahi, 900"*, it updates only that field!
   * Saying *"galat"* or *"wapas"* cancels the entry.
4. **Instant Spoken Confirmation:** Speaks back in under 2 seconds via **SpeechSynthesis** (*"Ramesh bhai: 800 rupaye udhar darj hua, Somwar tak."*).
5. **5-Second Auto-Save & Eyes-Free Audio Chimes:** Uses browser Web Audio API to play Paytm-style confirmation chords so the merchant knows the entry succeeded without looking at the screen.
6. **Zero-Awkwardness WhatsApp + UPI Recovery:** Uses WhatsApp's official deep link (`wa.me`) to pre-fill a polite vernacular reminder with direct UPI repayment ID attached, zero paid API keys needed.

---

## 🧪 Testing Guide (For Hackathon Judges)

If testing in an environment without a microphone or noisy room, use the **4 Instant Test Chips** right on the main screen:

| Chip | Spoken Input | Expected Behavior |
| :--- | :--- | :--- |
| **1. Standard Credit** | *"Ramesh bhai ko 2 bori chawal aur 1 kilo tel udhar diya, aath sau rupaye bache hain, Somwar ko denge."* | Parses Ramesh bhai, 2 bori chawal, ₹800 credit, due Monday. Audio plays confirmation. |
| **2. Payment Clear** | *"Sunita didi ne teen sau pachas rupaye jama kiye."* | Clears Sunita didi's balance, adds ₹350 to "Today's Recovered". |
| **3. Trade Units** | *"Sharma ji ko 1 kilo ghee aur 2 packet doodh udhar, baarah sau rupaye baki hain."* | Parses units and logs ₹1,200 to Sharma ji. |
| **4. Voice Correction** | *"nahi, 800 nahi, 900 rupaye."* | Dynamically updates active draft amount from 800 to 900! |

---

## 🛠️ Architecture & Tech Stack

<p align="center">
  <img src="assets/architecture-diagram.svg" alt="DhvaniVyapar Pipeline Architecture" width="850" />
</p>

```
[Spoken Utterance] ──> [Web Speech API (hi-IN)]
                             │
                             ▼
               [Deterministic Indic NLP Parser]
            (Extracts Slots, Units, Amounts, Dates)
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
   [SpeechSynthesis]                [5s Auto-Save Card]
   (Audio Confirm <2s)               (Progress Bar)
                                              │
                                              ▼
                                     [LocalStorage DB]
                                              │
                                              ▼
                                   [WhatsApp DeepLink wa.me]
                                  (Polite Vernacular Recovery)
```

* **Frontend:** React 18, Tailwind CSS, Plus Jakarta Sans.
* **Speech-to-Text:** Web Speech API (`webkitSpeechRecognition`).
* **Text-to-Speech:** Browser `SpeechSynthesis` (Hindi/Indic voices).
* **Deep Links:** WhatsApp `wa.me` protocol (Zero API keys required).
* **Storage:** Client-side persistent LocalStorage with CSV day-end export.

---

## 👥 Authors
Built for the **Scaler × Wispr Flow "Build for Bharat"** Hackathon.
