import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Garden } from "@/components/Garden";
import { garden } from "@/lib/garden";

afterEach(cleanup);
it.each([[3, 12, 9], [4, 16, 16], [5, 20, 25]] as const)(
  "draws the two quantities for side %i",
  (side, fence, ground) => {
    expect(garden(side)).toEqual({ fence, ground });
    const { container } = render(<Garden side={side} />);
    expect(screen.getByText("Ari counted " + fence + " m of fence.")).toBeTruthy();
    expect(screen.getByText("Bea counted " + ground + " m² of ground.")).toBeTruthy();
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
    expect(container.querySelectorAll("[data-edge]")).toHaveLength(fence);
    expect(container.querySelectorAll("[data-tile]")).toHaveLength(ground);
  }
);
