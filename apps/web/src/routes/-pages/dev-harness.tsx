"use client";

import { useEffect, useState } from "react";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteList,
  AutocompleteTrigger,
} from "@/components/ui/autocomplete";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@/components/ui/carousel";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerContent,
  ColorPickerInput,
  ColorPickerPopover,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerTrigger,
} from "@/components/ui/color-picker";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@/components/ui/date-picker";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import { FloatingDock, type FloatingDockItem } from "@/components/ui/floating-dock";
import {
  type ImageCrop,
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
} from "@/components/ui/image-cropper";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@/components/ui/menu";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@/components/ui/navigation-menu";
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@/components/ui/resizable";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";
import { createToaster, ToastRegion } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerMenuDataItem,
} from "@/components/ui/trigger-menu";
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  type WaterfallData,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
} from "@/components/ui/waterfall";

const MENU_ITEMS = ["Profile", "Settings", "Sign out"] as const;
const SELECT_OPTIONS = [
  { value: "spring-press", label: "Spring press" },
  { value: "popup-spring", label: "Popup spring" },
  { value: "ease-out", label: "Ease out" },
] as const;

const TRIGGER_COMMANDS = [
  { value: "assign", label: "Assign" },
  { value: "remind", label: "Remind" },
  { value: "status", label: "Status" },
];

const HARNESS_SCROLL_ROWS = Array.from({ length: 30 }, (_, index) => `Scroll row ${index + 1}`);

