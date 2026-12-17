import { App, PluginSettingTab, Setting } from "obsidian";
import type { FeatureContext, FeatureId, PluginFeature } from "./features/types";
import type AutoWikiPlugin from "./main";

export class AutoWikiSettingTab extends PluginSettingTab {
  private readonly plugin: AutoWikiPlugin;

  constructor(app: App, plugin: AutoWikiPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName("Features").setHeading();

    const features: readonly PluginFeature[] = this.plugin.getFeatures();
    const ctx: FeatureContext = this.plugin.getFeatureContext();

    for (const feature of features) {
      const enabled = this.plugin.settings.features[feature.id];

      new Setting(containerEl)
        .setName(feature.name)
        .setDesc(feature.description)
        .addToggle((toggle) =>
          toggle.setValue(enabled).onChange(async (value) => {
            await this.plugin.setFeatureEnabled(feature.id as FeatureId, value);
            if (feature.renderSettings) {
              this.display();
            }
          })
        );

      if (enabled && feature.renderSettings) {
        const subEl = containerEl.createDiv({ cls: "autowiki-feature-settings" });
        feature.renderSettings(subEl, ctx);
      }
    }
  }
}
