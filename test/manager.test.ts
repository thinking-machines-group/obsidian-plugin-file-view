import { describe, expect, it, vi } from "vitest";
import { FeatureManager } from "../src/features/manager";
import type { AutoWikiSettings, FeatureContext, FeatureId, PluginFeature } from "../src/features/types";

function makeContext(): FeatureContext {
  const settings: AutoWikiSettings = {
    features: { "interleaved-sort": true },
  };
  return {
    app: {} as FeatureContext["app"],
    plugin: {} as FeatureContext["plugin"],
    getSettings: () => settings,
    updateSettings: async (updater) => {
      updater(settings);
    },
    isEnabled: () => false,
  };
}

function makeFeature(id: string, overrides: Partial<PluginFeature> = {}): PluginFeature {
  return {
    id: id as FeatureId,
    name: `Feature ${id}`,
    description: `Description for ${id}`,
    defaultEnabled: true,
    enable: vi.fn(),
    disable: vi.fn(),
    ...overrides,
  };
}

describe("FeatureManager", () => {
  it("enables and disables features idempotently", async () => {
    const feature = makeFeature("interleaved-sort");
    const manager = new FeatureManager([feature], makeContext());

    await manager.setEnabled("interleaved-sort", true);
    await manager.setEnabled("interleaved-sort", true);
    expect(feature.enable).toHaveBeenCalledTimes(1);
    expect(manager.isEnabled("interleaved-sort")).toBe(true);

    await manager.setEnabled("interleaved-sort", false);
    await manager.setEnabled("interleaved-sort", false);
    expect(feature.disable).toHaveBeenCalledTimes(1);
    expect(manager.isEnabled("interleaved-sort")).toBe(false);
  });

  it("syncs enabled state from settings and disables in reverse order on unload", async () => {
    const order: string[] = [];
    const f1 = makeFeature("first", {
      enable: () => { order.push("enable:first"); },
      disable: () => { order.push("disable:first"); },
    });
    const f2 = makeFeature("second", {
      enable: () => { order.push("enable:second"); },
      disable: () => { order.push("disable:second"); },
    });

    const manager = new FeatureManager([f1, f2], makeContext());
    await manager.syncAll({
      features: { first: true, second: true } as unknown as Record<FeatureId, boolean>,
    });
    await manager.disableAll();

    expect(order).toEqual([
      "enable:first",
      "enable:second",
      "disable:second",
      "disable:first",
    ]);
  });

  it("isolates errors when a feature fails to enable", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = makeFeature("broken", {
      enable: () => {
        throw new Error("boom");
      },
    });
    const healthy = makeFeature("healthy");
    const manager = new FeatureManager([broken, healthy], makeContext());

    await manager.syncAll({
      features: { broken: true, healthy: true } as unknown as Record<FeatureId, boolean>,
    });

    expect(manager.isEnabled("broken" as FeatureId)).toBe(false);
    expect(manager.isEnabled("healthy" as FeatureId)).toBe(true);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("rejects duplicate feature IDs", () => {
    const a = makeFeature("interleaved-sort");
    const b = makeFeature("interleaved-sort");
    expect(() => new FeatureManager([a, b], makeContext())).toThrow(/Duplicate feature id/);
  });
});