const HARNESS_CROPPER_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="#2a66c8"/><circle cx="460" cy="140" r="54" fill="#fcfcfa"/><path d="M0 300 140 190l120 96 130-128 135 124 115-52v190H0z" fill="#16171a"/></svg>',
)}`;

const HARNESS_CAROUSEL_SLIDES = ["Slide 1", "Slide 2", "Slide 3", "Slide 4"] as const;

const HARNESS_TABLE_ROWS = [
  { id: "r1", service: "edge-router", region: "iad1", latency: 14 },
  { id: "r2", service: "auth-gateway", region: "fra1", latency: 28 },
];

const HARNESS_TABLE_COLUMNS: DataTableColumn<(typeof HARNESS_TABLE_ROWS)[number]>[] = [
  { id: "service", header: "Service", hideable: false },
  { id: "region", header: "Region" },
  { id: "latency", header: "Latency", align: "right" },
];

const HARNESS_DOCK_ITEMS: FloatingDockItem[] = [
  { id: "explore", label: "Explore", icon: <span aria-hidden="true">E</span> },
  { id: "search", label: "Search", icon: <span aria-hidden="true">S</span> },
  { id: "inbox", label: "Inbox", icon: <span aria-hidden="true">I</span> },
];

const HARNESS_WATERFALL_TRACE: WaterfallData = [
  {
    value: "render",
    label: "GET /harness",
    start: 0,
    duration: 800,
    children: [
      { value: "auth", label: "auth.verify", start: 20, duration: 100 },
      { value: "assets", label: "assets.bundle", start: 140, duration: 360 },
      { value: "hydrate", label: "react.hydrate", start: 520, duration: 240 },
    ],
  },
  { value: "beacon", label: "POST /metrics", start: 820, duration: 120 },
];

const HARNESS_WATERFALL_SPANS = HARNESS_WATERFALL_TRACE.flatMap((span) => [
  span,
  ...(span.children ?? []),
]);

function HarnessImageCropperSection() {
  const [crop, setCrop] = useState<Required<ImageCrop> | null>(null);

  return (
    <section data-harness="image-cropper" className="flex max-w-md flex-col gap-3">
      <div data-harness-case="interactive" className="flex flex-col gap-2">
        <ImageCropper
          aria-label="Harness cropper"
          src={HARNESS_CROPPER_IMAGE}
          maxZoom={3}
          onCropChange={setCrop}
        >
          <ImageCropperViewport>
            <ImageCropperImage alt="Harness scene" />
            <ImageCropperSelection>
              <ImageCropperGrid />
            </ImageCropperSelection>
            <ImageCropperHandle position="nw" />
            <ImageCropperHandle position="se" />
          </ImageCropperViewport>
          <div className="flex items-center gap-2">
            <ImageCropperZoom className="flex-1" />
            <ImageCropperRotate />
            <ImageCropperFlip />
          </div>
        </ImageCropper>
        <output data-harness-crop className="text-xs tabular-nums text-muted-foreground">
          {crop ? `${crop.x},${crop.y},${crop.width},${crop.height},${crop.rotation}` : "loading"}
        </output>
      </div>
    </section>
  );
}

function HarnessCarouselSection() {
  const [page, setPage] = useState(1);

  return (
    <section data-harness="carousel" className="flex max-w-md flex-col gap-3">
      <div data-harness-case="interactive" className="flex flex-col gap-2">
        <Carousel aria-label="Harness carousel" onPageChange={(next) => setPage(next)}>
          <div className="flex items-center gap-2">
            <CarouselPrevious />
            <CarouselViewport className="flex-1">
              <CarouselContent>
                {HARNESS_CAROUSEL_SLIDES.map((label) => (
                  <CarouselItem key={label}>
                    <div className="flex h-32 items-center justify-center rounded-xl border border-border bg-card text-sm font-medium">
                      {label}
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </CarouselViewport>
            <CarouselNext />
          </div>
          <CarouselIndicatorGroup>
            {HARNESS_CAROUSEL_SLIDES.map((label, index) => (
              <CarouselIndicator key={label} page={index + 1} />
            ))}
          </CarouselIndicatorGroup>
        </Carousel>
        <output data-harness-page className="text-xs tabular-nums text-muted-foreground">
          {page}
        </output>
      </div>
    </section>
  );
}

function HarnessWaterfallSection() {
  return (
    <section data-harness="waterfall" className="flex max-w-2xl flex-col gap-3">
      <div data-harness-case="interactive">
        <Waterfall
          aria-label="Harness waterfall"
          items={HARNESS_WATERFALL_TRACE}
          columns={3}
          defaultExpanded={["render"]}
        >
          <WaterfallHeaderRow>
            <WaterfallColumnHeader>Span</WaterfallColumnHeader>
            <WaterfallColumnHeader>Duration</WaterfallColumnHeader>
            <WaterfallColumnHeader aria-label="Timeline">
              <WaterfallAxis maxTicks={4} />
              <WaterfallMark time={520}>FCP</WaterfallMark>
            </WaterfallColumnHeader>
          </WaterfallHeaderRow>
          {HARNESS_WATERFALL_SPANS.map((span) => (
            <WaterfallRow key={span.value} value={span.value}>
              <WaterfallRowHeader>
                {span.children?.length ? <WaterfallIndicator /> : null}
                <span>{span.label}</span>
              </WaterfallRowHeader>
              <WaterfallCell>{span.duration} ms</WaterfallCell>
              <WaterfallBar />
            </WaterfallRow>
          ))}
        </Waterfall>
      </div>
    </section>
  );
}

function AppCloseHarnessDialog() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>App close dialog</DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Auto-closing dialog</DialogTitle>
          <DialogDescription>Closes from controlled React state after 60 ms.</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}

function AppCloseHarnessSelect() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Select open={open} onOpenChange={setOpen} items={[...SELECT_OPTIONS]} defaultValue="popup-spring">
      <SelectLabel>App close select</SelectLabel>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SELECT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AppCloseHarnessDrawer() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Drawer open={open} onOpenChange={setOpen} side="bottom">
      <DrawerTrigger>App close drawer</DrawerTrigger>
      <DrawerBackdrop />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Auto-closing drawer</DrawerTitle>
          <DrawerDescription>Closes from controlled React state after 60 ms.</DrawerDescription>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
  );
}

function AppCloseHarnessPopover() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>App close popover</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Auto-closing popover</PopoverTitle>
          <PopoverDescription>Closes from controlled React state after 60 ms.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  );
}

function AppCloseHarnessUiMenu() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Menu open={open} onOpenChange={setOpen}>
      <MenuTrigger>App close menu</MenuTrigger>
      <MenuContent>
        {MENU_ITEMS.map((label) => (
          <MenuItem key={label} value={label}>
            {label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

function AppCloseHarnessNavigationMenu() {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    if (value === null) return;
    const id = setTimeout(() => setValue(null), 60);
    return () => clearTimeout(id);
  }, [value]);

  return (
    <NavigationMenu
      aria-label="App close navigation"
      openOnHover={false}
      value={value}
      onValueChange={setValue}
    >
      <NavigationMenuList>
        <NavigationMenuItem value="guides">
          <NavigationMenuTrigger>App close nav</NavigationMenuTrigger>
          <NavigationMenuContent className="w-56">
            <NavigationMenuLink href="#harness-intro">Introduction</NavigationMenuLink>
            <NavigationMenuLink href="#harness-tokens">Motion tokens</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport />
    </NavigationMenu>
  );
}

function AppCloseHarnessDatePicker() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <DatePicker open={open} onOpenChange={setOpen} defaultValue="2026-10-16" today="2026-10-16">
      <div className="flex items-center gap-1.5">
        <DatePickerInput aria-label="App close date" />
        <DatePickerTrigger />
      </div>
      <DatePickerContent />
    </DatePicker>
  );
}

function AppCloseHarnessColorPicker() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <ColorPicker aria-label="App close color" defaultValue="#1f3dff">
      <ColorPickerPopover open={open} onOpenChange={setOpen}>
        <ColorPickerTrigger>
          <ColorPickerSwatch className="size-4.5 rounded-sm" />
          <span>App close color</span>
        </ColorPickerTrigger>
        <ColorPickerContent>
          <ColorPickerArea>
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <ColorPickerSlider channel="hue">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          <ColorPickerInput />
        </ColorPickerContent>
      </ColorPickerPopover>
    </ColorPicker>
  );
}

function AppCloseHarnessAutocomplete() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Autocomplete open={open} onOpenChange={setOpen}>
      <div className="flex items-center gap-1.5">
        <AutocompleteInput aria-label="App close autocomplete" placeholder="Topic..." />
        <AutocompleteTrigger />
      </div>
      <AutocompleteContent>
        <AutocompleteList>
          {MENU_ITEMS.map((item) => (
            <AutocompleteItem key={item} value={item}>
              <AutocompleteItemText />
            </AutocompleteItem>
          ))}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}

function AppCloseHarnessCombobox() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 60);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <Combobox open={open} onOpenChange={setOpen}>
      <div className="flex items-center gap-1.5">
        <ComboboxInput aria-label="App close combobox" placeholder="Framework..." />
        <ComboboxTrigger />
      </div>
      <ComboboxContent>
        <ComboboxList>
          {SELECT_OPTIONS.map((option) => (
            <ComboboxItem key={option.value} value={option.value} label={option.label}>
              <ComboboxItemText />
              <ComboboxItemIndicator />
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

function HarnessToastSection() {
  const [toaster] = useState(() => createToaster());
  useEffect(() => () => toaster.dismiss(), [toaster]);

  return (
    <section data-harness="toast" className="flex items-center gap-6">
      <div data-harness-case="interactive">
        <Button
          size="sm"
          onClick={() =>
            toaster.success("Harness notification", {
              description: "Verifies toast entrance and dismissal timing.",
              duration: Number.POSITIVE_INFINITY,
            })
          }
        >
          Show toast
        </Button>
      </div>
      <ToastRegion toaster={toaster} />
    </section>
  );
}

/**
 * Single dev-only browser check harness (/dev/harness).
 * Excluded from public navigation and sitemap; returns 404 outside Vite dev.
 * Popup components under test mount here with data-harness="<case>" wrappers.
 */
export function DevHarnessPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-10 p-10">
      <h1 className="text-lg font-semibold text-foreground">Dev browser harness</h1>

      <section data-harness="dialog" className="flex items-center gap-6">
        <div data-harness-case="interactive">
          <Dialog>
            <DialogTrigger>Open dialog</DialogTrigger>
            <DialogBackdrop />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Harness dialog</DialogTitle>
                <DialogDescription>Checks modal arrival, exit, Escape, and reopen.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose>Done</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessDialog />
        </div>
      </section>

      <section data-harness="select" className="flex items-end gap-6">
        <div data-harness-case="interactive">
          <Select items={[...SELECT_OPTIONS]} defaultValue="popup-spring">
            <SelectLabel>Harness select</SelectLabel>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SELECT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessSelect />
        </div>
      </section>

      <HarnessToastSection />

      <section data-harness="trigger-menu" className="flex items-start gap-6">
        <div data-harness-case="interactive" className="w-full max-w-sm">
          <TriggerMenu
            triggers={[{ char: "/", type: "command", items: TRIGGER_COMMANDS }]}
          >
            <Field name="harness-trigger">
              <FieldLabel>Harness trigger menu</FieldLabel>
              <FieldControl
                className="h-auto"
                render={<TriggerMenuInput placeholder="Type / for commands..." />}
              />
            </Field>
            <TriggerMenuStatus visuallyHidden />
            <TriggerMenuContent>
              <TriggerMenuEmpty>No matches</TriggerMenuEmpty>
              <TriggerMenuList>
                {(state) =>
                  (state.items as TriggerMenuDataItem[]).map((item) => (
                    <TriggerMenuItem
                      key={item.value}
                      value={item.value}
                      label={item.label}
                    >
                      {item.label}
                    </TriggerMenuItem>
                  ))
                }
              </TriggerMenuList>
            </TriggerMenuContent>
          </TriggerMenu>
        </div>
      </section>

      <section data-harness="slider" className="flex max-w-md flex-col gap-6">
        <div data-harness-case="single">
          <Field>
            <Slider defaultValue={30} step={5} variant="fade">
              <div className="flex items-center justify-between">
                <FieldLabel>Harness volume</FieldLabel>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb />
                </SliderTrack>
              </SliderControl>
            </Slider>
          </Field>
        </div>
        <div data-harness-case="range">
          <Field>
            <Slider defaultValue={[20, 80]} step={5}>
              <div className="flex items-center justify-between">
                <FieldLabel>Harness range</FieldLabel>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb index={0} aria-label="Harness min" />
                  <SliderThumb index={1} aria-label="Harness max" />
                </SliderTrack>
              </SliderControl>
            </Slider>
          </Field>
        </div>
      </section>

      <section data-harness="drawer" className="flex items-center gap-6">
        <div data-harness-case="interactive">
          <Drawer side="bottom">
            <DrawerTrigger>Open drawer</DrawerTrigger>
            <DrawerBackdrop />
            <DrawerContent showGrip>
              <DrawerHeader>
                <DrawerTitle>Harness drawer</DrawerTitle>
                <DrawerDescription>Checks sheet arrival, exit, Escape, and reopen.</DrawerDescription>
              </DrawerHeader>
              <DrawerFooter>
                <DrawerClose>Done</DrawerClose>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessDrawer />
        </div>
      </section>

      <section data-harness="popover" className="flex items-center gap-6">
        <div data-harness-case="interactive">
          <Popover>
            <PopoverTrigger>Open popover</PopoverTrigger>
            <PopoverContent>
              <PopoverArrow />
              <PopoverHeader>
                <PopoverTitle>Harness popover</PopoverTitle>
                <PopoverDescription>Checks popup arrival, exit, Escape, and reopen.</PopoverDescription>
              </PopoverHeader>
              <PopoverFooter>
                <PopoverClose>Done</PopoverClose>
              </PopoverFooter>
            </PopoverContent>
          </Popover>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessPopover />
        </div>
      </section>

      <section data-harness="tooltip" className="flex items-center gap-6">
        <div data-harness-case="interactive">
          <TooltipProvider delay={120} closeDelay={0}>
            <Tooltip>
              <TooltipTrigger>Hover tooltip</TooltipTrigger>
              <TooltipContent>
                <TooltipArrow />
                Checks tooltip arrival, exit, Escape, and reopen.
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </section>

      <section data-harness="menu" className="flex items-center gap-6">
        <div data-harness-case="interactive">
          <Menu>
            <MenuTrigger>Open menu</MenuTrigger>
            <MenuContent>
              {MENU_ITEMS.map((label) => (
                <MenuItem key={label} value={label}>
                  {label}
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessUiMenu />
        </div>
      </section>

      <section data-harness="navigation-menu" className="flex items-center gap-6">
        <div data-harness-case="interactive">
          <NavigationMenu aria-label="Harness navigation" openOnHover={false}>
            <NavigationMenuList>
              <NavigationMenuItem value="guides">
                <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
                <NavigationMenuContent className="w-60">
                  <NavigationMenuLink href="#harness-guides-intro">Introduction</NavigationMenuLink>
                  <NavigationMenuLink href="#harness-guides-motion">Motion tokens</NavigationMenuLink>
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem value="components">
                <NavigationMenuTrigger>Components</NavigationMenuTrigger>
                <NavigationMenuContent className="w-56">
                  <NavigationMenuLink href="#harness-components-menu">Menu</NavigationMenuLink>
                  <NavigationMenuLink href="#harness-components-tree">Tree</NavigationMenuLink>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
            <NavigationMenuViewport />
          </NavigationMenu>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessNavigationMenu />
        </div>
      </section>

      <section data-harness="date-picker" className="flex items-end gap-6">
        <div data-harness-case="interactive" className="w-60">
          <Field name="harness-date">
            <FieldLabel>Harness date</FieldLabel>
            <DatePicker defaultValue="2026-10-16" today="2026-10-16">
              <div className="flex items-center gap-1.5">
                <DatePickerInput />
                <DatePickerTrigger />
              </div>
              <DatePickerContent />
            </DatePicker>
          </Field>
        </div>
        <div data-harness-case="app-close" className="w-60">
          <AppCloseHarnessDatePicker />
        </div>
      </section>

      <section data-harness="color-picker" className="flex flex-wrap items-start gap-6">
        <div data-harness-case="interactive">
          <ColorPicker aria-label="Harness color popover" defaultValue="#1f3dff">
            <ColorPickerPopover>
              <ColorPickerTrigger>
                <ColorPickerSwatch className="size-4.5 rounded-sm" />
                <span>Pick color</span>
              </ColorPickerTrigger>
              <ColorPickerContent>
                <ColorPickerArea>
                  <ColorPickerAreaThumb />
                </ColorPickerArea>
                <ColorPickerSlider channel="hue">
                  <ColorPickerSliderThumb />
                </ColorPickerSlider>
                <ColorPickerInput />
              </ColorPickerContent>
            </ColorPickerPopover>
          </ColorPicker>
        </div>
        <div data-harness-case="app-close">
          <AppCloseHarnessColorPicker />
        </div>
        <div data-harness-case="drag" className="w-64">
          <ColorPicker aria-label="Harness color drag" defaultValue="#1f3dff">
            <ColorPickerArea>
              <ColorPickerAreaThumb />
            </ColorPickerArea>
            <ColorPickerSlider channel="hue">
              <ColorPickerSliderThumb />
            </ColorPickerSlider>
            <ColorPickerInput />
          </ColorPicker>
        </div>
      </section>

      <section data-harness="resizable" className="flex max-w-xl flex-col gap-6">
        <div data-harness-case="horizontal" className="h-44 w-full">
          <Resizable step={5} largeStep={15}>
            <ResizablePanel id="harness-left" defaultSize={40} minSize={20} className="p-4">
              Left pane
            </ResizablePanel>
            <ResizableHandle withHandle aria-label="Resize harness panes" />
            <ResizablePanel id="harness-right" defaultSize={60} minSize={20} className="p-4">
              Right pane
            </ResizablePanel>
          </Resizable>
        </div>
      </section>

      <section data-harness="scroll-area" className="flex max-w-md flex-col gap-6">
        <div data-harness-case="vertical">
          <ScrollArea
            fade="vertical"
            type="auto"
            className="h-48 w-full rounded-xl border border-border bg-card"
          >
            <ScrollAreaViewport role="region" aria-label="Harness scroll list">
              <ScrollAreaContent className="divide-y divide-border px-4 py-2">
                {HARNESS_SCROLL_ROWS.map((row) => (
                  <div key={row} className="py-2 text-sm text-foreground">
                    {row}
                  </div>
                ))}
              </ScrollAreaContent>
            </ScrollAreaViewport>
            <ScrollAreaScrollbar orientation="vertical">
              <ScrollAreaThumb />
            </ScrollAreaScrollbar>
          </ScrollArea>
        </div>
      </section>

      <HarnessImageCropperSection />
      <HarnessCarouselSection />
      <HarnessWaterfallSection />

      <section data-harness="data-table" className="flex max-w-2xl flex-col gap-3">
        <div data-harness-case="interactive">
          <DataTable
            caption="Harness table"
            columns={HARNESS_TABLE_COLUMNS}
            data={HARNESS_TABLE_ROWS}
            getRowId={(row) => row.id}
            getRowLabel={(row) => row.service}
          />
        </div>
      </section>

      <section data-harness="floating-dock" className="flex items-center gap-6 pt-6">
        <div data-harness-case="interactive">
          <FloatingDock
            aria-label="Harness dock"
            items={HARNESS_DOCK_ITEMS}
            defaultActiveId="explore"
          />
        </div>
      </section>

      <section data-harness="autocomplete" className="flex items-end gap-6">
        <div data-harness-case="interactive" className="w-60">
          <Autocomplete>
            <div className="flex items-center gap-1.5">
              <AutocompleteInput aria-label="Harness autocomplete" placeholder="Topic..." />
              <AutocompleteTrigger />
            </div>
            <AutocompleteContent>
              <AutocompleteList>
                {MENU_ITEMS.map((item) => (
                  <AutocompleteItem key={item} value={item}>
                    <AutocompleteItemText />
                  </AutocompleteItem>
                ))}
              </AutocompleteList>
            </AutocompleteContent>
          </Autocomplete>
        </div>
        <div data-harness-case="app-close" className="w-60">
          <AppCloseHarnessAutocomplete />
        </div>
      </section>

      <section data-harness="combobox" className="flex items-end gap-6">
        <div data-harness-case="interactive" className="w-60">
          <Combobox>
            <div className="flex items-center gap-1.5">
              <ComboboxInput aria-label="Harness combobox" placeholder="Framework..." />
              <ComboboxTrigger />
            </div>
            <ComboboxContent>
              <ComboboxList>
                {SELECT_OPTIONS.map((option) => (
                  <ComboboxItem key={option.value} value={option.value} label={option.label}>
                    <ComboboxItemText />
                    <ComboboxItemIndicator />
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
        <div data-harness-case="app-close" className="w-60">
          <AppCloseHarnessCombobox />
        </div>
      </section>
    </main>
  );
}
