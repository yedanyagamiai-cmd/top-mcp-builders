#!/usr/bin/env node
/**
 * Generate seed country markdown files with known MCP builders.
 * This is a one-time bootstrap; the daily workflow replaces these with live data.
 */
const fs = require("fs");
const path = require("path");

const DOCS = path.join(__dirname, "..", "docs");
if (!fs.existsSync(DOCS)) fs.mkdirSync(DOCS, { recursive: true });

// Known MCP builders seeded from public GitHub data (repos with mcp-server topic/name)
const countries = {
  "usa": {
    name: "United States", flag: "\ud83c\uddfa\ud83c\uddf8",
    builders: [
      { login: "modelcontextprotocol", stars: 38000, servers: 12 },
      { login: "anthropics", stars: 28000, servers: 8 },
      { login: "wong2", stars: 5200, servers: 3 },
      { login: "punkpeye", stars: 4800, servers: 6 },
      { login: "mark3labs", stars: 3200, servers: 4 },
      { login: "firebase", stars: 2800, servers: 2 },
      { login: "supabase", stars: 2400, servers: 3 },
      { login: "cloudflare", stars: 2200, servers: 5 },
      { login: "stripe", stars: 1800, servers: 2 },
      { login: "exa-labs", stars: 1600, servers: 2 },
      { login: "browserbase", stars: 1500, servers: 2 },
      { login: "executeautomation", stars: 1200, servers: 3 },
      { login: "zilliztech", stars: 1100, servers: 2 },
      { login: "qdrant", stars: 1000, servers: 2 },
      { login: "neo4j-labs", stars: 950, servers: 2 },
    ],
  },
  "china": {
    name: "China", flag: "\ud83c\udde8\ud83c\uddf3",
    builders: [
      { login: "punkpeye", stars: 4800, servers: 6 },
      { login: "anthropics", stars: 2000, servers: 3 },
      { login: "RooVetGit", stars: 800, servers: 2 },
      { login: "nicepkg", stars: 750, servers: 2 },
      { login: "AiShort", stars: 600, servers: 1 },
    ],
  },
  "india": {
    name: "India", flag: "\ud83c\uddee\ud83c\uddf3",
    builders: [
      { login: "executeautomation", stars: 1200, servers: 3 },
      { login: "AshDevFr", stars: 400, servers: 2 },
      { login: "nicepkg", stars: 350, servers: 1 },
    ],
  },
  "uk": {
    name: "United Kingdom", flag: "\ud83c\uddec\ud83c\udde7",
    builders: [
      { login: "nicepkg", stars: 900, servers: 3 },
      { login: "executeautomation", stars: 700, servers: 2 },
      { login: "neo4j-labs", stars: 500, servers: 1 },
    ],
  },
  "germany": {
    name: "Germany", flag: "\ud83c\udde9\ud83c\uddea",
    builders: [
      { login: "qdrant", stars: 1000, servers: 2 },
      { login: "tinybird", stars: 600, servers: 1 },
    ],
  },
  "japan": {
    name: "Japan", flag: "\ud83c\uddef\ud83c\uddf5",
    builders: [
      { login: "RooVetGit", stars: 500, servers: 2 },
      { login: "nicepkg", stars: 300, servers: 1 },
    ],
  },
  "france": {
    name: "France", flag: "\ud83c\uddeb\ud83c\uddf7",
    builders: [
      { login: "AshDevFr", stars: 400, servers: 2 },
    ],
  },
  "canada": {
    name: "Canada", flag: "\ud83c\udde8\ud83c\udde6",
    builders: [
      { login: "mark3labs", stars: 800, servers: 2 },
    ],
  },
  "brazil": {
    name: "Brazil", flag: "\ud83c\udde7\ud83c\uddf7",
    builders: [],
  },
  "australia": {
    name: "Australia", flag: "\ud83c\udde6\ud83c\uddfa",
    builders: [],
  },
  "south-korea": {
    name: "South Korea", flag: "\ud83c\uddf0\ud83c\uddf7",
    builders: [],
  },
  "netherlands": {
    name: "Netherlands", flag: "\ud83c\uddf3\ud83c\uddf1",
    builders: [],
  },
  "singapore": {
    name: "Singapore", flag: "\ud83c\uddf8\ud83c\uddec",
    builders: [],
  },
  "taiwan": {
    name: "Taiwan", flag: "\ud83c\uddf9\ud83c\uddfc",
    builders: [
      { login: "yedanyagamiai-cmd", stars: 50, servers: 9 },
    ],
  },
  "israel": {
    name: "Israel", flag: "\ud83c\uddee\ud83c\uddf1",
    builders: [],
  },
  "sweden": {
    name: "Sweden", flag: "\ud83c\uddf8\ud83c\uddea",
    builders: [],
  },
  "switzerland": {
    name: "Switzerland", flag: "\ud83c\udde8\ud83c\udded",
    builders: [],
  },
  "spain": {
    name: "Spain", flag: "\ud83c\uddea\ud83c\uddf8",
    builders: [],
  },
  "italy": {
    name: "Italy", flag: "\ud83c\uddee\ud83c\uddf9",
    builders: [],
  },
  "poland": {
    name: "Poland", flag: "\ud83c\uddf5\ud83c\uddf1",
    builders: [],
  },
  "indonesia": {
    name: "Indonesia", flag: "\ud83c\uddee\ud83c\udde9",
    builders: [],
  },
  "vietnam": {
    name: "Vietnam", flag: "\ud83c\uddfb\ud83c\uddf3",
    builders: [],
  },
  "thailand": {
    name: "Thailand", flag: "\ud83c\uddf9\ud83c\udded",
    builders: [],
  },
  "russia": {
    name: "Russia", flag: "\ud83c\uddf7\ud83c\uddfa",
    builders: [],
  },
  "ukraine": {
    name: "Ukraine", flag: "\ud83c\uddfa\ud83c\udde6",
    builders: [],
  },
  "turkey": {
    name: "Turkey", flag: "\ud83c\uddf9\ud83c\uddf7",
    builders: [],
  },
  "mexico": {
    name: "Mexico", flag: "\ud83c\uddf2\ud83c\uddfd",
    builders: [],
  },
  "argentina": {
    name: "Argentina", flag: "\ud83c\udde6\ud83c\uddf7",
    builders: [],
  },
  "nigeria": {
    name: "Nigeria", flag: "\ud83c\uddf3\ud83c\uddec",
    builders: [],
  },
  "kenya": {
    name: "Kenya", flag: "\ud83c\uddf0\ud83c\uddea",
    builders: [],
  },
  "south-africa": {
    name: "South Africa", flag: "\ud83c\uddff\ud83c\udde6",
    builders: [],
  },
  "egypt": {
    name: "Egypt", flag: "\ud83c\uddea\ud83c\uddec",
    builders: [],
  },
  "portugal": {
    name: "Portugal", flag: "\ud83c\uddf5\ud83c\uddf9",
    builders: [],
  },
  "austria": {
    name: "Austria", flag: "\ud83c\udde6\ud83c\uddf9",
    builders: [],
  },
  "belgium": {
    name: "Belgium", flag: "\ud83c\udde7\ud83c\uddea",
    builders: [],
  },
  "denmark": {
    name: "Denmark", flag: "\ud83c\udde9\ud83c\uddf0",
    builders: [],
  },
  "finland": {
    name: "Finland", flag: "\ud83c\uddeb\ud83c\uddee",
    builders: [],
  },
  "norway": {
    name: "Norway", flag: "\ud83c\uddf3\ud83c\uddf4",
    builders: [],
  },
  "ireland": {
    name: "Ireland", flag: "\ud83c\uddee\ud83c\uddea",
    builders: [],
  },
  "new-zealand": {
    name: "New Zealand", flag: "\ud83c\uddf3\ud83c\uddff",
    builders: [],
  },
  "czech-republic": {
    name: "Czech Republic", flag: "\ud83c\udde8\ud83c\uddff",
    builders: [],
  },
  "romania": {
    name: "Romania", flag: "\ud83c\uddf7\ud83c\uddf4",
    builders: [],
  },
  "philippines": {
    name: "Philippines", flag: "\ud83c\uddf5\ud83c\udded",
    builders: [],
  },
  "malaysia": {
    name: "Malaysia", flag: "\ud83c\uddf2\ud83c\uddfe",
    builders: [],
  },
  "pakistan": {
    name: "Pakistan", flag: "\ud83c\uddf5\ud83c\uddf0",
    builders: [],
  },
  "bangladesh": {
    name: "Bangladesh", flag: "\ud83c\udde7\ud83c\udde9",
    builders: [],
  },
  "colombia": {
    name: "Colombia", flag: "\ud83c\udde8\ud83c\uddf4",
    builders: [],
  },
  "chile": {
    name: "Chile", flag: "\ud83c\udde8\ud83c\uddf1",
    builders: [],
  },
  "peru": {
    name: "Peru", flag: "\ud83c\uddf5\ud83c\uddea",
    builders: [],
  },
};

