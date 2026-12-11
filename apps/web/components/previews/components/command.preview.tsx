"use client";

import { Calendar, CreditCard, FilePlus2, Search, Settings, User } from "lucide-react";
import { useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const QUICK_ACTIONS = [
  { value: "new-doc", label: "New document", keywords: ["create", "file"], icon: FilePlus2 },
  { value: "calendar", label: "Open calendar", keywords: ["schedule", "date"], icon: Calendar },
];

const SETTINGS_ACTIONS = [
  { value: "profile", label: "Profile", shortcut: "mod+p", icon: User },
  { value: "billing", label: "Billing", shortcut: "mod+b", icon: CreditCard },
  { value: "settings", label: "Workspace settings", shortcut: "mod+,", icon: Settings },
];

export function CommandPreview() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lastCommand, setLastCommand] = useState("Type to filter commands");

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger shortcut="mod+k">
            <Search className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Open palette</span>
            <DialogShortcut />
          </DialogTrigger>
          <DialogBackdrop />
          <DialogContent showCloseButton={false} className="overflow-hidden p-0">
            <DialogTitle className="sr-only">Command palette</DialogTitle>
            <Command
              sound
              className="border-0 shadow-none"
              onAction={(value) => {
                setLastCommand(`Palette ran: ${value}`);
                setDialogOpen(false);
              }}
            >
              <CommandInput />
              <CommandEmpty />
              <CommandList>
                <CommandGroup>
                  <CommandGroupLabel>Quick actions</CommandGroupLabel>
                  {QUICK_ACTIONS.map((item) => (
                    <CommandItem
                      key={item.value}
                      value={item.value}
                      keywords={item.keywords}
                    >
                      <CommandItemIcon>
                        <item.icon />
                      </CommandItemIcon>
                      <CommandItemText>{item.label}</CommandItemText>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup>
                  <CommandGroupLabel>Settings</CommandGroupLabel>
                  {SETTINGS_ACTIONS.map((item) => (
                    <CommandItem key={item.value} value={item.value} shortcut={item.shortcut}>
                      <CommandItemIcon>
                        <item.icon />
                      </CommandItemIcon>
                      <CommandItemText>{item.label}</CommandItemText>
                      <CommandShortcut />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </DialogContent>
        </Dialog>

        <span className="truncate text-xs text-muted-foreground" aria-live="polite">
          {lastCommand}
        </span>
      </div>

      <Command sound onAction={(value) => setLastCommand(`Ran: ${value}`)}>
        <CommandInput />
        <CommandEmpty />
        <CommandList>
          <CommandGroup>
            <CommandGroupLabel>Suggestions</CommandGroupLabel>
            {QUICK_ACTIONS.map((item) => (
              <CommandItem key={item.value} value={item.value} keywords={item.keywords}>
                <CommandItemIcon>
                  <item.icon />
                </CommandItemIcon>
                <CommandItemText>{item.label}</CommandItemText>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup>
            <CommandGroupLabel>Account</CommandGroupLabel>
            {SETTINGS_ACTIONS.map((item) => (
              <CommandItem key={item.value} value={item.value} shortcut={item.shortcut}>
                <CommandItemIcon>
                  <item.icon />
                </CommandItemIcon>
                <CommandItemText>{item.label}</CommandItemText>
                <CommandShortcut />
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </div>
  );
}
