import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import type { StatsService } from '../services/stats.service';

export class MetaController {
  constructor(private readonly stats: StatsService) {}

  health = asyncHandler(async (_req: Request, res: Response) => {
    res.json(await this.stats.health());
  });

  summary = asyncHandler(async (_req: Request, res: Response) => {
    res.json(await this.stats.summary());
  });
}
