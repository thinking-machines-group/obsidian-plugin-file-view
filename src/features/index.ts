import { InterleavedSortFeature } from "./interleaved-sort";
import type { PluginFeature } from "./types";

/**
 * Central registry of all AutoWiki Obsidian customizations.
 *
 * To add a new customization:
 *   1. Add its literal ID to `FeatureId` in `src/features/types.ts`.
 *   2. Implement `PluginFeature` under `src/features/<feature-name>/index.ts`.
 *   3. Instantiate and return it in `createFeatures()` below.
 */
export function createFeatures(): PluginFeature[] {
  return [new InterleavedSortFeature()];
}
