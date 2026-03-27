#!/usr/bin/env node
/**
 * top-mcp-builders — Generate MCP server developer rankings by country.
 *
 * Uses the GitHub Search API to find repositories matching MCP server patterns,
 * groups contributors by location, and generates per-country markdown files.
 *
 * Usage:
 *   GITHUB_TOKEN=ghp_xxx node scripts/generate.js
 *   node scripts/generate.js --dry-run
 */

const { Octokit } = require("octokit");
const fs = require("fs");
const path = require("path");

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const DOCS_DIR = path.join(__dirname, "..", "docs");
const README_PATH = path.join(__dirname, "..", "README.md");
const DATA_PATH = path.join(__dirname, "..", "data");

const DRY_RUN = process.argv.includes("--dry-run");

const SEARCH_QUERIES = [
  "mcp-server in:name,description,topics",
  "model-context-protocol in:topics",
  "mcp in:topics language:TypeScript",
  "mcp in:topics language:Python",
  "mcp-server language:JavaScript",
];

// ISO country name -> slug used for filenames
const COUNTRIES = {
  "Taiwan": "taiwan",
  "Japan": "japan",
  "United States": "usa",
  "USA": "usa",
  "United Kingdom": "uk",
  "UK": "uk",
  "Germany": "germany",
  "India": "india",
  "China": "china",
  "South Korea": "south-korea",
  "Korea": "south-korea",
  "France": "france",
  "Canada": "canada",
  "Australia": "australia",
  "Brazil": "brazil",
  "Netherlands": "netherlands",
  "Singapore": "singapore",
  "Israel": "israel",
  "Sweden": "sweden",
  "Switzerland": "switzerland",
  "Spain": "spain",
  "Italy": "italy",
  "Poland": "poland",
  "Indonesia": "indonesia",
  "Vietnam": "vietnam",
  "Thailand": "thailand",
  "Russia": "russia",
  "Ukraine": "ukraine",
  "Turkey": "turkey",
  "Mexico": "mexico",
  "Argentina": "argentina",
  "Nigeria": "nigeria",
  "Kenya": "kenya",
  "South Africa": "south-africa",
  "Egypt": "egypt",
  "Portugal": "portugal",
  "Austria": "austria",
  "Belgium": "belgium",
  "Denmark": "denmark",
  "Finland": "finland",
  "Norway": "norway",
  "Ireland": "ireland",
  "New Zealand": "new-zealand",
  "Czech Republic": "czech-republic",
  "Romania": "romania",
  "Philippines": "philippines",
  "Malaysia": "malaysia",
  "Pakistan": "pakistan",
  "Bangladesh": "bangladesh",
  "Colombia": "colombia",
  "Chile": "chile",
  "Peru": "peru",
};

