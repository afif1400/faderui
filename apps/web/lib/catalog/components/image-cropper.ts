import { defineCatalogItem } from "@/lib/catalog/types";

export const imageCropperMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "image-cropper",
    name: "Image Cropper",
    description:
      "Interactive image cropper isolating UI SDK's image cropper primitive with resize handles, rule-of-thirds grid, zoom, rotation, flip, and cropImage export.",
    file: "components/ui/image-cropper.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["image cropper", "crop image", "avatar editor", "aspect ratio crop", "ui sdk image cropper"],
  },
  summary: "Interactive image cropper with handles, grid, zoom, rotate, and cropImage.",
  seo: {
    title: "Image Cropper",
    description:
      "Accessible React Image Cropper built on @ui-sdk/react with drag handles, rule-of-thirds grid, zoom, rotate, flip, and cropImage export.",
  },
  about: {
    overview:
      "Isolates UI SDK's experimental image cropper behind stable Fader UI props and re-exports cropImage from @ui-sdk/react/image. Supports box and circular frame modes, aspect ratios, resize handles, zoom, rotation, flipping, localized labels, and opt-in sound.",
    useWhen: [
      "Cropping profile avatars in circular frame mode or cover banners with locked aspect ratios.",
      "Letting users frame, rotate, flip, and export exact image pixel regions on the client with cropImage.",
    ],
    accessibility:
      "Exposes the selection and each handle as WAI-ARIA sliders with Arrow and Shift+Arrow stepping, Plus/Minus zoom, R rotation, Escape drag cancellation, and localized labels through useMessages.",
    faq: [
      {
        question: "How do I export the cropped image file?",
        answer:
          "Read the latest crop from onCropChange or onCropCommit and pass it to the re-exported cropImage(src, crop, options) helper.",
      },
      {
        question: "What is the difference between box and frame modes?",
        answer:
          "Box mode lets users move and resize the crop selection over the whole image; frame mode keeps the selection centered while users pan and zoom the image underneath.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "An interactive image cropper with zoom, rotation, aspect ratio, and export helper",
      install: ["image-cropper"],
      avoid: "Use `file-input` for file selection and drag-and-drop uploads.",
    },
  ],
});