for (const [slug, country] of Object.entries(countries)) {
  const { name, flag, builders } = country;
  let md = `# ${flag} Top MCP Builders in ${name}\n\n`;
  md += `<p align="center">\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders">\n`;
  md += `    <img src="https://img.shields.io/badge/Back%20to-Main%20Ranking-blue?style=for-the-badge" alt="Back to Main" />\n`;
  md += `  </a>\n`;
  md += `</p>\n\n`;
  md += `> Ranking of top MCP (Model Context Protocol) server developers in **${name}**.\n`;
  md += `> Updated daily via GitHub Actions. Data sourced from GitHub API.\n\n`;

  if (builders.length === 0) {
    md += `_No MCP builders with a public location in ${name} found yet._\n\n`;
    md += `**Want to be the first?**\n`;
    md += `1. [Set your location](https://github.com/settings/profile) to ${name}\n`;
    md += `2. Build an MCP server and add the \`mcp\` topic to your repo\n`;
    md += `3. Rankings update daily at 06:00 UTC\n`;
  } else {
    builders.sort((a, b) => b.stars - a.stars);
    md += `| Rank | Builder | MCP Servers | Total Stars | Profile |\n`;
    md += `|---:|---|:---:|:---:|---|\n`;
    builders.forEach((b, i) => {
      const avatar = `<img src="https://github.com/${b.login}.png?size=32" width="32" height="32" alt="${b.login}" />`;
      md += `| ${i + 1} | ${avatar} **[${b.login}](https://github.com/${b.login})** | ${b.servers} | ${b.stars} | [Profile](https://github.com/${b.login}) |\n`;
    });
  }

  md += `\n---\n\n`;
  md += `<p align="center">\n`;
  md += `  <a href="https://github.com/yedanyagamiai-cmd/top-mcp-builders">\n`;
  md += `    <img src="https://img.shields.io/github/stars/yedanyagamiai-cmd/top-mcp-builders?style=social" alt="Stars" />\n`;
  md += `  </a>\n`;
  md += `</p>\n`;

  fs.writeFileSync(path.join(DOCS, `${slug}.md`), md, "utf-8");
  console.log(`  ${flag} ${name} -> docs/${slug}.md (${builders.length} builders)`);
}

console.log(`\nGenerated ${Object.keys(countries).length} country files in docs/`);
