"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  OTPInput,
  OTPInputGroup,
  OTPInputSeparator,
  OTPInputSlot,
} from "@/components/ui/otp-input";

export function OtpInputPreview() {
  return (
    <div className="w-full max-w-sm">
      <Field name="verification-code">
        <FieldLabel>Verification code</FieldLabel>
        <OTPInput maxLength={6} defaultValue="482" sound>
          <OTPInputGroup>
            <OTPInputSlot index={0} />
            <OTPInputSlot index={1} />
            <OTPInputSlot index={2} />
          </OTPInputGroup>
          <OTPInputSeparator />
          <OTPInputGroup>
            <OTPInputSlot index={3} />
            <OTPInputSlot index={4} />
            <OTPInputSlot index={5} />
          </OTPInputGroup>
        </OTPInput>
        <FieldDescription>
          Enter or paste the 6-digit code sent to team@example.com.
        </FieldDescription>
      </Field>
    </div>
  );
}
