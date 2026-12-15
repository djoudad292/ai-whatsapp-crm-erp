import { Controller, Get, Inject, UseGuards } from "@nestjs/common";
import { MetricsService } from "./metrics.service";
import { AuthGuard } from "../auth/auth.guard";

@Controller("api/metrics")
@UseGuards(AuthGuard)
export class MetricsController {
  constructor(@Inject(MetricsService) private readonly metricsService: MetricsService) {}

  @Get()
  async getMetrics() {
    return this.metricsService.getMetrics();
  }
}