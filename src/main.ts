import { Plugin } from "obsidian";
import { createFeatures } from "./features";
import { FeatureManager } from "./features/manager";
import type { AutoWikiSettings, FeatureContext, FeatureId, PluginFeature } from "./features/types";
import { buildDefaultSettings, mergeSettings } from "./settings-data";
import { AutoWikiSettingTab } from "./settings-tab";

export default class AutoWikiPlugin extends Plugin {
  settings!: AutoWikiSettings;

  private manager!: FeatureManager;
  private featureContext!: FeatureContext;

  async onload(): Promise<void> {
    const features = createFeatures();
    const defaults = buildDefaultSettings(features);
    this.settings = mergeSettings(defaults, await this.loadData());

    this.featureContext = {
      app: this.app,
      plugin: this,
      getSettings: () => this.settings,
      updateSettings: async (updater) => {
        updater(this.settings);
        await this.saveData(this.settings);
      },
      isEnabled: (id) => this.manager.isEnabled(id),
    };

    this.manager = new FeatureManager(features, this.featureContext);
    this.manager.registerAllCommands();
    this.addSettingTab(new AutoWikiSettingTab(this.app, this));

    await this.manager.syncAll(this.settings);
  }

  onunload(): void {
    void this.manager?.disableAll();
  }

  getFeatures(): readonly PluginFeature[] {
    return this.manager.getFeatures();
  }

  getFeatureContext(): FeatureContext {
    return this.featureContext;
  }

  async setFeatureEnabled(id: FeatureId, enabled: boolean): Promise<void> {
    this.settings.features[id] = enabled;
    await this.saveData(this.settings);
    await this.manager.setEnabled(id, enabled);
  }
}
