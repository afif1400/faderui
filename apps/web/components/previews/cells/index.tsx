import type { ComponentType } from "react";
import { lazyComponent } from "../lazy";

type CellOptions = {
  /** The width it is laid out at, in px. A cell on a desktop has room for 290. */
  width?: number;
  /** How much larger than life a tiny one is drawn. */
  zoom?: number;
  /** Comes out of the cell's bottom edge, which cuts it off. */
  edge?: boolean;
  /** On a phone: two side by side, or a lower row. By default it has a row of its own. */
  phone?: "half" | "low";
  /** A drawing, or something to look at: a press anywhere on it opens its page. */
  still?: boolean;
};

export type LibraryCell = CellOptions & { Component: ComponentType };

function cell(load: () => Promise<ComponentType>, options?: CellOptions): LibraryCell {
  return { Component: lazyComponent(load), ...options };
}

/**
 * The small version of each component, by slug, for the library's pages. Every
 * cell of a page has one size, so each of these shows one thing the component
 * does, at the size it has in an app. `check:registry` fails while one is missing.
 */
export const cells: Record<string, LibraryCell> = {
  // AI agents
  "agent-status-bar": cell(() => import("./agent-status-bar.cell").then((m) => m.AgentStatusBarCell), { phone: "low" }),
  "agent-confirm": cell(() => import("./agent-confirm.cell").then((m) => m.AgentConfirmCell), { still: true }),
  "agent-cursor": cell(() => import("./agent-cursor.cell").then((m) => m.AgentCursorCell), { still: true }),
  "agent-action-log": cell(() => import("./agent-action-log.cell").then((m) => m.AgentActionLogCell), { width: 350 }),
  "agent-permissions": cell(() => import("./agent-permissions.cell").then((m) => m.AgentPermissionsCell), { width: 330 }),

  // AI chat
  "ai-prompt-input": cell(() => import("./ai-prompt-input.cell").then((m) => m.AiPromptInputCell)),
  "chat-message": cell(() => import("./chat-message.cell").then((m) => m.ChatMessageCell)),
  conversation: cell(() => import("./conversation.cell").then((m) => m.ConversationCell)),
  "streaming-text": cell(() => import("./streaming-text.cell").then((m) => m.StreamingTextCell), { phone: "low", still: true }),
  "reasoning-trace": cell(() => import("./reasoning-trace.cell").then((m) => m.ReasoningTraceCell)),
  "thinking-indicator": cell(() => import("./thinking-indicator.cell").then((m) => m.ThinkingIndicatorCell), { zoom: 1.15, phone: "half", still: true }),
  "tool-call-card": cell(() => import("./tool-call-card.cell").then((m) => m.ToolCallCardCell)),
  "tool-approval": cell(() => import("./tool-approval.cell").then((m) => m.ToolApprovalCell)),
  "task-plan": cell(() => import("./task-plan.cell").then((m) => m.TaskPlanCell)),
  citations: cell(() => import("./citations.cell").then((m) => m.CitationsCell)),
  "context-meter": cell(() => import("./context-meter.cell").then((m) => m.ContextMeterCell), { zoom: 1.15, phone: "half" }),
  "message-actions": cell(() => import("./message-actions.cell").then((m) => m.MessageActionsCell)),
  "message-branches": cell(() => import("./message-branches.cell").then((m) => m.MessageBranchesCell), { phone: "half" }),
  "message-queue": cell(() => import("./message-queue.cell").then((m) => m.MessageQueueCell)),
  "model-selector": cell(() => import("./model-selector.cell").then((m) => m.ModelSelectorCell)),
  "prompt-suggestions": cell(() => import("./prompt-suggestions.cell").then((m) => m.PromptSuggestionsCell)),
  "voice-input": cell(() => import("./voice-input.cell").then((m) => m.VoiceInputCell), { phone: "half" }),
  "diff-review": cell(() => import("./diff-review.cell").then((m) => m.DiffReviewCell), { width: 350 }),
  "code-block": cell(() => import("./code-block.cell").then((m) => m.CodeBlockCell)),
  terminal: cell(() => import("./terminal.cell").then((m) => m.TerminalCell)),
  "artifact-split-view": cell(() => import("./artifact-split-view.cell").then((m) => m.ArtifactSplitViewCell), { width: 380 }),

  // Forms
  button: cell(() => import("./button.cell").then((m) => m.ButtonCell), { phone: "half" }),
  switch: cell(() => import("./switch.cell").then((m) => m.SwitchCell), { phone: "half" }),
  checkbox: cell(() => import("./checkbox.cell").then((m) => m.CheckboxCell), { phone: "half" }),
  radio: cell(() => import("./radio.cell").then((m) => m.RadioCell), { phone: "half" }),
  "segmented-control": cell(() => import("./segmented-control.cell").then((m) => m.SegmentedControlCell), { phone: "half" }),
  toggle: cell(() => import("./toggle.cell").then((m) => m.ToggleCell), { zoom: 1.1, phone: "half" }),
  slider: cell(() => import("./slider.cell").then((m) => m.SliderCell), { phone: "half" }),
  select: cell(() => import("./select.cell").then((m) => m.SelectCell), { phone: "half", still: true }),
  combobox: cell(() => import("./combobox.cell").then((m) => m.ComboboxCell), { phone: "half", still: true }),
  autocomplete: cell(() => import("./autocomplete.cell").then((m) => m.AutocompleteCell), { still: true }),
  listbox: cell(() => import("./listbox.cell").then((m) => m.ListboxCell), { phone: "half" }),
  input: cell(() => import("./input.cell").then((m) => m.InputCell), { phone: "half" }),
  textarea: cell(() => import("./textarea.cell").then((m) => m.TextareaCell)),
  field: cell(() => import("./field.cell").then((m) => m.FieldCell), { phone: "half" }),
  label: cell(() => import("./label.cell").then((m) => m.LabelCell), { phone: "half" }),
  "number-input": cell(() => import("./number-input.cell").then((m) => m.NumberInputCell), { phone: "half" }),
  "password-input": cell(() => import("./password-input.cell").then((m) => m.PasswordInputCell), { phone: "half" }),
  "otp-input": cell(() => import("./otp-input.cell").then((m) => m.OTPInputCell), { zoom: 1.15, phone: "half" }),
  "token-input": cell(() => import("./token-input.cell").then((m) => m.TokenInputCell), { phone: "low" }),
  "trigger-menu": cell(() => import("./trigger-menu.cell").then((m) => m.TriggerMenuCell), { still: true }),
  "inline-edit": cell(() => import("./inline-edit.cell").then((m) => m.InlineEditCell), { phone: "low" }),
  "date-input": cell(() => import("./date-input.cell").then((m) => m.DateInputCell), { phone: "half" }),
  "time-input": cell(() => import("./time-input.cell").then((m) => m.TimeInputCell), { phone: "half" }),
  "date-picker": cell(() => import("./date-picker.cell").then((m) => m.DatePickerCell), { phone: "half" }),
  calendar: cell(() => import("./calendar.cell").then((m) => m.CalendarCell)),
  "color-picker": cell(() => import("./color-picker.cell").then((m) => m.ColorPickerCell), { phone: "half" }),
  rating: cell(() => import("./rating.cell").then((m) => m.RatingCell), { zoom: 1.25, phone: "half" }),
  "file-input": cell(() => import("./file-input.cell").then((m) => m.FileInputCell), { width: 330 }),
  // As wide as fits without being drawn smaller: UI SDK's crop box lags the pointer in a scaled box.
  "image-cropper": cell(() => import("./image-cropper.cell").then((m) => m.ImageCropperCell), { width: 252 }),
  preferences: cell(() => import("./preferences.cell").then((m) => m.PreferencesCell)),

  // Overlays
  dialog: cell(() => import("./dialog.cell").then((m) => m.DialogCell), { still: true }),
  "alert-dialog": cell(() => import("./alert-dialog.cell").then((m) => m.AlertDialogCell), { still: true }),
  drawer: cell(() => import("./drawer.cell").then((m) => m.DrawerCell), { edge: true, still: true }),
  popover: cell(() => import("./popover.cell").then((m) => m.PopoverCell), { still: true }),
  "hover-card": cell(() => import("./hover-card.cell").then((m) => m.HoverCardCell), { still: true }),
  tooltip: cell(() => import("./tooltip.cell").then((m) => m.TooltipCell), { zoom: 1.15, phone: "half", still: true }),
  menu: cell(() => import("./menu.cell").then((m) => m.MenuCell), { phone: "half", still: true }),
  command: cell(() => import("./command.cell").then((m) => m.CommandCell)),

  // Navigation
  tabs: cell(() => import("./tabs.cell").then((m) => m.TabsCell), { phone: "half" }),
  sidebar: cell(() => import("./sidebar.cell").then((m) => m.SidebarCell)),
  "navigation-menu": cell(() => import("./navigation-menu.cell").then((m) => m.NavigationMenuCell), { phone: "low" }),
  menubar: cell(() => import("./menubar.cell").then((m) => m.MenubarCell), { phone: "half" }),
  breadcrumb: cell(() => import("./breadcrumb.cell").then((m) => m.BreadcrumbCell), { phone: "low" }),
  pagination: cell(() => import("./pagination.cell").then((m) => m.PaginationCell), { phone: "half" }),
  stepper: cell(() => import("./stepper.cell").then((m) => m.StepperCell), { phone: "low" }),
  toolbar: cell(() => import("./toolbar.cell").then((m) => m.ToolbarCell), { phone: "low" }),
  "floating-dock": cell(() => import("./floating-dock.cell").then((m) => m.FloatingDockCell), { phone: "low" }),

  // Feedback
  toast: cell(() => import("./toast.cell").then((m) => m.ToastCell), { phone: "low", still: true }),
  alert: cell(() => import("./alert.cell").then((m) => m.AlertCell), { phone: "low" }),
  "notification-stack": cell(() => import("./notification-stack.cell").then((m) => m.NotificationStackCell), { width: 330 }),
  progress: cell(() => import("./progress.cell").then((m) => m.ProgressCell), { phone: "half", still: true }),
  meter: cell(() => import("./meter.cell").then((m) => m.MeterCell), { phone: "half", still: true }),
  spinner: cell(() => import("./spinner.cell").then((m) => m.SpinnerCell), { zoom: 1.5, phone: "half", still: true }),
  skeleton: cell(() => import("./skeleton.cell").then((m) => m.SkeletonCell), { phone: "half", still: true }),
  badge: cell(() => import("./badge.cell").then((m) => m.BadgeCell), { phone: "low", still: true }),
  "empty-state": cell(() => import("./empty-state.cell").then((m) => m.EmptyStateCell), { still: true }),

  // Layout and data
  accordion: cell(() => import("./accordion.cell").then((m) => m.AccordionCell)),
  collapsible: cell(() => import("./collapsible.cell").then((m) => m.CollapsibleCell)),
  "data-table": cell(() => import("./data-table.cell").then((m) => m.DataTableCell), { width: 320 }),
  tree: cell(() => import("./tree.cell").then((m) => m.TreeCell)),
  timeline: cell(() => import("./timeline.cell").then((m) => m.TimelineCell), { still: true }),
  waterfall: cell(() => import("./waterfall.cell").then((m) => m.WaterfallCell), { width: 360 }),
  "stat-card": cell(() => import("./stat-card.cell").then((m) => m.StatCardCell), { width: 250, phone: "half", still: true }),
  gauge: cell(() => import("./gauge.cell").then((m) => m.GaugeCell), { width: 230, phone: "half", still: true }),
  avatar: cell(() => import("./avatar.cell").then((m) => m.AvatarCell), { phone: "half", still: true }),
  carousel: cell(() => import("./carousel.cell").then((m) => m.CarouselCell)),
  "card-stack": cell(() => import("./card-stack.cell").then((m) => m.CardStackCell), { width: 270 }),
  "expandable-card": cell(() => import("./expandable-card.cell").then((m) => m.ExpandableCardCell), { phone: "low" }),
  "flip-card": cell(() => import("./flip-card.cell").then((m) => m.FlipCardCell), { phone: "half" }),
  "sortable-list": cell(() => import("./sortable-list.cell").then((m) => m.SortableListCell)),
  resizable: cell(() => import("./resizable.cell").then((m) => m.ResizableCell)),
  "scroll-area": cell(() => import("./scroll-area.cell").then((m) => m.ScrollAreaCell)),
  separator: cell(() => import("./separator.cell").then((m) => m.SeparatorCell), { phone: "half", still: true }),

  // Studio
  "channel-fader": cell(() => import("./channel-fader.cell").then((m) => m.ChannelFaderCell), { width: 470 }),
  knob: cell(() => import("./knob.cell").then((m) => m.KnobCell)),
  "xy-pad": cell(() => import("./xy-pad.cell").then((m) => m.XYPadCell), { width: 270 }),
  "eq-curve": cell(() => import("./eq-curve.cell").then((m) => m.EqCurveCell)),
  "jog-wheel": cell(() => import("./jog-wheel.cell").then((m) => m.JogWheelCell), { phone: "half" }),
  "waveform-scrubber": cell(() => import("./waveform-scrubber.cell").then((m) => m.WaveformScrubberCell)),
  "transport-bar": cell(() => import("./transport-bar.cell").then((m) => m.TransportBarCell)),
  "step-sequencer": cell(() => import("./step-sequencer.cell").then((m) => m.StepSequencerCell), { width: 338 }),
  "tap-tempo": cell(() => import("./tap-tempo.cell").then((m) => m.TapTempoCell)),

  // Interactions
  "audio-meter": cell(() => import("./audio-meter.cell").then((m) => m.AudioMeterCell), { still: true }),
  "bookmark-button": cell(() => import("./bookmark-button.cell").then((m) => m.BookmarkButtonCell), { phone: "low" }),
  "copy-badge": cell(() => import("./copy-badge.cell").then((m) => m.CopyBadgeCell), { phone: "half" }),
  "copy-button": cell(() => import("./copy-button.cell").then((m) => m.CopyButtonCell), { phone: "half" }),
  "diff-slider": cell(() => import("./diff-slider.cell").then((m) => m.DiffSliderCell)),
  "disclosure-chevron": cell(() => import("./disclosure-chevron.cell").then((m) => m.DisclosureChevronCell), { phone: "half" }),
  "expandable-search": cell(() => import("./expandable-search.cell").then((m) => m.ExpandableSearchCell), { phone: "half" }),
  "hold-to-confirm": cell(() => import("./hold-to-confirm.cell").then((m) => m.HoldToConfirmCell), { phone: "half" }),
  "like-button": cell(() => import("./like-button.cell").then((m) => m.LikeButtonCell), { phone: "half" }),
  "magnetic-button": cell(() => import("./magnetic-button.cell").then((m) => m.MagneticButtonCell), { phone: "half" }),
  "marquee-strip": cell(() => import("./marquee-strip.cell").then((m) => m.MarqueeStripCell), { phone: "low" }),
  "morph-button": cell(() => import("./morph-button.cell").then((m) => m.MorphButtonCell), { phone: "half" }),
  "reaction-pill": cell(() => import("./reaction-pill.cell").then((m) => m.ReactionPillCell), { phone: "half" }),
  "rolling-counter": cell(() => import("./rolling-counter.cell").then((m) => m.RollingCounterCell), { phone: "half", still: true }),
  "save-indicator": cell(() => import("./save-indicator.cell").then((m) => m.SaveIndicatorCell), { phone: "half", still: true }),
  "scrub-number": cell(() => import("./scrub-number.cell").then((m) => m.ScrubNumberCell), { width: 260 }),
  "share-bar": cell(() => import("./share-bar.cell").then((m) => m.ShareBarCell), { phone: "half" }),
  "shortcut-recorder": cell(() => import("./shortcut-recorder.cell").then((m) => m.ShortcutRecorderCell), { width: 270, phone: "low" }),
  "spotlight-card": cell(() => import("./spotlight-card.cell").then((m) => m.SpotlightCardCell), { width: 260, phone: "low" }),
  "status-dot": cell(() => import("./status-dot.cell").then((m) => m.StatusDotCell), { width: 220, phone: "half", still: true }),
  "theme-toggle": cell(() => import("./theme-toggle.cell").then((m) => m.ThemeToggleCell)),
};