// Reverse lookup: normalise location string -> country slug
function normaliseLocation(loc) {
  if (!loc) return null;
  const upper = loc.trim();
  // Direct match
  for (const [key, slug] of Object.entries(COUNTRIES)) {
    if (upper.toLowerCase().includes(key.toLowerCase())) return slug;
  }
  // City heuristics
  const cityMap = {
    "tokyo": "japan", "osaka": "japan", "kyoto": "japan", "fukuoka": "japan",
    "taipei": "taiwan", "kaohsiung": "taiwan", "tainan": "taiwan", "hsinchu": "taiwan",
    "san francisco": "usa", "new york": "usa", "seattle": "usa", "austin": "usa",
    "los angeles": "usa", "chicago": "usa", "boston": "usa", "denver": "usa",
    "portland": "usa", "sf": "usa", "nyc": "usa", "bay area": "usa", "silicon valley": "usa",
    "london": "uk", "manchester": "uk", "edinburgh": "uk", "cambridge": "uk",
    "berlin": "germany", "munich": "germany", "hamburg": "germany", "frankfurt": "germany",
    "bangalore": "india", "bengaluru": "india", "mumbai": "india", "delhi": "india",
    "hyderabad": "india", "pune": "india", "chennai": "india",
    "beijing": "china", "shanghai": "china", "shenzhen": "china", "hangzhou": "china",
    "guangzhou": "china", "chengdu": "china",
    "seoul": "south-korea", "busan": "south-korea",
    "paris": "france", "lyon": "france",
    "toronto": "canada", "vancouver": "canada", "montreal": "canada",
    "sydney": "australia", "melbourne": "australia",
    "sao paulo": "brazil", "rio": "brazil",
    "amsterdam": "netherlands", "rotterdam": "netherlands",
    "tel aviv": "israel", "jerusalem": "israel",
    "stockholm": "sweden", "zurich": "switzerland", "geneva": "switzerland",
    "madrid": "spain", "barcelona": "spain",
    "rome": "italy", "milan": "italy",
    "warsaw": "poland", "krakow": "poland",
    "jakarta": "indonesia",
    "ho chi minh": "vietnam", "hanoi": "vietnam",
    "bangkok": "thailand",
    "moscow": "russia", "saint petersburg": "russia",
    "kyiv": "ukraine",
    "istanbul": "turkey", "ankara": "turkey",
    "mexico city": "mexico",
    "buenos aires": "argentina",
    "lagos": "nigeria",
    "nairobi": "kenya",
    "johannesburg": "south-africa", "cape town": "south-africa",
    "cairo": "egypt",
    "lisbon": "portugal",
    "vienna": "austria",
    "brussels": "belgium",
    "copenhagen": "denmark",
    "helsinki": "finland",
    "oslo": "norway",
    "dublin": "ireland",
    "auckland": "new-zealand", "wellington": "new-zealand",
    "prague": "czech-republic",
    "bucharest": "romania",
    "manila": "philippines",
    "kuala lumpur": "malaysia",
    "karachi": "pakistan", "lahore": "pakistan",
    "dhaka": "bangladesh",
    "bogota": "colombia",
    "santiago": "chile",
    "lima": "peru",
  };
  const lower = upper.toLowerCase();
  for (const [city, slug] of Object.entries(cityMap)) {
    if (lower.includes(city)) return slug;
  }
  return null;
}

// Slug -> display name
const SLUG_TO_NAME = {};
for (const [name, slug] of Object.entries(COUNTRIES)) {
  if (!SLUG_TO_NAME[slug]) SLUG_TO_NAME[slug] = name;
}

// Country flag emoji
const FLAGS = {
  "taiwan": "\ud83c\uddf9\ud83c\uddfc", "japan": "\ud83c\uddef\ud83c\uddf5",
  "usa": "\ud83c\uddfa\ud83c\uddf8", "uk": "\ud83c\uddec\ud83c\udde7",
  "germany": "\ud83c\udde9\ud83c\uddea", "india": "\ud83c\uddee\ud83c\uddf3",
  "china": "\ud83c\udde8\ud83c\uddf3", "south-korea": "\ud83c\uddf0\ud83c\uddf7",
  "france": "\ud83c\uddeb\ud83c\uddf7", "canada": "\ud83c\udde8\ud83c\udde6",
  "australia": "\ud83c\udde6\ud83c\uddfa", "brazil": "\ud83c\udde7\ud83c\uddf7",
  "netherlands": "\ud83c\uddf3\ud83c\uddf1", "singapore": "\ud83c\uddf8\ud83c\uddec",
  "israel": "\ud83c\uddee\ud83c\uddf1", "sweden": "\ud83c\uddf8\ud83c\uddea",
  "switzerland": "\ud83c\udde8\ud83c\udded", "spain": "\ud83c\uddea\ud83c\uddf8",
  "italy": "\ud83c\uddee\ud83c\uddf9", "poland": "\ud83c\uddf5\ud83c\uddf1",
  "indonesia": "\ud83c\uddee\ud83c\udde9", "vietnam": "\ud83c\uddfb\ud83c\uddf3",
  "thailand": "\ud83c\uddf9\ud83c\udded", "russia": "\ud83c\uddf7\ud83c\uddfa",
  "ukraine": "\ud83c\uddfa\ud83c\udde6", "turkey": "\ud83c\uddf9\ud83c\uddf7",
  "mexico": "\ud83c\uddf2\ud83c\uddfd", "argentina": "\ud83c\udde6\ud83c\uddf7",
  "nigeria": "\ud83c\uddf3\ud83c\uddec", "kenya": "\ud83c\uddf0\ud83c\uddea",
  "south-africa": "\ud83c\uddff\ud83c\udde6", "egypt": "\ud83c\uddea\ud83c\uddec",
  "portugal": "\ud83c\uddf5\ud83c\uddf9", "austria": "\ud83c\udde6\ud83c\uddf9",
  "belgium": "\ud83c\udde7\ud83c\uddea", "denmark": "\ud83c\udde9\ud83c\uddf0",
  "finland": "\ud83c\uddeb\ud83c\uddee", "norway": "\ud83c\uddf3\ud83c\uddf4",
  "ireland": "\ud83c\uddee\ud83c\uddea", "new-zealand": "\ud83c\uddf3\ud83c\uddff",
  "czech-republic": "\ud83c\udde8\ud83c\uddff", "romania": "\ud83c\uddf7\ud83c\uddf4",
  "philippines": "\ud83c\uddf5\ud83c\udded", "malaysia": "\ud83c\uddf2\ud83c\uddfe",
  "pakistan": "\ud83c\uddf5\ud83c\uddf0", "bangladesh": "\ud83c\udde7\ud83c\udde9",
  "colombia": "\ud83c\udde8\ud83c\uddf4", "chile": "\ud83c\udde8\ud83c\uddf1",
  "peru": "\ud83c\uddf5\ud83c\uddea",
};

