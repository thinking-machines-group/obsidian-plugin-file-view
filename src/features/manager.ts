import type { AutoWikiSettings, FeatureContext, FeatureId, PluginFeature } from "./types";

const LOG = "[autowiki]";
const BODY_CLASS_PREFIX = "autowiki-feature-";

function setBodyFeatureClass(id: FeatureId, active: boolean): void {
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.toggle(`${BODY_CLASS_PREFIX}${id}`, active);
  }
}

export class FeatureManager {
  private readonly features: readonly PluginFeature[];
  private readonly byId: Map<FeatureId, PluginFeature>;
  private readonly active = new Set<FeatureId>();
  private readonly context: FeatureContext;

  constructor(features: readonly PluginFeature[], context: FeatureContext) {
    this.features = features;
    this.byId = new Map();
    for (const feature of features) {
      if (this.byId.has(feature.id)) {
        throw new Error(`${LOG} Duplicate feature id: ${feature.id}`);
      }
      this.byId.set(feature.id, feature);
    }
    this.context = context;
  }

  getFeatures(): readonly PluginFeature[] {
    return this.features;
  }

  isEnabled(id: FeatureId): boolean {
    return this.active.has(id);
  }

  registerAllCommands(): void {
    for (const feature of this.features) {
      try {
        feature.registerCommands?.(this.context);
      } catch (err) {
        console.error(LOG, `feature "${feature.id}" failed to register commands`, err);
      }
    }
  }

  async syncAll(settings: AutoWikiSettings): Promise<void> {
    for (const feature of this.features) {
      const shouldEnable = Boolean(settings.features[feature.id]);
      await this.setEnabled(feature.id, shouldEnable);
    }
  }

  async setEnabled(id: FeatureId, enabled: boolean): Promise<void> {
    const feature = this.byId.get(id);
    if (!feature) {
      console.warn(LOG, `unknown feature id: ${id}`);
      return;
    }

    const currentlyActive = this.active.has(id);
    if (enabled === currentlyActive) return;

    if (enabled) {
      try {
        this.active.add(id);
        setBodyFeatureClass(id, true);
        await feature.enable(this.context);
      } catch (err) {
        this.active.delete(id);
        setBodyFeatureClass(id, false);
        console.error(LOG, `feature "${id}" failed to enable`, err);
      }
    } else {
      try {
        await feature.disable(this.context);
      } catch (err) {
        console.error(LOG, `feature "${id}" failed to disable`, err);
      } finally {
        this.active.delete(id);
        setBodyFeatureClass(id, false);
      }
    }
  }

  async disableAll(): Promise<void> {
    for (let i = this.features.length - 1; i >= 0; i--) {
      const feature = this.features[i];
      if (this.active.has(feature.id)) {
        await this.setEnabled(feature.id, false);
      }
    }
  }
}
