import type { EnvVar } from "./load.ts";

/** Pull a trailing "Default: …" out of a description so it is not rendered twice. */
export function splitEnvText(description: string): { description: string; defaultValue: string } {
  const text = String(description || "").replace(/\s+/g, " ").trim();
  const match = text.match(/^(.*?)(?:\s+Default:\s*(.*))?$/i);
  if (!match) return { description: text, defaultValue: "" };
  const body = (match[1] || "").trim();
  const rawDefault = (match[2] || "").trim().replace(/[.\s]+$/, "");
  return { description: body || text, defaultValue: rawDefault };
}

export function presentEnv(variable: EnvVar): { description: string; defaultValue: string; required: boolean } {
  const split = splitEnvText(variable.description || "");
  const stored = (variable.default || "").trim();
  const defaultValue = variable.secret ? "" : stored || split.defaultValue;
  return {
    description: split.description.replace(/\s+Default:\s*$/i, "").trim() || "Set this in the client. Do not commit the value.",
    defaultValue,
    required: variable.required === true || Boolean(variable.required_for),
  };
}

/** Real default when it is safe to show. Otherwise a consistent placeholder. */
export function envPlaceholder(variable: EnvVar): string {
  const { defaultValue } = presentEnv(variable);
  if (defaultValue) return defaultValue;
  return `<YOUR_${variable.name}>`;
}