// ---------------------------------------------------------------------------
// GitHub API helpers
// ---------------------------------------------------------------------------

const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

/** Sleep ms — respect rate limits */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Search repos matching a query. Returns up to `maxPages` pages (100 items each).
 * Handles rate limiting with exponential backoff.
 */
async function searchRepos(query, maxPages = 10) {
  const repos = [];
  for (let page = 1; page <= maxPages; page++) {
    try {
      const { data } = await octokit.rest.search.repos({
        q: query,
        sort: "stars",
        order: "desc",
        per_page: 100,
        page,
      });
      repos.push(...data.items);
      if (data.items.length < 100) break; // last page
      // Rate-limit: search API allows 30 req/min for authenticated users
      await sleep(2500);
    } catch (err) {
      if (err.status === 403 || err.status === 429) {
        const reset = err.response?.headers?.["x-ratelimit-reset"];
        const waitMs = reset ? (Number(reset) * 1000 - Date.now() + 1000) : 60000;
        console.log(`Rate limited. Waiting ${Math.ceil(waitMs / 1000)}s...`);
        await sleep(Math.max(waitMs, 5000));
        page--; // retry this page
      } else {
        console.error(`Search error for "${query}" page ${page}:`, err.message);
        break;
      }
    }
  }
  return repos;
}

/**
 * Fetch a user's profile (location, bio, etc.). Cached.
 */
