import { githubContext, githubFailure, githubReply } from "../github-response.factory";

export async function POST(request: Request): Promise<Response> {
  try {
    const { actorEmail, factory } = await githubContext(request);
    const payload: unknown = await request.json();
    return githubReply(await factory.createReviewPullRequestResolver().resolve(payload, actorEmail));
  } catch (failure: unknown) { return githubFailure(failure); }
}
