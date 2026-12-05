# Inside DhvaniVyapar: From Spoken Transactions to a Browser Ledger

> Engineering Deep Dive · Voice Ledger Prototype

DhvaniVyapar explores a small-shop workflow: describe a credit sale or repayment,
inspect the interpreted entry, and update a customer balance without typing the
whole transaction. Its central engineering challenge is keeping recognition,
interpretation, a pending draft, and a saved balance distinct.

This document describes the implemented prototype, the choices behind it, and
checks performed on **December 5, 2026**. Proposed business benefits remain
hypotheses.

[Back to README](README.md) ·
[Parser verification receipt](docs/verification/engineering-parser-checks.json) ·
[Scenario script](test-user-scenarios.js)

## The Problem

A merchant handling goods may find it inconvenient to stop and enter a credit
sale into a form. A short utterance can contain a customer, an honorific, several
quantities, a rupee amount, a credit/payment distinction, and a promised date.

For example, **“Ramesh bhai ko 2 bori chawal ... aath sau rupaye ...”** contains
both a quantity and a monetary value. Extracting the first number would confuse
two sacks with an 800-rupee entry. Recognizing speech is only the first step;
the application must also interpret the relevant fields and provide a chance
to correct them.

The prototype demonstrates that interaction with seeded customer records.
It does not establish reduced debt, faster collection, loan eligibility,
or measured time savings for merchants.

## The Merchant Experience

The interface combines a microphone control, a transcript, a pending-entry
card, customer balances, and reminder/export actions.

- **Speak or use a test chip.** Final recognition results and sample text reach
  the transaction handler. Chips exercise interpretation without a microphone.
- **Inspect the draft.** The card shows the customer, amount, entry type, items,
  and a due-date label. Speech synthesis reads back the interpreted entry.
- **Correct, discard, or save.** Ordinary drafts have a five-second countdown;
  initially flagged high-value drafts pause automatic saving.
- **Review balances.** Credit adds to an existing balance; a payment subtracts
  from it, with the result floored at zero.
- **Prepare a reminder or export.** A modal constructs WhatsApp text, while CSV
  downloads a snapshot of customer balances.

Listening starts through the microphone control. The recognition session uses
`continuous=true`, but an ended session returns the interface to idle; this is
not a background, always-listening service.

## Two Implementations, Different Evidence

The deployed entry point matters when interpreting the code and test results.

| Area | Standalone application | Modular source |
| --- | --- | --- |
| Entry point | [index.html](index.html), with inline React/Babel code and CDN assets | [src/main.jsx](src/main.jsx) and [src/App.jsx](src/App.jsx) |
| Parser | Inline `parseTransaction` and `parseSpokenAmount` | [src/engine/parser.js](src/engine/parser.js) |
| Browser storage key | `dv_customers_standalone` | `dv_customers` |
| Items and dates | Keyword-based item descriptions and fixed demo date labels | Quantity/unit patterns and date helpers anchored to November 27, 2026 |
| Saved records | Updates balances and latest-entry fields | Also appends entries to customer history |
| Existing scenario coverage | Not imported by the scenario script | The seven scenarios import this parser |

The [GitHub Pages workflow](.github/workflows/deploy.yml) uploads the repository
root without a Vite build, so the published page uses `index.html`. The
[Dockerfile](Dockerfile) likewise runs [server.js](server.js), a static file
server. It does not install dependencies or provide a transaction backend.

The root HTML does not load `src/main.jsx`. Having a Vite configuration and
component source therefore does not make the two implementations equivalent.
Their separate storage keys also mean their records are not shared
automatically.

## From Input to Ledger

```mermaid
flowchart TD
    Mic["Merchant microphone"] --> Speech["Browser speech recognition"]
    Speech --> Final["Final transcript"]
    Chips["Sample text chips"] --> Parser["Deterministic transaction parser"]
    Final --> Parser
    Parser --> Draft["Pending entry and correction/discard intents"]
    Draft --> Readback["Speech synthesis: interpreted entry"]
    Draft --> Save["Countdown or explicit save control"]
    Save --> Balance["Update customer balance"]
    Balance --> Store["localStorage"]
    Balance --> CSV["Customer-balance CSV"]
    Balance --> Reminder["Reminder preview"]
    Reminder --> WhatsApp["Open WhatsApp with prefilled text"]
```

There is no application-hosted speech model, LLM call, or database API in this
path. Parsing runs in JavaScript; the browser supplies recognition and synthesis.
The static server delivers files rather than authorizing ledger operations.

### Parse the Amount Before Treating Numbers as Interchangeable

