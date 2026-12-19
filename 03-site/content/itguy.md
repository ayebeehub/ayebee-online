## What it is

ITGuy is an agent that runs this server. It lives in a Docker container with no host privileges and talks to me through Telegram, and it does the work I used to open a terminal for: deploy a site, check what is eating the disk, renew a certificate, take a backup, look at what broke overnight. Every state-changing action goes through a root-owned script I reviewed and installed myself, after an approval phrase I had to type exactly.

The container is the brain. The VPS is the hands. The scripts are the only bridge between them: no Docker socket, no raw sudo, no shell.

!p[ITGuy, the infrastructure agent behind this server](/art/builds/itguy-avatar.png)

The three deployments the old page stood behind were built from the back seat of a car, on a phone, in ten to twelve minutes each: a static portfolio from a PDF and a reference URL, a WordPress site with its own database, and this shelf's predecessor.

![[Telegram] One message, one reference, one PDF. It parsed the brief, picked the simplest deployment shape, asked two clarifying questions](/art/builds/tg-website-request.png)

It did not start building. It wrote a plan with the exact commands first, because the rule is that nothing changes on this server until a human has read what is about to happen.

![[Telegram] A plan with exact steps, then an approval phrase. "Ok" is not accepted — the phrase or nothing happens](/art/builds/tg-plan-approve.png)

That gate is the whole design. Everything after it is execution, verification, and a record.

## What it covers

Every action follows the same seven steps, in order, with no shortcuts:

- **Observe** — read-only inspection of the actual state, never assumed state
- **Plan** — concrete steps with exact commands, written out before anything runs
- **Approve** — an exact phrase from me, not a vague yes
- **Execute** — one step at a time, through vetted scripts only
- **Verify** — independently confirm: does the site answer, is the certificate valid, are the logs clean
- **Notify** — say what actually happened, including the parts that failed
- **Record** — an audit entry committed to git, timestamped and reviewable

What it is allowed to do without asking is deliberately boring: health, container inventory, disk, certificates, failed logins. What it is not allowed to do is the interesting part — no arbitrary shell, no firewall or SSH edits, no reboots, no deleting containers or backups, no reaching outside its own script allowlist.

Cron runs the rest unattended: a health report every morning, an SSL watch that flags anything under fourteen days, and a Sunday security and backup summary. Observation only, so none of it needs an approval gate.

![[Telegram] Action taken, DNS verified, audit entry committed](/art/builds/tg-execute-verify.png)

A deployment ends with evidence rather than a claim: the URL answering, the certificate valid, and the summary of what changed sitting in the chat where I can read it later.

![[Telegram] Site live: URL confirmed, certificate valid, summary of what changed and how](/art/builds/tg-site-live.png)

## Why I built it

Because I was deploying things from trains. The honest version: a laptop, a stable connection and thirty focused minutes were the tax on every small change, and most of my changes were small. A chat window that can do the boring ninety percent — while refusing to do the dangerous ten percent without a phrase — turned out to be worth more than a better terminal.

## What I learned building it

- Approval gates earn their keep only when they are exact. A fuzzy "ok" is a yes to whatever the agent inferred, which is the same as no gate at all.
- The interesting design work is in what the agent cannot do. Capability lists are easy; a short and honest list of refusals is the actual security model.
- An agent that reports its own success is not verification. The evidence has to come from outside the thing claiming it worked.

## Closer

The most interesting part of the design is what is missing from it. Ask me and I will walk you through the refusals.
