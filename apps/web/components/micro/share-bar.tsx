"use client";

import { createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Link2, Mail, Share2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps } from "react";
import { SPRING_MORPH } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for ShareBar. */
export const shareBarMessages = {
  share: "Share",
  close: "Close share actions",
  copyLink: "Copy link",
  copied: "Link copied",
  email: "Share via email",
};

export type ShareBarAction = {
  /** Stable identifier for the quick share action. The id "email" shows a mail icon in place of the label text. */
  id: string;
  /** Accessible name of the action link, and its visible text unless the id is "email". */
  label: string;
  /** Destination URL opened when the action is activated. */
  href: string;
};

type ShareBarPrimitiveOptions = {
  url?: string;
  open?: boolean;
  defaultOpen?: boolean;
  resetMs?: number;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCopyLink?: (url: string) => void;
};

const shareBarPrimitive = definePrimitive({
  name: "share-bar",
  options: {
    url: "string",
    open: "boolean",
    defaultOpen: "boolean",
    resetMs: "number",
    disabled: "boolean",
    onOpenChange: "callback",
    onCopyLink: "callback",
  },
  controlled: ["open", "copied", "disabled"],
  state: (options: ShareBarPrimitiveOptions) => ({
    open: options.open ?? options.defaultOpen ?? false,
    copied: false,
    pending: false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: ShareBarPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.open !== undefined ? { open: options.open } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;

    context.onDestroy(() => {
      destroyed = true;
      if (timer !== undefined) clearTimeout(timer);
    });

    const open = (event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Share bar is disabled.");
      }
      change("open", true, { reason: "press", event });
    };

    const close = (event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Share bar is disabled.");
      }
      change("open", false, { reason: "dismiss", event });
    };

    const copyLink = async () => {
      const { url = "", resetMs = 1600, disabled, onCopyLink } = context.options();
      if (disabled) {
        throw new Error("Share bar is disabled.");
      }
      context.store.set({ pending: true });
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            // Fall through when clipboard permissions are unavailable in embedded previews.
          }
        }
        if (destroyed) return;
        context.store.set({ copied: true, pending: false });
        onCopyLink?.(url);
        if (timer !== undefined) clearTimeout(timer);
        if (resetMs > 0) {
          timer = setTimeout(() => {
            if (!destroyed) context.store.set({ copied: false });
          }, resetMs);
        }
      } catch (err) {
        if (!destroyed) context.store.set({ pending: false });
        throw err;
      }
    };

    return { open, close, copyLink };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        open: state.open,
        copied: state.copied,
        pending: state.pending,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-open": state.open ? "" : undefined,
        "data-copied": state.copied ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      on: {
        keydown: (event, { api, store }) => {
          const keyEvent = event as KeyboardEvent;
          const { open, disabled } = store.get();
          if (keyEvent.key === "Escape" && open && !disabled) {
            keyEvent.preventDefault();
            api.close(event);
          }
        },
      },
    }),
    trigger: slot({
      state: (state) => ({ open: state.open, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        "aria-expanded": String(state.open),
        disabled: state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.open(event),
    }),
    copy: slot({
      state: (state) => ({ copied: state.copied, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "data-copied": state.copied ? "" : undefined,
      }),
      press: ({ api }) => {
        void api.copyLink();
      },
    }),
    close: slot({
      state: (state) => ({ disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.close(event),
    }),
  }),
  agent: {
    actions: ["open", "close", "copyLink"],
  },
});

const {
  Root: ShareRoot,
  Trigger: ShareTrigger,
  Copy: ShareCopy,
  Close: ShareClose,
} = createParts(shareBarPrimitive, {
  root: "div",
  trigger: "button",
  copy: "button",
  close: "button",
});

export type ShareBarProps = Omit<ComponentProps<"div">, "children"> & {
  /** URL copied by the quick copy action and passed to default share links. */
  url: string;
  /** Optional subject or title included when composing the default email share link. */
  title?: string;
  /** Controlled expanded state of the share bar. */
  open?: boolean;
  /** Initial uncontrolled expanded state. Default: false */
  defaultOpen?: boolean;
  /** Duration in milliseconds before the copied state resets; 0 keeps it. Default: 1600 */
  resetMs?: number;
  /** Disables opening, closing, and copying actions. Default: false */
  disabled?: boolean;
  /** Play synthesized sound cues on open, close, and copy. Default: false */
  sound?: boolean;
  /** Optional custom quick-share link items shown beside the copy button. */
  actions?: ShareBarAction[];
  /** Callback fired when the share bar opens or collapses. */
  onOpenChange?: (open: boolean) => void;
  /** Callback invoked with the URL after every copy link action, also when the browser refuses clipboard access. */
  onCopyLink?: (url: string) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof shareBarMessages>;
};