The amount parser tries known Romanized Hindi compounds first, including
`aath sau`, `baarah sau`, and `teen sau pachas`. It then looks for integer digits
beside currency or balance words, a trailing number, and finally numbers not
followed by recognized trade units.

Customer lookup checks existing names before applying a short relational-name
pattern such as `bhai`, `didi`, `ji`, or `seth`. Entry type uses keywords:
`jama` or `chuka` indicates payment; otherwise credit is the default.

This keeps the implementation inspectable and requires no application API key.
The trade-off is a limited grammar: substring matches, integer extraction, and
defaults cannot safely interpret arbitrary commercial speech.

The standalone item summary is especially narrow. A probe containing
**“5 bori chawal aur 10 packet tel”** produced **“2 bori chawal, 1 kilo tel”**
there, while the modular parser retained the stated quantities. Neither path
should be described as unrestricted item extraction.

### A Draft Is an Intermediate State

The parsers emit four intents: `RECORD_TRANSACTION`, `CORRECTION`, `DISCARD`,
and `CONFIRM`. A supported correction updates a pending amount; without a
current draft, the same correction text becomes a discard.

For a newly parsed amount **greater than or equal to 5,000 rupees**,
`requires_verification` is set. The countdown checks that flag before starting.
This is an initial UI rule, not an authorization capability or a complete
validation layer.

Two implementation gaps matter:

1. Correction handlers update the amount without recomputing the flag. A draft
   changed from 800 to 5,000 can retain `requires_verification=false`.
2. The standalone parser recognizes `haan` as `CONFIRM`, but its handler has
   no `CONFIRM` branch. Its explicit save button remains the relevant control.
   The modular handler does implement that branch.

Speech readback occurs when a draft is created, before storage is updated.
Its wording is therefore feedback about interpretation, not proof that the
entry was durably saved. No audio timing or storage-success guarantee was
measured.

### Persistence Is a Local Balance View

Customer state is serialized to `localStorage` after React state changes.
Existing customers are matched by name rather than a verified external
identifier. Payments cannot make the stored balance negative.

The standalone application retains a balance and latest-entry summary rather
than an append-only transaction journal. Its CSV contains customer, phone,
outstanding amount, due-date label, and latest items. It is a balance snapshot,
not a signed audit trail or payment reconciliation report.

The “Today's Recovered” counter starts from a demo value of 350 and is held in
component state. It is not a persisted, date-filtered accounting calculation.
There is no account system, cross-device synchronization, backup service,
or recovery mechanism for cleared/corrupt browser storage.

### Reminders Hand Control to WhatsApp

The reminder modal shows a recipient and message, includes a hardcoded demo
UPI ID, and constructs an encoded `wa.me` link. The standalone modal also lets
the user enter a recipient number.

Opening that link does not send a message, attach a synthesized voice note,
collect money, or confirm UPI settlement. Audio preview is local playback.
Recipients and the demo UPI ID need review before real use; no reminder or
payment was sent during these checks.

## Decisions That Shape the System

| Decision | Engineering reason | Trade-off |
| --- | --- | --- |
| Browser speech APIs | Avoids application-managed speech credentials and infrastructure | Browser support, permissions, recognition services, and available voices vary |
| Deterministic domain grammar | Makes known amounts, names, and intent rules inspectable | Unseen wording, native scripts, decimals, and ambiguous clauses can fail |
| A visible pending draft | Creates an opportunity to inspect or correct interpretation | A short automatic-save window needs stronger validation and browser testing |
| Initial high-value flag | Pauses countdown for newly parsed large amounts | Corrections currently do not recalculate it |
| Local browser storage | Keeps the demo simple to run and preserves balances across reloads | No durable journal, account isolation, cross-device sync, or recovery service |
| WhatsApp deep links | Prepares a reminder without a paid messaging API | The user must send it externally; delivery and payment outcomes remain unknown |
| A standalone HTML entry | Makes static hosting and direct demonstration straightforward | Inline code duplicates the modular source and has diverged from its behavior |

## What the Checks Exposed

The following are current observations, not claims that fixes have already been
implemented. Exact inputs and returned fields are recorded in the
[verification receipt](docs/verification/engineering-parser-checks.json).

