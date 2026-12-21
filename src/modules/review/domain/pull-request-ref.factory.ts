import type { PullRequestRef } from "./pull-request.value";

const GITHUB_HOSTS: ReadonlySet<string> = new Set(["github.com", "www.github.com"]);
const PULL_PATH = /^\/(?<owner>[A-Za-z0-9-]+)\/(?<repo>[A-Za-z0-9._-]+)\/pull\/(?<number>[1-9]\d*)(?:\/.*)?$/u;

export function pullRequestRef(url: string): PullRequestRef | null {
  if (!URL.canParse(url)) return null;
  const parsed = new URL(url);
  const groups = isGithubHttps(parsed) ? PULL_PATH.exec(parsed.pathname)?.groups : undefined;
  return groups ? toRef(groups) : null;
}

export function requirePullRequestRef(url: string): PullRequestRef {
  const ref = pullRequestRef(url);
  if (!ref) throw new InvalidPullRequestUrlError();
  return ref;
}

export class InvalidPullRequestUrlError extends Error {
  constructor() { super("The link is not a GitHub pull request"); }
}

function isGithubHttps(url: URL): boolean {
  return url.protocol === "https:" && GITHUB_HOSTS.has(url.hostname.toLowerCase());
}

function toRef(groups: Readonly<Record<string, string | undefined>>): PullRequestRef | null {
  const { owner, repo, number } = groups;
  if (!owner || !repo || !number) return null;
  return { owner, repo, number: Number(number) };
}
