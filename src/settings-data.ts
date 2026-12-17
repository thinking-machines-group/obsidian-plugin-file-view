import type { AutoWikiSettings, FeatureId, PluginFeature } from "./features/types";

export function buildDefaultSettings(
  features: readonly Pick<PluginFeature, "id" | "defaultEnabled">[]
): AutoWikiSettings {
  const map = {} as Record<FeatureId, boolean>;
  for (const feature of features) {
    map[feature.id] = feature.defaultEnabled;
  }
  return { features: map };
}

/**
 * Merges persisted data.json into defaults without crashing on missing,
 * partial, or legacy shapes. Unknown keys are ignored; new features inherit
 * their `defaultEnabled` value.
 */
export function mergeSettings(
  defaults: AutoWikiSettings,
  loaded: unknown
): AutoWikiSettings {
  const mergedFeatures = { ...defaults.features };

  if (loaded && typeof loaded === "object") {
    const rawFeatures = (loaded as Record<string, unknown>).features;
    if (rawFeatures && typeof rawFeatures === "object") {
      const record = rawFeatures as Record<string, unknown>;
      for (const id of Object.keys(defaults.features) as FeatureId[]) {
        if (typeof record[id] === "boolean") {
          mergedFeatures[id] = record[id] as boolean;
        }
      }
    }
  }

  return { features: mergedFeatures };
}
