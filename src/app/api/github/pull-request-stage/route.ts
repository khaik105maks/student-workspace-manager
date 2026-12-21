import { githubContext, githubFailure, githubReply } from "../github-response.factory";

export async function POST(request: Request): Promise<Response> {
  try {
    const { factory } = await githubContext(request);
    const payload: unknown = await request.json();
    return githubReply({ stages: await factory.createPullRequestStageResolver().resolve(payload) });
  } catch (failure: unknown) { return githubFailure(failure); }
}
