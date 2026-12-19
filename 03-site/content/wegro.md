## What it is

WeGro is short for the Autonomous Website Growth Engine: four specialist agents working from one shared model of the business and optimising for one number, revenue. Traffic, CTR and rankings are read as evidence along the way; they are never reported as the outcome.

The problem it answers is a headcount problem. Doing this properly is four hires — someone to keep the site technically healthy, a content strategist and writer, a CRO with an analytics habit, and someone to stop the other three pulling in different directions. Most companies cannot justify that, so it happens as four disconnected part-time efforts instead.

!p[WeGro: four agents, one shared brain](/art/builds/wegro-avatar.png)

## What it covers

The four functions run as one coordinated department:

- **Website Manager** — uptime, Core Web Vitals, structured data, crawlability, broken links
- **Content Engine** — finds the money pages that should exist and do not, then plans and drafts them
- **Conversion Analyst** — funnel analysis, experiment design, the revenue attribution ledger
- **Coordinator** — sequences the other three, enforces budget, and holds conflicting changes instead of applying both

Everything reads from the **Business DNA**: a structured, versioned model of who you sell to, what you sell, how the brand speaks, what counts as a conversion, and when revenue actually turns on. It is built during onboarding, every field is confidence-tagged as confirmed, inferred or assumed, every change is a timestamped diff, and it is reviewed each quarter.

The loop is deliberately not a content treadmill: diagnose, map and plan, produce (only with first-party input and cited claims), analyse funnels, coordinate and score before anything ships, then attribute what it earned.

## Why I built it

Because "SEO agency" and "CRO consultant" and "content writer" are three invoices for what should be one department with one model of the business. The coordination is the product; the four agents are how the coordination gets executed.

## What I learned building it

- Guardrails belong at the gateway, not in the prompt. A prompt is a suggestion; a scoped credential is a wall.
- A model of the business that lives on the client's infrastructure and exports in full is a different sales conversation from a dashboard you rent.
- Conflicting changes need a coordinator that can say "not both", or two agents will cheerfully optimise the same page in opposite directions.

## Closer

It is your data, on your infrastructure, and it exports in full. Ask me about pricing on a walkthrough.
