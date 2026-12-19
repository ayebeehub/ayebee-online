## What it is

Retail investors get tips. Analysts get frameworks. This agent runs the framework: the six-phase workflow a sell-side desk uses on a listed company, with every parameter graded in plain English and every number's source shown.

It runs on Indian listings first, US supported, tuned for a five-year horizon and a fifteen percent return target. It refuses to fake conviction — if the balance sheet is weak or the price is stretched, the verdict says AVOID and shows which checks failed.

## What it covers

Six phases, in order, every time:

- **Data and hard-stop gate** — filings, transcripts, shareholding, and the disqualifying checks first: pledging, auditor flags, chronic cash burn
- **Business context** — model, moat, cyclicality, concentration risk, so the numbers are read in a frame
- **Quality filters** — capital efficiency, the fifteen percent growth rule, cash-flow quality, solvency, governance, each graded PASS, FAIL or FLAG
- **Valuation** — peer comparison, relative multiples, and a dual DCF, bull and conservative, with inputs disclosed
- **Sentiment and events** — consensus, institutional flows, earnings-reaction history, a ninety-day event calendar
- **Verdict and strategy** — a quality score driving STRONG BUY, BUY, WATCH or AVOID, with an entry price and a staggered buy plan

A completed verdict comes back as a scorecard rather than a paragraph: return on capital against the bar, growth against the fifteen percent rule, free-cash-flow conversion, debt to equity, promoter pledging, valuation against fair value, and a bear-case downside — each with its number and its status. Forty-plus checks in total, plus a mandatory bear case with exit triggers and a specific entry price at a twenty percent margin of safety.

## Why I built it

Because a broker note that says "buy" and moves on is asking for trust it has not earned, and because the arithmetic that justifies a position is not actually secret. It is just tedious, and tedium is what agents are for.

## What I learned building it

- A mandatory bear case is the cheapest quality control in research. Being forced to argue the other side finds the things a bull case quietly skips.
- The hard-stop gate has to run first. Once you have modelled a company, you are invested in the model.
- "Here is the number and here is where it came from" is a different product from "here is my rating", even when the rating is the same.

## Closer

Name a ticker and I will run the full framework and hand you the graded verdict.
