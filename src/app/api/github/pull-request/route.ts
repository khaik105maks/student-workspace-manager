import { githubContext, githubFailure, githubReply } from "../github-response.factory";

export async function GET(request: Request): Promise<Response> {
  try {
    const { factory } = await githubContext(request);
    return githubReply(await factory.createPullRequestResolver().resolve({ url: new URL(request.url).searchParams.get("url") }));
  } catch (failure: unknown) { return githubFailure(failure); }
}
