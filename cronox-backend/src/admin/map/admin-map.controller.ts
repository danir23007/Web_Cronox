import { Body, Controller, Get, Header, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { AdminMapService } from './admin-map.service';
import { PROVINCES, REGIONS } from './spain-geography';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

export class CorrectTerritoryDto {
  @IsInt() @Min(1) revision:number;
  @IsIn(['identified','foreign','unknownSpain','unresolved']) group:string;
  @IsOptional() @IsIn(PROVINCES.map(p=>p.id)) provinceId?:string;
}

export class MapQuery {
  @IsOptional() @IsIn(['communities', 'provinces']) division?:
    | 'communities'
    | 'provinces';
  @Matches(/^\d{4}-\d{2}-\d{2}$/) from: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) to: string;
  @IsOptional()
  @IsIn([
    ...PROVINCES.map((r) => r.id),
    ...REGIONS.map((r) => `communityOnly:${r.id}`),
    'unknownSpain',
    'foreign',
    'unresolved',
  ])
  region?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000000) page = 1;
}

// Same guards and roles as /admin/finance. No public geography-sales endpoint.
@Controller('admin/map')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminMapController {
  constructor(private readonly map: AdminMapService) {}
  @Patch('orders/:id/territory') correct(@Param('id',ParseIntPipe) id:number,@Body() dto:CorrectTerritoryDto,@CurrentUser('id') actor:number) { return this.map.correctTerritory(id,dto,actor); }
  @Get() @Header('Cache-Control','private, no-store') get(@Query() query: MapQuery) {
    return this.map.getReport(query);
  }
}
