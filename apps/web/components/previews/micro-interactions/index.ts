// One-line preview exports only (merged with .gitattributes merge=union).
import { lazyPreview } from "../lazy";
export const bookmarkButton = lazyPreview("micro-interactions/bookmark-button", () => import("./bookmark-button.preview").then((m) => m.BookmarkButtonPreview));
export const copyBadge = lazyPreview("micro-interactions/copy-badge", () => import("./copy-badge.preview").then((m) => m.CopyBadgePreview));
export const copyButton = lazyPreview("micro-interactions/copy-button", () => import("./copy-button.preview").then((m) => m.CopyButtonPreview));
export const diffSlider = lazyPreview("micro-interactions/diff-slider", () => import("./diff-slider.preview").then((m) => m.DiffSliderPreview));
export const disclosureChevron = lazyPreview("micro-interactions/disclosure-chevron", () => import("./disclosure-chevron.preview").then((m) => m.DisclosureChevronPreview));
export const expandableSearch = lazyPreview("micro-interactions/expandable-search", () => import("./expandable-search.preview").then((m) => m.ExpandableSearchPreview));
export const holdToConfirm = lazyPreview("micro-interactions/hold-to-confirm", () => import("./hold-to-confirm.preview").then((m) => m.HoldToConfirmPreview));
export const likeButton = lazyPreview("micro-interactions/like-button", () => import("./like-button.preview").then((m) => m.LikeButtonPreview));
export const magneticButton = lazyPreview("micro-interactions/magnetic-button", () => import("./magnetic-button.preview").then((m) => m.MagneticButtonPreview));
export const morphButton = lazyPreview("micro-interactions/morph-button", () => import("./morph-button.preview").then((m) => m.MorphButtonPreview));
export const reactionPill = lazyPreview("micro-interactions/reaction-pill", () => import("./reaction-pill.preview").then((m) => m.ReactionPillPreview));
export const rollingCounter = lazyPreview("micro-interactions/rolling-counter", () => import("./rolling-counter.preview").then((m) => m.RollingCounterPreview));
export const saveIndicator = lazyPreview("micro-interactions/save-indicator", () => import("./save-indicator.preview").then((m) => m.SaveIndicatorPreview));
export const scrubNumber = lazyPreview("micro-interactions/scrub-number", () => import("./scrub-number.preview").then((m) => m.ScrubNumberPreview));
export const shareBar = lazyPreview("micro-interactions/share-bar", () => import("./share-bar.preview").then((m) => m.ShareBarPreview));
export const spotlightCard = lazyPreview("micro-interactions/spotlight-card", () => import("./spotlight-card.preview").then((m) => m.SpotlightCardPreview));
export const statusDot = lazyPreview("micro-interactions/status-dot", () => import("./status-dot.preview").then((m) => m.StatusDotPreview));
