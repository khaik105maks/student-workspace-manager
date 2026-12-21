import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

import type { ReviewAuditEntry, ReviewAuditRepo } from "@/modules/review/application/ports/review-audit.repo";

export class JsonlReviewAuditRepo implements ReviewAuditRepo {
  constructor(private readonly filePath: string) {}

  async append(entry: ReviewAuditEntry): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    await appendFile(this.filePath, `${JSON.stringify(entry)}\n`, "utf8");
  }
}
