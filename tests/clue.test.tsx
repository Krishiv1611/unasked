import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { CluePicker, ClueReadback } from "@/components/Clue";

afterEach(cleanup);
const text = "12  left?\n12";
it("labels repeated words, supports keyboard use, replacement and clearing", async () => {
  const user = userEvent.setup();
  const choose = vi.fn();
  const picker = (selected: number | null) =>
    <CluePicker text={text} selected={selected} onSelect={choose} />;
  const { rerender } = render(picker(null));
  const summary = screen.getByText("Mark one clue (optional)");
  expect(summary.closest("details")?.open).toBe(false);
  await user.click(summary);
  const last = screen.getByRole("button", { name: "12, word 3 of 3" });
  last.focus();
  await user.keyboard("{Enter}");
  expect(choose).toHaveBeenLastCalledWith(2);
  rerender(picker(2));
  expect(last.getAttribute("aria-pressed")).toBe("true");
  await user.click(screen.getByRole("button", { name: "12, word 1 of 3" }));
  expect(choose).toHaveBeenLastCalledWith(0);
  rerender(picker(0));
  await user.click(screen.getByRole("button", { name: "Clear clue" }));
  expect(choose).toHaveBeenLastCalledWith(null);
});
it("hides only the last 12 and restores the exact text", async () => {
  const user = userEvent.setup();
  const { container } = render(<ClueReadback text={text} selected={2} />);
  const quote = () => container.querySelector("blockquote")!;
  expect(quote().textContent).toBe(text);
  expect(quote().querySelector("mark")?.previousSibling?.textContent).toBe("12  left?\n");
  await user.click(screen.getByRole("button", { name: "Read without it" }));
  expect(quote().textContent).toBe("12  left?\n[…]");
  expect(quote().querySelector("mark")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Show the word" }));
  expect(quote().textContent).toBe(text);
});
it("renders nothing for unavailable or stale choices", () => {
  const { container } = render(<>
    <CluePicker text="help" selected={null} onSelect={vi.fn()} />
    <ClueReadback text={text} selected={null} />
    <ClueReadback text={text} selected={8} />
  </>);
  expect(container.childElementCount).toBe(0);
});
