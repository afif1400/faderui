"use client";

import { Calendar, CreditCard, User } from "lucide-react";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
} from "@/components/ui/command";

export function CommandCell() {
  return (
    <Command sound>
      <CommandInput placeholder="Type a command" />
      <CommandList>
        <CommandGroup>
          {[
            ["calendar", "Open calendar", Calendar],
            ["profile", "Profile", User],
            ["billing", "Billing", CreditCard],
          ].map(([value, label, Icon]) => {
            const Glyph = Icon as typeof Calendar;
            return (
              <CommandItem key={value as string} value={value as string}>
                <CommandItemIcon>
                  <Glyph />
                </CommandItemIcon>
                <CommandItemText>{label as string}</CommandItemText>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
