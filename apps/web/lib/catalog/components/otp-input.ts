import { defineCatalogItem } from "@/lib/catalog/types";

export const otpInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "otp-input",
    name: "OTP Input",
    description:
      "One-time code input built on UI SDK with single-input paste, SMS autofill, pattern filtering, and native form validation.",
    file: "components/ui/otp-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "otp input",
      "pin input",
      "verification code",
      "one-time password",
      "2fa",
    ],
  },
  summary:
    "One-time code input with paste, autofill, and pattern filtering.",
  seo: {
    title: "OTP Input",
    description:
      "Accessible React OTPInput built on @ui-sdk/react with single-input paste, one-time-code autofill, pattern filtering, and agent operability.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/otp-input so visual slots stay backed by a single native input. Handles pasting dashed codes, browser undo and redo, autocomplete='one-time-code', and opt-in tactile sound on digit entry and completion.",
    useWhen: [
      "Email or SMS verification codes during sign-in or two-factor authentication.",
      "Fixed-length PINs, recovery codes, or hexadecimal device pairing codes.",
    ],
    accessibility:
      "Screen readers interact with one labeled input containing the whole code while decorative slots and separators stay hidden from assistive technology. Reduced motion disables caret pulse animations.",
    faq: [
      {
        question: "Can OTPInput accept letters or custom hexadecimal characters?",
        answer:
          "Yes. Set pattern to 'alphanumeric', 'letters', or a custom RegExp such as /[0-9A-F]/i alongside inputMode='text'.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
