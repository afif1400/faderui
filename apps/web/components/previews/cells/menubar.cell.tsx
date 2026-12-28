"use client";

import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Menubar } from "@/components/ui/menubar";

export function MenubarCell() {
  return (
    <Menubar aria-label="App">
      {[
        ["File", "New", "Open", "Save"],
        ["Edit", "Undo", "Redo"],
        ["View", "Zoom in", "Zoom out"],
      ].map(([name, ...items]) => (
        <Menu key={name} sound>
          <MenuTrigger>{name}</MenuTrigger>
          <MenuContent>
            {items.map((item) => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      ))}
    </Menubar>
  );
}
