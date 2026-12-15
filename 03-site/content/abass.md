## What it is
ASS Screener (in full, AyeBee's ASS model screener; yes, the name is deliberate) scores AI models on the tasks I actually use them for. Each model gets a weighted score, 60% quality, 25% cost and 15% latency, so "best model" means best for a real job rather than best on a leaderboard.

## Why I built it
Because public benchmarks never make sense and I want to know how efficient models are at doing work. A leaderboard is a fine thing to read; it is a poor thing to buy against.

## For
People choosing a model for real work, who care what an answer costs and how long it takes as much as how clever it sounds.

## What I learned building it
- Once cost and latency count, the leaderboard reshuffles far more than you would expect.
- Writing the test tasks took longer than scoring the models.

## Closer
Pick a model on evidence. Or at least on better evidence.
