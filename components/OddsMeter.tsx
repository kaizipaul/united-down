"use client";
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@ui-sdk/react/meter";

export default function OddsMeter({ pct }: { pct: number }) {
  return (
    <Meter value={pct} className="odds-meter" getValueLabel={(n) => `${n}% chance of relegation`}>
      <MeterLabel className="label">Relegation odds</MeterLabel>
      <MeterValue className="odds-num mono">
        {(state) => (
          <>
            {state.value}
            <span>%</span>
          </>
        )}
      </MeterValue>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  );
}
