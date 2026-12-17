import { describe, expect, it } from "vitest";
import { buildDefaultSettings, mergeSettings } from "../src/settings-data";
import type { FeatureId } from "../src/features/types";

describe("settings-data", () => {
  it("builds default feature map from registered features", () => {
    const defaults = buildDefaultSettings([
      { id: "interleaved-sort" as FeatureId, defaultEnabled: true },
    ]);
    expect(defaults).toEqual({
      features: { "interleaved-sort": true },
    });
  });

  it("merges persisted boolean overrides and ignores unknown or invalid values", () => {
    const defaults = buildDefaultSettings([
      { id: "interleaved-sort" as FeatureId, defaultEnabled: true },
    ]);

    expect(mergeSettings(defaults, null)).toEqual(defaults);
    expect(mergeSettings(defaults, {})).toEqual(defaults);
    expect(
      mergeSettings(defaults, {
        features: {
          "interleaved-sort": false,
          "removed-feature": true,
        },
      })
    ).toEqual({
      features: { "interleaved-sort": false },
    });
    expect(
      mergeSettings(defaults, {
        features: { "interleaved-sort": "yes" },
      })
    ).toEqual(defaults);
  });
});
