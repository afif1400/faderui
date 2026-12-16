import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
  type AvatarLoadingStatus,
} from "@/components/ui/avatar";

afterEach(cleanup);

const INLINE_SVG = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#2a66c8"/></svg>',
)}`;

describe("Avatar", () => {
  test("passes axe, transitions from fallback to loaded image, keeps fallback on error, and groups sizes", async () => {
    const statuses: AvatarLoadingStatus[] = [];

    const { container, getByText } = render(
      <div>
        <Avatar
          size="lg"
          onLoadingStatusChange={(status) => {
            statuses.push(status);
          }}
        >
          <AvatarImage src={INLINE_SVG} alt="Ada Lovelace" />
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>

        <Avatar size="md">
          <AvatarImage src="data:image/png;base64,broken" alt="Broken portrait" />
          <AvatarFallback>BP</AvatarFallback>
        </Avatar>

        <Avatar size="sm">
          <AvatarFallback />
        </Avatar>

        <AvatarGroup size="sm" aria-label="Team members">
          <Avatar>
            <AvatarFallback>GH</AvatarFallback>
          </Avatar>
          <Avatar shape="rounded">
            <AvatarFallback>AK</AvatarFallback>
          </Avatar>
        </AvatarGroup>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const images = container.querySelectorAll<HTMLImageElement>('img[data-slot="avatar-image"]');
    const primaryImg = images[0];
    const brokenImg = images[1];
    if (!primaryImg || !brokenImg) throw new Error("Expected avatar images in DOM");

    // Fallback is visible before load completes.
    expect(getByText("AL")).toBeTruthy();

    fireEvent.load(primaryImg);
    expect(statuses).toContain("loaded");
    expect(primaryImg.getAttribute("data-loading-status")).toBe("loaded");

    fireEvent.error(brokenImg);
    expect(brokenImg.getAttribute("data-loading-status")).toBe("error");
    expect(getByText("BP")).toBeTruthy();

    expect((await axe(container)).violations).toEqual([]);
  });

  test("passes a function className to every part", () => {
    render(
      <Avatar className={() => "fn-root"}>
        <AvatarImage src={INLINE_SVG} alt="Ada Lovelace" className={() => "fn-image"} />
        <AvatarFallback className={() => "fn-fallback"}>AL</AvatarFallback>
      </Avatar>,
    );

    const parts = ["root", "image", "fallback"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
