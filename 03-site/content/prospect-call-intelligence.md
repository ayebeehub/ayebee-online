## What it is

Every AI note-taker on the market answers "what was discussed?" — accurately, and uselessly. This one answers a different question: what did the call tell us about whether this deal moves, what is missing from the product, and where the positioning is landing versus the competition.

Every discrete statement from the buyer is coded rather than paraphrased: Asks, Objections, Non-negotiables, AI stance, Proof-requests, competitive mentions. Product gaps are separated from enablement gaps, so product and sales leadership can tell what to build from what to train. Priority signals are ranked, and the output feeds the PMM and sales loop instead of a folder of minutes.

!p[Vikraya, the call intelligence agent](/art/builds/vikraya-dp.png)

## What it covers

The pipeline is two stages and neither substitutes for the other. The LLM codes intent into a controlled vocabulary; Python renders the intelligence deterministically. Paste a transcript from Teams, Zoom, Meet or a read.ai export — any format, filler words and all — and it runs with no configuration.

It writes two CSVs — `call_data` (33 columns, one row) and `signal_data` (18 columns, one row per discrete signal) — and `build_call_analysis.py` turns them into a five-tab workbook: Dashboard, Drilldowns, Calc, Signal_Data, Call_Data, with twelve KPI tiles, eight charts and hyperlinked drilldowns. The LLM never touches the spreadsheet, so the same coded call always produces the same workbook.

![[Workbook] Dashboard: twelve KPI tiles — signals, asks, objections, non-negotiables, AI signals, proof requests, product gaps, roadmap, enablement gaps, dealbreakers — over eight charts](/art/builds/cas1.png)

The tiles are a summary, not the record. Every number on that page drills through to the specific sentence in the call that produced it, which is the only reason a sales leader will trust a coded count.

![[Workbook] Signal_Data: every coded signal with its demand object class, verbatim quote, speaker role, priority and sentiment](/art/builds/cas2.png)

The part that makes it repeatable is not the model, it is the vocabulary. Fifteen-plus fields carry fixed allowed values — vertical, region, deal stage, capability area, signal type — and thirteen tie-break rules settle the cases people argue about: product gap versus enablement gap, non-negotiable versus objection, which capability a mention belongs to. Two analysts coding the same call land in the same place.

![[Workbook] The codebook: controlled values for every field, identical on every call](/art/builds/cas3.png)

The rules matter more than the vocabulary when a call is ambiguous, because ambiguity is where two people quietly code the same sentence differently and the aggregate number becomes fiction.

![[Workbook] Decision rules: the thirteen tie-breaks that remove subjective coding](/art/builds/cas4.png)

All of it ends at the same place: a filtered row you can read out loud in a pipeline review, with the buyer's own words attached.

![[Workbook] The drilldown, from a KPI tile back to the underlying signal row](/art/builds/cas5.png)

## Why I built it

Because I kept reading call summaries that were accurate and told me nothing, and because "the rep says they loved it" is not a forecast. I wanted the buyer's own words, classified, in a form a PMM could act on the same afternoon.

## What I learned building it

- A controlled vocabulary beats a clever prompt. The coding is the product; the summarising is the commodity.
- Separating product gaps from enablement gaps changed who got the output, and therefore whether anything happened after the call.
- Keeping the render in Python and the coding in the model made the workbook trustworthy in a way that a single all-LLM pass never was.

## Closer

Ask me for a live run on a real transcript. Over a hundred calls have gone through it.
