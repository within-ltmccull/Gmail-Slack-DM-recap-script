# Gmail → Slack Recap

Sends an AI-generated client email recap to your Slack DM at **7 AM, 11 AM, and 4 PM ET** on weekdays.

---

## Setup

### 1. Create the repo

Create a new **private** GitHub repository. Add these two files:

```
recap.js
.github/workflows/email-recap.yml
```

### 2. Get your three API tokens

#### A) Anthropic API Key
1. Go to https://console.anthropic.com/settings/keys
2. Create a new key → copy it

#### B) Gmail MCP Token
1. Go to https://claude.ai/settings/integrations
2. Find **Gmail** → click **Connect** if not already connected
3. To get the bearer token, open Claude.ai in Chrome, open DevTools (F12)
4. Go to **Network** tab → send any message that uses Gmail
5. Find a request to `gmail.mcp.claude.com` → copy the `Authorization: Bearer ...` token

#### C) Slack MCP Token
Same process — find a request to `mcp.slack.com` and copy the bearer token.

> **Note:** MCP tokens from claude.ai expire periodically. If the recap stops working,
> refresh the tokens using the same method above.

### 3. Add secrets to GitHub

In your repo: **Settings → Secrets and variables → Actions → New repository secret**

| Secret name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `GMAIL_MCP_TOKEN` | Bearer token from Gmail MCP requests |
| `SLACK_MCP_TOKEN` | Bearer token from Slack MCP requests |

### 4. Enable Actions

Go to the **Actions** tab in your repo and click **"I understand my workflows, go ahead and enable them."**

---

## Running manually

In the **Actions** tab → select **Email Recap** → click **Run workflow**.

---

## Schedule

| Run | ET | UTC |
|---|---|---|
| Morning | 7:00 AM | 11:00 |
| Midday | 11:00 AM | 15:00 |
| Afternoon | 4:00 PM | 20:00 |

> ⚠️ **Daylight saving note:** GitHub Actions cron runs in UTC. The times above
> are set for **EDT (UTC-4)**, which is active March–November. In winter (EST, UTC-5),
> runs will appear 1 hour earlier (6 AM, 10 AM, 3 PM ET). Update the cron values
> by adding 1 to each UTC hour in November if you want exact times year-round.

---

## Clients monitored

| Client | Domains |
|---|---|
| 🥃 Proximo / 1800 Tequila | proximospirits.com, 1800tequila.com, proximo.com |
| 🌊 Coldwater Creek | coldwatercreek.com |
| 💎 Ashley Madison / Ruby Life | ashleymadison.com, rubylife.com, avid.com |
| 🛒 Anthony's Goods / Prosecco Source | anthonysgoods.com, proseccosource.com |
