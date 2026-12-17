import type { App, Plugin } from "obsidian";

/**
 * Union of all registered feature IDs.
 * Add a new string literal here when introducing a new customization.
 */
export type FeatureId = "interleaved-sort";

export interface AutoWikiSettings {
  /** Per-feature on/off toggles persisted in Obsidian's data.json. */
  features: Record<FeatureId, boolean>;
}

export interface FeatureContext {
  readonly app: App;
  readonly plugin: Plugin;
  getSettings(): AutoWikiSettings;
  updateSettings(updater: (settings: AutoWikiSettings) => void): Promise<void>;
  isEnabled(id: FeatureId): boolean;
}

/**
 * Contract implemented by every self-contained AutoWiki Obsidian customization.
 *
 * Lifecycle:
 * 1. `registerCommands` (optional) runs once during `Plugin.onload()`.
 *    Gate command availability with `ctx.isEnabled(this.id)` inside `checkCallback`.
 * 2. `enable` attaches patches, DOM listeners, or workspace events.
 * 3. `disable` reverses everything `enable` set up (called on toggle-off and `onunload`).
 */
export interface PluginFeature {
  readonly id: FeatureId;
  readonly name: string;
  readonly description: string;
  readonly defaultEnabled: boolean;
  registerCommands?(ctx: FeatureContext): void;
  enable(ctx: FeatureContext): void | Promise<void>;
  disable(ctx: FeatureContext): void | Promise<void>;
  /** Optional feature-specific settings rendered beneath its toggle in Settings -> AutoWiki. */
  renderSettings?(containerEl: HTMLElement, ctx: FeatureContext): void;
}
