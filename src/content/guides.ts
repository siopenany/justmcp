export interface GuideDef {
  slug: "claude" | "cursor" | "codex";
  title_en: string;
  title_zh: string;
  lede_en: string;
  lede_zh: string;
  steps_en: string[];
  steps_zh: string[];
  config: string;
  cli?: string;
  verify_en: string;
  verify_zh: string;
  faq_en: { q: string; a: string }[];
  faq_zh: { q: string; a: string }[];
}

const placeholder = `{
  "mcpServers": {
    "example-mcp": {
      "command": "npx",
      "args": ["-y", "example-mcp"],
      "env": { "EXAMPLE_API_KEY": "YOUR_EXAMPLE_API_KEY" }
    }
  }
}`;

export const GUIDES: GuideDef[] = [
  {
    slug: "claude",
    title_en: "Use an MCP server with Claude Desktop",
    title_zh: "在 Claude Desktop 里接入 MCP",
    lede_en:
      "Claude Desktop reads a local JSON config. Merge the server entry, restart the app, and ask it to list the server's tools.",
    lede_zh: "Claude Desktop 读取本机 JSON 配置。合并服务器条目，重启应用，然后让它列出该服务器的工具。",
    steps_en: [
      "Install Node.js 22 or newer if the server runs through npx.",
      "Open Settings → Developer → Edit Config.",
      "Merge the mcpServers object. Keep servers you already added.",
      "Replace every YOUR_* value locally. Do not commit it.",
      "Restart Claude Desktop.",
    ],
    steps_zh: [
      "如果服务器通过 npx 运行，先安装 Node.js 22 或更高版本。",
      "打开 Settings → Developer → Edit Config。",
      "合并 mcpServers 对象，保留已经添加的服务器。",
      "在本机替换每一个 YOUR_* 值，不要提交到仓库。",
      "重启 Claude Desktop。",
    ],
    config: placeholder,
    verify_en: "Ask Claude to list the tools for example-mcp. If the process fails, the Developer panel shows the server error.",
    verify_zh: "让 Claude 列出 example-mcp 的工具。如果进程失败，Developer 面板会显示服务器错误。",
    faq_en: [
      {
        q: "Where is the config file?",
        a: "Use Settings → Developer → Edit Config so Claude Desktop opens the file it actually reads.",
      },
      {
        q: "The example package is not a real server.",
        a: "example-mcp is a placeholder. Copy the command from the server page you want to install.",
      },
    ],
    faq_zh: [
      {
        q: "配置文件在哪里？",
        a: "用 Settings → Developer → Edit Config，让 Claude Desktop 打开它真正读取的文件。",
      },
      {
        q: "示例包不是真的服务器。",
        a: "example-mcp 只是占位。请从你要安装的服务器页面复制命令。",
      },
    ],
  },
  {
    slug: "cursor",
    title_en: "Use an MCP server with Cursor",
    title_zh: "在 Cursor 里接入 MCP",
    lede_en: "Cursor reads ~/.cursor/mcp.json. Merge the server entry, then refresh the MCP server list.",
    lede_zh: "Cursor 读取 ~/.cursor/mcp.json。合并服务器条目，然后刷新 MCP 服务器列表。",
    steps_en: [
      "Open ~/.cursor/mcp.json. Create it if it does not exist.",
      "Merge the mcpServers object without removing other servers.",
      "Put secrets only in this file or your shell, not in the chat.",
      "Refresh the MCP server list in Cursor settings.",
    ],
    steps_zh: [
      "打开 ~/.cursor/mcp.json，没有就新建。",
      "合并 mcpServers 对象，不要删掉其他服务器。",
      "密钥只放在这个文件或 shell 里，不要贴到对话中。",
      "在 Cursor 设置里刷新 MCP 服务器列表。",
    ],
    config: placeholder,
    verify_en: "Open the MCP settings and confirm example-mcp is connected, then ask for its tool list.",
    verify_zh: "打开 MCP 设置，确认 example-mcp 已连接，然后让它列出工具。",
    faq_en: [
      {
        q: "Does this belong in the project repo?",
        a: "Keep secrets in your user config. A project mcp.json is fine only when it has no secret values.",
      },
    ],
    faq_zh: [
      {
        q: "要写进项目仓库吗？",
        a: "密钥放在用户配置里。项目里的 mcp.json 只有在不含密钥时才适合提交。",
      },
    ],
  },
  {
    slug: "codex",
    title_en: "Use an MCP server with Codex",
    title_zh: "在 Codex 里接入 MCP",
    lede_en: "Codex registers a local stdio server with codex mcp add. Claude Code uses the same command shape with claude mcp add.",
    lede_zh: "Codex 用 codex mcp add 注册本地 stdio 服务器。Claude Code 用同样的形式：claude mcp add。",
    steps_en: [
      "Install the CLI and Node.js 22 or newer for npx servers.",
      "Export any required secret in the shell first.",
      "Run the add command. Replace example-mcp with the package from the server page.",
      "Start a new session so the client reloads the server list.",
    ],
    steps_zh: [
      "安装 CLI。通过 npx 运行的服务器需要 Node.js 22 或更高版本。",
      "先在 shell 里导出需要的密钥。",
      "运行添加命令。把 example-mcp 换成服务器页面上的包名。",
      "新开一个会话，让客户端重新加载服务器列表。",
    ],
    config: placeholder,
    cli: `# Codex
codex mcp add example-mcp -- npx -y example-mcp

# Claude Code
claude mcp add --transport stdio example-mcp -- npx -y example-mcp`,
    verify_en: "Ask the agent which tools example-mcp exposes. A missing command usually means the package name or Node version is wrong.",
    verify_zh: "问 Agent，example-mcp 暴露了哪些工具。找不到命令时，通常是包名或 Node 版本不对。",
    faq_en: [
      {
        q: "Where do secrets go?",
        a: "In the environment of the process that starts Codex or Claude Code. The directory listing never stores secret values.",
      },
    ],
    faq_zh: [
      {
        q: "密钥放哪里？",
        a: "放在启动 Codex 或 Claude Code 的进程环境里。目录里的条目从不保存密钥的值。",
      },
    ],
  },
];

export function guideBySlug(slug: string): GuideDef | undefined {
  return GUIDES.find((item) => item.slug === slug);
}
