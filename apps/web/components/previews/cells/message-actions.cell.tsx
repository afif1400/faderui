"use client";

import { MessageActions } from "@/components/ui/message-actions";

export function MessageActionsCell() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-[15px] leading-relaxed">Each retry waits twice as long as the last one, up to five seconds.</p>
      <MessageActions className="-ml-2" copyText="Each retry waits twice as long as the last one." defaultFeedback="up" onFeedbackChange={() => undefined} onRegenerate={() => new Promise((done) => setTimeout(done, 700))} />
    </div>
  );
}