| Probe or inspection | Observed behavior | Engineering implication |
| --- | --- | --- |
| Standard credit and payment examples | Both parsers returned the expected customer, 800-credit and 350-payment values | Demonstrates selected Romanized text cases, not physical speech recognition |
| Larger item quantities | Standalone descriptions used fixed quantities; modular output retained 5 sacks and 10 packets | Consolidate the parser before relying on source-module results for the hosted page |
| Missing amount | Both emitted `RECORD_TRANSACTION` with amount zero | Missing or invalid required fields need explicit rejection before saving |
| Native Hindi script | The selected Devanagari input returned `Unknown Customer` and zero | A recognition-language selector does not establish native-script parser support |
| `650.50 rupaye` | Both extracted 50 rather than 650.50 | Currency parsing needs explicit decimal and format handling |
| Amount correction across the threshold | Reproducing the handler's object merge retained the old verification flag | Revalidate the full draft after every edit |
| Spoken confirmation in the standalone path | The parser emits `CONFIRM`; the handler does not apply it | Parser intent tests do not establish that the UI completes the action |
| Dates | Standalone labels are fixed; the modular helper uses a fixed reference date and UTC conversion of local dates | Current-clock and time-zone behavior need dedicated validation |

The `hi-IN`, `en-IN`, and `te-IN` selectors configure the browser's speech
locale. The checked parser examples use Latin-script Hindi/English strings.
Hindi and Telugu microphone accuracy, continuous-session state, timer behavior,
and correction callbacks were not tested.

## Recorded Outcomes

Checks were run on **December 5, 2026**, with **Node.js 24.11.0** in the
`Asia/Calcutta` time zone. The receipt records the source revision and SHA-256
hashes of the inspected parser and application files.

| Check | Result | Scope |
| --- | --- | --- |
| Existing scenario script | **7 passed, 0 failed** | Modular-parser checks of names, amounts, types, an initial threshold flag, correction, and discard |
| Inline/modular diagnostic probes | Nine input comparisons recorded | Observations include known failures; this is not a nine-pass acceptance suite |
| Correction-state probe | Old flag retained after changing 800 to 5,000 | Source-level simulation of the handler merge, not a browser run |
| Deployment inspection | Pages uploads root; Docker runs the static server | Configuration inspection, not a fresh deployment or container smoke test |

```sh
node test-user-scenarios.js
```

The scenario file's introductory comment says ten scenarios, but the actual
array contains seven. Its assertions cover selected fields, not complete item
descriptions, date correctness, persistence, or microphone behavior. It also
prints failure counters without setting a nonzero exit status when a case
fails; a zero process exit code alone is not a sufficient CI gate.

No Vite production build, physical microphone check, browser automation,
speech-latency benchmark, WhatsApp delivery test, UPI payment, or merchant study
was performed for this documentation update. Economic-impact figures in the
README are illustrative pitch targets, not observed application outcomes.

## Practical Limits

Local parsing and storage do not make the complete application offline.
The standalone page downloads React, ReactDOM, Babel, Tailwind, and fonts from
external services. Browser speech recognition may also send audio to a remote
recognition service; this implementation does not request on-device recognition
through `processLocally`. See the
[MDN SpeechRecognition documentation](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

The current implementation is a demonstration ledger, with narrow parsing
rules, demo dates and contact/payment details, mutable browser storage, and
unverified audio/UI behavior. The five-second window and high-value flag do not
establish that every saved entry was correctly interpreted or approved.

The next engineering steps are to share one parser between entry points,
validate required fields and amount formats, recompute draft checks after edits,
inject a clock for dates, and test the actual browser speech/save lifecycle.
Reliable persistent transaction history, export handling, and independent
merchant evaluation would be separate work.

## Explore the Implementation

- [index.html](index.html): the hosted standalone parser, React UI, timers, balance updates, CSV, and reminder modal.
- [src/engine/parser.js](src/engine/parser.js): modular amount, customer, item, date, and intent rules.
- [src/engine/speech.js](src/engine/speech.js): modular recognition and synthesis wrapper.
- [src/App.jsx](src/App.jsx): modular draft handling, balances, and transaction history.
- [src/components/ConfirmationCard.jsx](src/components/ConfirmationCard.jsx): modular countdown and explicit confirmation controls.
- [src/components/WhatsAppModal.jsx](src/components/WhatsAppModal.jsx): reminder preview and deep-link construction.
- [src/data/mockData.js](src/data/mockData.js): seeded customers and sample inputs.
- [test-user-scenarios.js](test-user-scenarios.js): the existing seven-case parser check.
- [docs/verification/engineering-parser-checks.json](docs/verification/engineering-parser-checks.json): source-bound observations and verification scope.
- [.github/workflows/deploy.yml](.github/workflows/deploy.yml), [Dockerfile](Dockerfile), and [server.js](server.js): static delivery paths.
