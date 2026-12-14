import type { ReactNode } from "react";
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";

type Props = { played: number; trajectory: ReactNode; breakdown: ReactNode };

export default function ChartTabs({ played, trajectory, breakdown }: Props) {
  return (
    <Tabs defaultValue="trajectory">
      <div className="panel-head">
        <TabsList aria-label="Season chart" className="mono">
          <TabsTab value="trajectory">TRAJECTORY</TabsTab>
          <TabsTab value="breakdown">BREAKDOWN</TabsTab>
          <TabsIndicator />
        </TabsList>
        <span className="chip mono">{played} GP</span>
      </div>
      <TabsPanel value="trajectory">{trajectory}</TabsPanel>
      <TabsPanel value="breakdown">{breakdown}</TabsPanel>
    </Tabs>
  );
}
