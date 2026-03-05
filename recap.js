// recap.js — Gmail → Slack DM recap script
// Runs via GitHub Actions on a cron schedule

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = "claude-sonnet-4-20250514";

const MCP_SERVERS = [
  { type: "url", url: "https://gmail.mcp.claude.com/mcp",  name: "gmail-mcp",
    authorization_token: process.env.GMAIL_MCP_TOKEN },
  { type: "url", url: "https://mcp.slack.com/mcp", name: "slack-mcp",
    authorization_token: process.env.SLACK_MCP_TOKEN },
];

const CLIENTS = [
  {
    name: "Proximo / 1800 Tequila", emoji: "🥃",
    domains: ["proximospirits.com", "1800tequila.com", "proximo.com"],
    contacts: ["Marta Alvarez-Pascual", "Alexander Monroy", "Steve Doan", "JJ Emru", "Becky Chung", "Camila Llano"],
    keywords: ["Proximo", "1800 Tequila", "1800", "Blanco", "Tequila"],
  },
  {
    name: "Coldwater Creek", emoji: "🌊",
    domains: ["coldwatercreek.com"],
    contacts: ["Kaitlin Brophy", "Erin Centkowski"],
    keywords: ["Coldwater Creek", "Coldwater"],
  },
  {
    name: "Ashley Madison / Ruby Life", emoji: "💎",
    domains: ["ashleymadison.com", "rubylife.com", "avid.com"],
    contacts: ["Brian Rappaport", "Kennedy Youtz"],
    keywords: ["Ashley Madison", "Ruby Life"],
  },
  {
    name: "Anthony's Goods / Prosecco Source", emoji: "🛒",
    domains: ["anthonysgoods.com", "proseccosource.com"],
    contacts: ["Brittany England", "Talar Derderian", "Ariana Nazarian", "Miranda Eprem", "Henry Cammack"],
    keywords: ["Anthony's Goods", "Anthonys Goods", "Prosecco Source"],
  },
];

async function callClaude(messages, system = "", maxTokens = 1500) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "mcp-client-2025-04-04",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      mcp_servers: MCP_SERVERS,
      messages,
      ...(system && { system }),
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${err}`);
  }
  return res.json();
}

function getText(data) {
  return (data.content || [])
    .filter(b => b.type === "text")
    .map(b => b.text)
    .join("\n")
    .trim();
}

function buildSearchQuery() {
  const domainQ = CLIENTS.flatMap(c => c.domains.map(d => `from:${d}`)).join(" OR ");
  const kwQ = CLIENTS.flatMap(c => c.keywords.map(k => `"${k}"`)).join(" OR ");
  return `(${domainQ} OR ${kwQ}) is:unread newer_than:1d`;
}

async function run() {
  console.log(`[${new Date().toISOString()}] Starting email recap...`);

  // 1. Fetch client emails
  console.log("Fetching client emails from Gmail...");
  const q = buildSearchQuery();
  const fetchRes = await callClaude([{
    role: "user",
    content: `Search Gmail with this query: "${q}". Return up to 25 threads. For each include: subject, sender, date, snippet, and whether it appears to be awaiting a reply from me (i.e. the last message is inbound).`,
  }]);
  const emailData = getText(fetchRes);
  console.log("Emails fetched.");

  // 2. Get Slack identity
  console.log("Looking up Slack user identity...");
  const slackRes = await callClaude([{
    role: "user",
    content: "Get my Slack user profile to find my user ID.",
  }]);
  const slackId = getText(slackRes);
  console.log("Slack identity found.");

  // 3. Build client context
  const now = new Date().toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "long", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  });

  const clientCtx = CLIENTS.map(c =>
    `- ${c.emoji} ${c.name} | Domains: ${c.domains.join(", ")} | Contacts: ${c.contacts.join(", ")}`
  ).join("\n");

  // 4. Summarize and send Slack DM
  console.log("Summarizing and sending Slack DM...");
  await callClaude([{
    role: "user",
    content: `Create a client email recap and send it as a Slack DM to myself (Slack context: ${slackId}).

CLIENTS:
${clientCtx}

FORMAT:
📬 *Email Recap — ${now} ET*

🚨 *CLIENT ALERTS — Awaiting Reply*
⚠️ [Emoji] [Client Name] | [Subject] | From: [sender] | [date] | [what's needed — 1 sentence]
(If none: "✅ No threads awaiting reply.")

📋 *Other Notable Threads*
• [1 line each, client emoji prefix if relevant]
(If none: omit this section.)

📊 *Summary:* X threads reviewed. X need attention.

EMAIL DATA:
${emailData}`,
  }], "You are a concise executive assistant. Send the recap as a Slack DM to the user.", 1500);

  console.log("✅ Recap sent to Slack DM.");
}

run().catch(err => {
  console.error("❌ Recap failed:", err.message);
  process.exit(1);
});
