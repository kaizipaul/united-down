import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { ToastRegion } from "@ui-sdk/react/toast";
import { expect, test, vi } from "vitest";
import ChartTabs from "@/components/ChartTabs";
import OddsMeter from "@/components/OddsMeter";
import ShareButton from "@/components/ShareButton";

const agent = createAgent();

const charts = () => (
  <ChartTabs played={14} trajectory={<p>points chart</p>} breakdown={<p>goals chart</p>} />
);

test("chart tabs start on trajectory and switch with the keyboard", async () => {
  const user = userEvent.setup();
  render(charts());

  expect(screen.getByRole("tablist", { name: "Season chart" })).toBeTruthy();
  const trajectory = screen.getByRole("tab", { name: "TRAJECTORY" });
  expect(trajectory.getAttribute("aria-selected")).toBe("true");
  expect(screen.getByText("points chart")).toBeTruthy();
  expect(screen.queryByText("goals chart")).toBeNull();

  await user.click(trajectory);
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("tab", { name: "BREAKDOWN" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByText("goals chart")).toBeTruthy();
});

test("odds meter exposes the percentage with a readable label", () => {
  render(<OddsMeter pct={62} />);
  const meter = screen.getByRole("meter", { name: "Relegation odds" });
  expect(meter.getAttribute("aria-valuenow")).toBe("62");
  expect(meter.getAttribute("aria-valuetext")).toBe("62% chance of relegation");
  expect(meter.textContent).toContain("62%");
});

test("share copies the link and confirms with a toast", async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

  render(
    <>
      <ShareButton text="Odds: 62%." />
      <ToastRegion />
    </>,
  );
  const button = screen.getByRole("button", { name: "SHARE THE MISERY" });
  expect(button.hasAttribute("aria-disabled")).toBe(false);
  await user.click(button);

  expect(writeText).toHaveBeenCalledWith(`Odds: 62%. ${window.location.href}`);
  expect(await screen.findByText("Link copied")).toBeTruthy();
});

test("an agent can find and use every control", async () => {
  render(
    <>
      {charts()}
      <OddsMeter pct={62} />
      <ShareButton text="Odds" />
    </>,
  );
  await act(async () => {});

  const components = agent.snapshot().filter((e) => !e.offPage && !["more", "closed"].includes(e.component));
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  const labels = components.map((e) => e.label);
  for (const label of ["Season chart", "Relegation odds", "SHARE THE MISERY"]) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label);
  }

  const result = await agent.act({ steps: [{ ref: "Season chart", action: "setValue", args: ["BREAKDOWN"] }] });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole("tab", { name: "BREAKDOWN" }).getAttribute("aria-selected")).toBe("true");
});
