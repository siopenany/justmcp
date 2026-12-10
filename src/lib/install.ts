import { envPlaceholder } from "./env.ts";
import type { Listing } from "./load.ts";

export interface Snippet {
  id: string;
  label: string;
  code: string;
  note: string;
}

function serverConfig(server: Listing): Record<string, unknown> {
  const env: Record<string, string> = {};
  for (const variable of server.install.env ?? []) {
    env[variable.name] = envPlaceholder(variable);
  }
  if (server.install.url && !server.install.command) {
    return { url: server.install.url };
  }
  const config: Record<string, unknown> = {
    command: server.install.command || "npx",
    args: server.install.args ?? [],
  };
  if (Object.keys(env).length > 0) config.env = env;
  return config;
}

function commandLine(server: Listing): string {
  const command = server.install.command;
  const args = server.install.args ?? [];
  if (!command) return "";
  return [command, ...args].join(" ");
}

/** The single command or remote URL shown above the client tabs. */
export function primaryInstallCommand(server: Listing): string {
  const line = commandLine(server);
  if (line) return line;
  if (server.install.npm) return `npx -y ${server.install.npm}`;
  if (server.install.pypi) return `uvx ${server.install.pypi}`;
  if (server.install.docker) return `docker run -i ${server.install.docker}`;
  if (server.install.url) return server.install.url;
  return server.slug;
}

export function installSnippets(server: Listing, locale: "en" | "zh"): Snippet[] {
  const config = serverConfig(server);
  const json = JSON.stringify({ mcpServers: { [server.slug]: config } }, null, 2);
  const command = commandLine(server);
  const remote = server.install.url;
  const zh = locale === "zh";

  const claudeCode = command
    ? `claude mcp add --transport stdio ${server.slug} -- ${command}`
    : remote || server.slug;
  const codex = command ? `codex mcp add ${server.slug} -- ${command}` : remote || server.slug;

  return [
    {
      id: "claude",
      label: "Claude Desktop",
      code: json,
      note: zh
        ? "打开 Settings → Developer → Edit Config，合并这段 JSON，然后重启 Claude Desktop。"
        : "Open Settings → Developer → Edit Config, merge this JSON, then restart Claude Desktop.",
    },
    {
      id: "cursor",
      label: "Cursor",
      code: json,
      note: zh
        ? "合并到 ~/.cursor/mcp.json，然后刷新 MCP 服务器列表。"
        : "Merge this into ~/.cursor/mcp.json, then refresh the MCP server list.",
    },
    {
      id: "claude-code",
      label: "Claude Code",
      code: claudeCode,
      note: zh
        ? "在启动环境里设置密钥，不要把密钥写进仓库。"
        : "Set secrets in the shell that launches the client. Do not commit them.",
    },
    {
      id: "codex",
      label: "Codex",
      code: codex,
      note: zh
        ? "远程地址的服务器用客户端的 HTTP MCP 设置，而不是这条 stdio 命令。"
        : "For a remote URL, add the server in the client's HTTP MCP settings instead of a stdio command.",
    },
  ];
}
