"use client";

import { ToolApproval } from "@/components/ui/tool-approval";

export function ToolApprovalCell() {
  return <ToolApproval tool="send_email" description="To the whole team, 48 people." alwaysAllow={false} onDecide={() => undefined} />;
}
