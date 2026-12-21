import { z } from "zod";

export const pullSchema = z.object({
  title: z.string(),
  html_url: z.url().refine((url) => url.startsWith("https://")),
  state: z.enum(["open", "closed"]),
  merged: z.boolean().optional().default(false),
  draft: z.boolean().optional().default(false),
  user: z.object({ login: z.string() }),
  head: z.object({ sha: z.string().regex(/^[0-9a-f]{40}$/u) }),
});

export const viewerSchema = z.object({ login: z.string() });

export const reviewListSchema = z.array(z.object({
  user: z.object({ login: z.string() }).nullable(),
  state: z.string(),
}));

export const checkRunListSchema = z.object({
  check_runs: z.array(z.object({ status: z.string(), conclusion: z.string().nullable() })),
});

export const statusResponseSchema = z.object({ "data": z.record(z.string(), z.unknown()).nullable().optional().default(null) });

export const pullRequestNodeSchema = z.object({
  pullRequest: z.object({
    state: z.enum(["OPEN", "CLOSED", "MERGED"]),
    reviews: z.object({ nodes: z.array(z.object({ author: z.object({ login: z.string() }).nullable(), state: z.string() }).nullable()) }),
  }).nullable(),
});
