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

function tomlString(value: string): string {
  return JSON.stringify(value);
}

function vscodeConfig(server: Listing): Record<string, unknown> {
  const env: Record<string, string> = {};
  for (const variable of server.install.env ?? []) {
    env[variable.name] = envPlaceholder(variable);
  }
  if (server.install.url && !server.install.command) {
    return { type: "http", url: server.install.url };
  }
  const config: Record<string, unknown> = {
    type: "stdio",
    command: server.install.command || "npx",
    args: server.install.args ?? [],
  };
  if (Object.keys(env).length > 0) config.env = env;
  return config;
}

/** Codex config.toml table generated from the listing install fields. */
export function codexToml(server: Listing): string {
  const lines = [`[mcp_servers.${server.slug}]`];
  if (server.install.url && !server.install.command) {
    lines.push(`url = ${tomlString(server.install.url)}`);
    return lines.join("\n");
  }
  lines.push(`command = ${tomlString(server.install.command || "npx")}`);
  const args = server.install.args ?? [];
  lines.push(`args = [${args.map((item) => tomlString(item)).join(", ")}]`);
  const env = server.install.env ?? [];
  if (env.length > 0) {
    lines.push("");
    lines.push(`[mcp_servers.${server.slug}.env]`);
    for (const variable of env) {
      lines.push(`${variable.name} = ${tomlString(envPlaceholder(variable))}`);
    }
  }
  return lines.join("\n");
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
  const vscode = JSON.stringify({ servers: { [server.slug]: vscodeConfig(server) } }, null, 2);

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
      id: "codex",
      label: "Codex",
      code: codexToml(server),
      note: zh
        ? "写入 ~/.codex/config.toml。stdio 用 command 和 args，远程地址用 url。"
        : "Write this into ~/.codex/config.toml. A stdio server sets command and args. A remote server sets url.",
    },
    {
      id: "vscode",
      label: "VS Code",
      code: vscode,
      note: zh
        ? "合并到 .vscode/mcp.json 或用户 MCP 配置，然后启动服务器。"
        : "Merge this into .vscode/mcp.json or the user MCP config, then start the server.",
    },
    {
      id: "claude-code",
      label: "Claude Code",
      code: claudeCode,
      note: zh
        ? "在启动环境里设置密钥，不要把密钥写进仓库。"
        : "Set secrets in the shell that launches the client. Do not commit them.",
    },
  ];
}
