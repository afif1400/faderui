"use client";

import { Bell, Mail, MessageSquare, Shield } from "lucide-react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIcon,
  ListboxItemIndicator,
  ListboxSeparator,
} from "@/components/ui/listbox";

export function ListboxPreview() {
  return (
    <div className="w-full max-w-xs">
      <Field>
        <FieldLabel>Alert channels</FieldLabel>
        <Listbox multiple defaultValue={["mentions", "security"]} sound>
          <ListboxGroup>
            <ListboxGroupLabel>Activity</ListboxGroupLabel>
            <ListboxItem value="mentions">
              <ListboxItemIcon>
                <MessageSquare />
              </ListboxItemIcon>
              <span>Mentions</span>
              <ListboxItemIndicator />
            </ListboxItem>
            <ListboxItem value="digest">
              <ListboxItemIcon>
                <Mail />
              </ListboxItemIcon>
              <span>Daily digest</span>
              <ListboxItemIndicator />
            </ListboxItem>
          </ListboxGroup>
          <ListboxSeparator />
          <ListboxGroup>
            <ListboxGroupLabel>System</ListboxGroupLabel>
            <ListboxItem value="security">
              <ListboxItemIcon>
                <Shield />
              </ListboxItemIcon>
              <span>Security alerts</span>
              <ListboxItemIndicator />
            </ListboxItem>
            <ListboxItem value="releases">
              <ListboxItemIcon>
                <Bell />
              </ListboxItemIcon>
              <span>Release updates</span>
              <ListboxItemIndicator />
            </ListboxItem>
          </ListboxGroup>
        </Listbox>
        <FieldDescription>Use Space to toggle or Shift with arrows for ranges.</FieldDescription>
      </Field>
    </div>
  );
}