const userCache = new Map();
async function fetchUser(login) {
  if (userCache.has(login)) return userCache.get(login);
  try {
    const { data } = await octokit.rest.users.getByUsername({ username: login });
    userCache.set(login, data);
    await sleep(200); // stay well under 5000 req/h
    return data;
  } catch (err) {
    console.error(`Failed to fetch user ${login}:`, err.message);
    userCache.set(login, null);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Main logic
// ---------------------------------------------------------------------------

async function main() {
  console.log("=== top-mcp-builders generator ===");
  console.log(`Dry run: ${DRY_RUN}`);

  // 1. Collect all MCP-related repos
  console.log("\n[1/5] Searching for MCP repositories...");
  const allRepos = [];
  for (const q of SEARCH_QUERIES) {
    console.log(`  Query: "${q}"`);
    const results = await searchRepos(q, 5);
    console.log(`    Found ${results.length} repos`);
    allRepos.push(...results);
  }

  // Deduplicate by repo id
  const repoMap = new Map();
  for (const r of allRepos) {
    if (!repoMap.has(r.id)) repoMap.set(r.id, r);
  }
  const uniqueRepos = [...repoMap.values()];
  console.log(`\nTotal unique repos: ${uniqueRepos.length}`);

  // 2. Build per-user stats
  console.log("\n[2/5] Aggregating per-user stats...");
  const userStats = new Map(); // login -> { repos, stars, avatar_url }
  for (const repo of uniqueRepos) {
    const login = repo.owner.login;
    if (!userStats.has(login)) {
      userStats.set(login, {
        login,
        avatar_url: repo.owner.avatar_url,
        repos: [],
        totalStars: 0,
      });
    }
    const u = userStats.get(login);
    u.repos.push({ name: repo.full_name, stars: repo.stargazers_count });
    u.totalStars += repo.stargazers_count;
  }
  console.log(`Unique users/orgs: ${userStats.size}`);

  // 3. Fetch user locations (top users first by star count)
  console.log("\n[3/5] Fetching user locations...");
  const sorted = [...userStats.values()].sort((a, b) => b.totalStars - a.totalStars);
  // Limit to top 2000 to avoid massive API usage
  const topUsers = sorted.slice(0, 2000);

  const countryBuilders = {}; // slug -> [builder]
  let locResolved = 0;
  let locMissing = 0;

  for (let i = 0; i < topUsers.length; i++) {
    const u = topUsers[i];
    const profile = await fetchUser(u.login);
    const country = normaliseLocation(profile?.location);
    if (country) {
      if (!countryBuilders[country]) countryBuilders[country] = [];
      countryBuilders[country].push({
        rank: 0,
        login: u.login,
        avatar_url: u.avatar_url,
        mcpServers: u.repos.length,
        totalStars: u.totalStars,
        location: profile?.location || "",
        bio: (profile?.bio || "").replace(/\|/g, " ").replace(/\n/g, " ").substring(0, 100),
        profileUrl: `https://github.com/${u.login}`,
      });
      locResolved++;
    } else {
      locMissing++;
    }

    if ((i + 1) % 100 === 0) {
      console.log(`  Processed ${i + 1}/${topUsers.length} (${locResolved} located, ${locMissing} unknown)`);
    }
  }
  console.log(`Location resolved: ${locResolved}, Unknown: ${locMissing}`);

  // 4. Sort and rank within each country
  console.log("\n[4/5] Generating country markdown files...");
  if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
  if (!fs.existsSync(DATA_PATH)) fs.mkdirSync(DATA_PATH, { recursive: true });

  const countrySummary = []; // for README

  for (const [slug, builders] of Object.entries(countryBuilders)) {
    // Sort by total stars desc, then by MCP server count desc
    builders.sort((a, b) => b.totalStars - a.totalStars || b.mcpServers - a.mcpServers);

    // Assign ranks (top 50)
    const top50 = builders.slice(0, 50);
    top50.forEach((b, i) => (b.rank = i + 1));

    const name = SLUG_TO_NAME[slug] || slug;
    const flag = FLAGS[slug] || "";

    // Generate markdown
    const md = generateCountryMarkdown(name, flag, slug, top50, builders.length);

    if (!DRY_RUN) {
      fs.writeFileSync(path.join(DOCS_DIR, `${slug}.md`), md, "utf-8");
    }

    countrySummary.push({
      slug,
      name,
      flag,
      count: builders.length,
      topUser: top50[0]?.login || "N/A",
      topStars: top50[0]?.totalStars || 0,
    });

    console.log(`  ${flag} ${name}: ${builders.length} builders (top: @${top50[0]?.login})`);
  }

  // Save raw data
  if (!DRY_RUN) {
    fs.writeFileSync(
      path.join(DATA_PATH, "rankings.json"),
      JSON.stringify({ generated: new Date().toISOString(), countries: countryBuilders }, null, 2),
      "utf-8"
    );
  }

  // 5. Update README
  console.log("\n[5/5] Updating README.md...");
  countrySummary.sort((a, b) => b.count - a.count);
  const readme = generateReadme(countrySummary, uniqueRepos.length, userStats.size);
  if (!DRY_RUN) {
    fs.writeFileSync(README_PATH, readme, "utf-8");
  }

  console.log("\nDone!");
  console.log(`  Repos indexed: ${uniqueRepos.length}`);
  console.log(`  Users processed: ${topUsers.length}`);
  console.log(`  Countries: ${countrySummary.length}`);
}

// ---------------------------------------------------------------------------
// Markdown generators
// ---------------------------------------------------------------------------

function generateCountryMarkdown(countryName, flag, slug, builders, totalCount) {
  const now = new Date().toISOString().split("T")[0];
  let md = `# ${flag} Top MCP Builders in ${countryName}\n\n`;
  md += `<p align="center">\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders">\n`;
  md += `    <img src="https://img.shields.io/badge/Back%20to-Main%20Ranking-blue?style=for-the-badge" alt="Back to Main" />\n`;
  md += `  </a>\n`;
  md += `</p>\n\n`;
  md += `> Ranking of top MCP (Model Context Protocol) server developers in **${countryName}**.\n`;
  md += `> Total builders tracked: **${totalCount}** | Showing top ${builders.length} | Updated: ${now}\n\n`;

  if (builders.length === 0) {
    md += `_No MCP builders with a public location in ${countryName} found yet. [Add your location](https://github.com/settings/profile) to appear here!_\n`;
    return md;
  }

  md += `| Rank | Builder | MCP Servers | Total Stars | Profile |\n`;
  md += `|---:|---|:---:|:---:|---|\n`;

  for (const b of builders) {
    const avatar = `<img src="${b.avatar_url}" width="32" height="32" alt="${b.login}" />`;
    md += `| ${b.rank} | ${avatar} **[${b.login}](${b.profileUrl})** | ${b.mcpServers} | ${b.totalStars} | [Profile](${b.profileUrl}) |\n`;
  }

  md += `\n---\n\n`;
  md += `<p align="center">\n`;
  md += `  Don't see yourself? <a href="https://github.com/settings/profile">Set your GitHub location</a> to <strong>${countryName}</strong> and build MCP servers!\n`;
  md += `</p>\n\n`;
  md += `<p align="center">\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders">\n`;
  md += `    <img src="https://img.shields.io/github/stars/yedanyagamiai-cmd/top-mcp-builders?style=social" alt="Stars" />\n`;
  md += `  </a>\n`;
  md += `</p>\n`;

  return md;
}

function generateReadme(countrySummary, totalRepos, totalUsers) {
  const now = new Date().toISOString().split("T")[0];

  let md = `<h1 align="center">\n`;
  md += `  Top MCP Server Builders \ud83c\udfc6\n`;
  md += `</h1>\n\n`;

  md += `<p align="center">\n`;
  md += `  <strong>Ranking of developers building <a href="https://modelcontextprotocol.io">Model Context Protocol</a> servers, updated daily.</strong>\n`;
  md += `</p>\n\n`;

  md += `<p align="center">\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders/stargazers">\n`;
  md += `    <img src="https://img.shields.io/github/stars/yedanyagamiai-cmd/top-mcp-builders?style=for-the-badge&color=yellow" alt="Stars" />\n`;
  md += `  </a>\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders/blob/main/LICENSE">\n`;
  md += `    <img src="https://img.shields.io/github/license/yedanyagamiai-cmd/top-mcp-builders?style=for-the-badge" alt="License" />\n`;
  md += `  </a>\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders/actions">\n`;
  md += `    <img src="https://img.shields.io/github/actions/workflow/status/yedanyagamiai-cmd/top-mcp-builders/update.yml?style=for-the-badge&label=daily%20update" alt="Workflow" />\n`;
  md += `  </a>\n`;
  md += `</p>\n\n`;

  md += `---\n\n`;

  // Stats section
  md += `## \ud83d\udcca MCP Ecosystem Stats\n\n`;
  md += `| Metric | Value |\n`;
  md += `|--------|-------|\n`;
  md += `| MCP Repos Indexed | **${totalRepos.toLocaleString()}** |\n`;
  md += `| Unique Builders | **${totalUsers.toLocaleString()}** |\n`;
  md += `| Countries Tracked | **${countrySummary.length}** |\n`;
  md += `| npm Monthly Downloads | **97M+** |\n`;
  md += `| Smithery Listed Servers | **10,000+** |\n`;
  md += `| Last Updated | ${now} |\n\n`;

  // How it works
  md += `## \ud83d\udd0d How It Works\n\n`;
  md += `1. **Daily scan** of GitHub for repositories with MCP server patterns\n`;
  md += `2. **Group by location** using developer profile data\n`;
  md += `3. **Rank by impact** (total stars on MCP repos)\n`;
  md += `4. **Auto-commit** updated rankings every day at 06:00 UTC\n\n`;

  // Country table
  md += `## \ud83c\udf0d Rankings by Country\n\n`;
  md += `| # | Country | Builders | Top Builder | Stars | Link |\n`;
  md += `|--:|---------|:--------:|-------------|:-----:|------|\n`;

  countrySummary.forEach((c, i) => {
    md += `| ${i + 1} | ${c.flag} ${c.name} | ${c.count} | [@${c.topUser}](https://github.com/${c.topUser}) | ${c.topStars} | [View](docs/${c.slug}.md) |\n`;
  });

  md += `\n`;

  // Check your ranking CTA
  md += `## \ud83c\udfaf Check Your Ranking\n\n`;
  md += `1. Make sure your [GitHub profile](https://github.com/settings/profile) has a **location** set\n`;
  md += `2. Build and publish MCP servers (repos with \`mcp-server\` in name or \`mcp\` topic)\n`;
  md += `3. Rankings update daily at 06:00 UTC\n`;
  md += `4. Find your country page above and search for your username\n\n`;

  // How to get ranked higher
  md += `## \ud83d\ude80 How to Climb the Rankings\n\n`;
  md += `- **Build quality MCP servers** that solve real problems\n`;
  md += `- **Get stars** by writing great documentation and READMEs\n`;
  md += `- **Publish to npm** and list on [Smithery](https://smithery.ai)\n`;
  md += `- **Use the \`mcp\` topic** on your GitHub repos\n`;
  md += `- **Set your location** in your GitHub profile\n\n`;

  // Share
  md += `## \ud83d\udce3 Share\n\n`;
  md += `<p align="center">\n`;
  md += `  <a href="https://twitter.com/intent/tweet?text=Check%20out%20the%20Top%20MCP%20Server%20Builders%20ranking!%20%F0%9F%8F%86&url=https://github.com/yedanyagamiai-cmd/top-mcp-builders">\n`;
  md += `    <img src="https://img.shields.io/badge/Share%20on-Twitter-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white" alt="Twitter" />\n`;
  md += `  </a>\n`;
  md += `  <a href="https://www.linkedin.com/sharing/share-offsite/?url=https://github.com/yedanyagamiai-cmd/top-mcp-builders">\n`;
  md += `    <img src="https://img.shields.io/badge/Share%20on-LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />\n`;
  md += `  </a>\n`;
  md += `  <a href="https://www.reddit.com/submit?url=https://github.com/yedanyagamiai-cmd/top-mcp-builders&title=Top%20MCP%20Server%20Builders%20-%20Worldwide%20Ranking">\n`;
  md += `    <img src="https://img.shields.io/badge/Share%20on-Reddit-FF4500?style=for-the-badge&logo=reddit&logoColor=white" alt="Reddit" />\n`;
  md += `  </a>\n`;
  md += `  <a href="https://news.ycombinator.com/submitlink?u=https://github.com/yedanyagamiai-cmd/top-mcp-builders&t=Top%20MCP%20Server%20Builders%20-%20Worldwide%20Ranking">\n`;
  md += `    <img src="https://img.shields.io/badge/Share%20on-Hacker%20News-F0652F?style=for-the-badge&logo=ycombinator&logoColor=white" alt="Hacker News" />\n`;
  md += `  </a>\n`;
  md += `</p>\n\n`;

  // Star CTA
  md += `---\n\n`;
  md += `<h2 align="center">\u2b50 Don't forget to star this repository! \u2b50</h2>\n\n`;
  md += `<p align="center">\n`;
  md += `  If you find this ranking useful, please give it a star. It helps others discover MCP builders worldwide.\n`;
  md += `</p>\n\n`;

  // Footer
  md += `---\n\n`;
  md += `<p align="center">\n`;
  md += `  Maintained by <a href="https://github.com/yedanyagamiai-cmd"><strong>@yedanyagamiai-cmd</strong></a>\n`;
  md += `  &bull;\n`;
  md += `  <a href="https://ko-fi.com/yedanyagamiai">Ko-fi</a>\n`;
  md += `  &bull;\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders/issues">Report Issue</a>\n`;
  md += `</p>\n\n`;
  md += `<p align="center">\n`;
  md += `  <sub>Inspired by <a href="https://github.com/gayanvoice/top-github-users">top-github-users</a>. Data sourced from GitHub API.</sub>\n`;
  md += `</p>\n`;

  return md;
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