/**
 * Inline share trigger that morphs smoothly into quick copy and share actions
 * with reduced-motion safety and UI SDK agent actions.
 */
export function ShareBar({
  url,
  title,
  open,
  defaultOpen,
  resetMs = 1600,
  disabled = false,
  sound = false,
  actions,
  onOpenChange,
  onCopyLink,
  labels,
  className,
  ...props
}: ShareBarProps) {
  const t = useMessages("share-bar", shareBarMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playTick = useSound(tickSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });

  const mailtoHref = `mailto:?subject=${encodeURIComponent(title ?? t("share"))}&body=${encodeURIComponent(url)}`;
  const resolvedActions = actions ?? [{ id: "email", label: t("email"), href: mailtoHref }];

  return (
    <ShareRoot
      {...props}
      url={url}
      open={open}
      defaultOpen={open === undefined ? defaultOpen : undefined}
      resetMs={resetMs}
      disabled={disabled}
      onOpenChange={(next) => {
        if (sound) playTick({ pitch: next ? 1.05 : 0.9 });
        onOpenChange?.(next);
      }}
      onCopyLink={(copiedUrl) => {
        if (sound) playConfirm();
        onCopyLink?.(copiedUrl);
      }}
      className={cn("relative inline-flex h-9 items-center", className)}
    >
      {(state) => (
        <>
          <AnimatePresence mode="popLayout" initial={false}>
            {state.open ? (
              <motion.div
                key="bar"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={reduced ? swap : SPRING_MORPH}
                className="inline-flex h-9 origin-left items-center gap-1 rounded-full border border-border bg-card px-1 text-sm shadow-xs"
              >
                <ShareCopy
                  className={cn(
                    "inline-flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-full px-3 text-xs font-medium text-foreground",
                    "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                    hoverCapable && "hover:bg-surface-2",
                    "active:scale-(--press-scale) motion-reduce:active:scale-100",
                    "data-[copied]:bg-success/10 data-[copied]:text-success",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    "disabled:pointer-events-none disabled:opacity-45",
                  )}
                >
                  <span className="relative inline-flex size-3.5 items-center justify-center" aria-hidden="true">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {state.copied ? (
                        <motion.span
                          key="copied"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          transition={swap}
                          className="inline-flex"
                        >
                          <Check className="size-3.5" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="link"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          transition={swap}
                          className="inline-flex"
                        >
                          <Link2 className="size-3.5" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <span>{state.copied ? t("copied") : t("copyLink")}</span>
                </ShareCopy>
                {resolvedActions.map((action) => (
                  <a
                    key={action.id}
                    href={action.href}
                    target={action.href.startsWith("mailto:") ? undefined : "_blank"}
                    rel={action.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                    aria-label={action.label}
                    className={cn(
                      "inline-flex h-7 items-center justify-center gap-1 rounded-full text-xs font-medium text-muted-foreground",
                      // An icon-only action is a circle; one with a label is a pill.
                      action.id === "email" ? "w-7" : "px-3",
                      "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                      hoverCapable && "hover:bg-surface-2 hover:text-foreground",
                      "active:scale-(--press-scale) motion-reduce:active:scale-100",
                      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    )}
                  >
                    {action.id === "email" ? (
                      <Mail className="size-3.5" aria-hidden="true" />
                    ) : (
                      <span>{action.label}</span>
                    )}
                  </a>
                ))}
                <ShareClose
                  aria-label={t("close")}
                  className={cn(
                    "inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                    "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                    hoverCapable && "hover:bg-surface-2 hover:text-foreground",
                    "active:scale-(--press-scale) motion-reduce:active:scale-100",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    "disabled:pointer-events-none disabled:opacity-45",
                  )}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </ShareClose>
              </motion.div>
            ) : (
              <motion.div
                key="trigger"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={swap}
                className="inline-flex"
              >
                <ShareTrigger
                  className={cn(
                    "inline-flex h-9 shrink-0 cursor-pointer select-none items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-foreground",
                    CHIP,
                    "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                    hoverCapable && "hover:border-border-strong hover:bg-surface-2",
                    "active:scale-(--press-scale) motion-reduce:active:scale-100",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    "disabled:pointer-events-none disabled:opacity-45",
                  )}
                >
                  <Share2 className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span>{t("share")}</span>
                </ShareTrigger>
              </motion.div>
            )}
          </AnimatePresence>
          <span className="sr-only" aria-live="polite">
            {state.copied ? t("copied") : ""}
          </span>
        </>
      )}
    </ShareRoot>
  );
}
