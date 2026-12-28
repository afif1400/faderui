"use client";

import { useEffect, useState } from "react";

/** How far under the header a title counts as reached, px. */
const REACHED = 180;

/** Which of a page's sections you are in, by id. At the very end of the page that is the last one. */
export function useSectionInView(ids: string[]) {
  const key = ids.join(" ");
  const [at, setAt] = useState<string | undefined>(ids[0]);

  useEffect(() => {
    const all = key.split(" ");
    let frame = 0;
    const read = () => {
      const reached = all.filter((id) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top < REACHED;
      });
      const end = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      setAt(end ? all.at(-1) : (reached.at(-1) ?? all[0]));
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    later();
    window.addEventListener("scroll", later, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
    };
  }, [key]);

  return at;
}
