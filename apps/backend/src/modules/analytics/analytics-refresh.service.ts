import { AnalyticsService } from "./analytics.service.js";

export class AnalyticsRefreshService {
  constructor(private readonly analytics = new AnalyticsService()) {}

  refreshAll() {
    return this.analytics.refresh();
  }
}
