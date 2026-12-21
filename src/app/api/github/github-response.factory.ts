import { ZodError } from "zod";
import { createCredentialService } from "@/bootstrap/credential.factory";
import { ReviewFactory } from "@/bootstrap/review.factory";
import { serverEnv } from "@/bootstrap/server-env.schema";
import { GithubRequestError } from "@/modules/review/adapters/driven/github/pull-request.service";
import { InvalidPullRequestUrlError } from "@/modules/review/domain/pull-request-ref.factory";
import { ReviewRejectedError } from "@/modules/review/domain/review.policy";

const REJECTION_REPLIES: Readonly<Record<string, readonly [string, number]>> = {
  "not-open": ["PR уже закритий або змерджений, рев'ю не надіслано.", 409],
  "comment-required": ["Для «Потрібні зміни» напишіть коментар студенту.", 400],
  "comment-too-long": ["Коментар задовгий.", 400],
};
const GITHUB_REPLIES: Readonly<Record<number, readonly [string, number]>> = {
  401: ["GitHub-токен недійсний або прострочений. Оновіть GITHUB_TOKEN.", 502],
  403: ["Немає доступу до цього PR. Якщо репозиторій приватний, студент має додати вас колаборатором.", 403],
  404: ["PR не знайдено або немає доступу. Якщо репозиторій приватний, студент має додати вас колаборатором.", 404],
  422: ["GitHub відхилив рев'ю. Наприклад, власний PR апрувнути не можна.", 422],
};

export async function githubContext(request: Request) {
  const environment = serverEnv();
  const credential = await createCredentialService(environment).read(request);
  if (!credential) throw new UnauthorizedError();
  if (!environment.githubToken) throw new GithubNotConfiguredError();
  return { actorEmail: credential.email, factory: new ReviewFactory({ githubToken: environment.githubToken, auditPath: environment.auditPath }) };
}

export function githubReply(payload: unknown, status = 200): Response {
  return Response.json(payload, { status, headers: { "Cache-Control": "no-store" } });
}

export function githubFailure(failure: unknown): Response {
  const [message, status] = failureReply(failure);
  return githubReply({ message }, status);
}

type FailureReply = readonly [string, number];
const FAILURE_MATCHERS: ReadonlyArray<(failure: unknown) => FailureReply | undefined> = [
  (failure) => failure instanceof UnauthorizedError ? ["Сесія завершилася. Увійдіть повторно.", 401] : undefined,
  (failure) => failure instanceof GithubNotConfiguredError ? ["GitHub не підключено. Додайте GITHUB_TOKEN у локальний env і перезапустіть сервер.", 503] : undefined,
  (failure) => failure instanceof ZodError || failure instanceof InvalidPullRequestUrlError ? ["Посилання не схоже на pull request GitHub.", 400] : undefined,
  (failure) => failure instanceof ReviewRejectedError ? REJECTION_REPLIES[failure.reason] : undefined,
  (failure) => failure instanceof GithubRequestError ? GITHUB_REPLIES[failure.statusCode] : undefined,
];

function failureReply(failure: unknown): FailureReply {
  return FAILURE_MATCHERS.map((matcher) => matcher(failure)).find((reply) => reply !== undefined) ?? ["Не вдалося зв'язатися з GitHub. Спробуйте ще раз.", 502];
}

class UnauthorizedError extends Error {}
class GithubNotConfiguredError extends Error {}
