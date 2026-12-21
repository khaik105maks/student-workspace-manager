const GITHUB_HOSTS: ReadonlySet<string> = new Set(["github.com", "www.github.com", "gist.github.com"]);

export function isGithubLink(url: string): boolean {
  return URL.canParse(url) && GITHUB_HOSTS.has(new URL(url).hostname.toLowerCase());
}
