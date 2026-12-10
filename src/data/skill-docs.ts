const docs = import.meta.glob("./skill-docs/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function skillDocument(slug: string): string {
  const entry = Object.entries(docs).find(([path]) => path.endsWith(`/${slug}.md`));
  if (!entry) throw new Error(`Missing SKILL.md for ${slug}`);
  return entry[1];
}
