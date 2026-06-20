export function shadcnSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}
