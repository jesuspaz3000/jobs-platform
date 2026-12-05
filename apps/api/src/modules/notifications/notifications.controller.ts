import { Controller, Get, Header, HttpCode, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { NotificationListResponse, NotificationUnreadResponse } from '@jobs/contracts';
import { CurrentAuth } from '../../shared/http/current-auth.decorator.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { NotificationsService } from './notifications.service.js';

// La campana: mis notificaciones, cuántas sin leer y marcarlas como leídas.
@ApiTags('notifications')
@ApiCookieAuth()
@Controller('me/notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Mis notificaciones (las más recientes) y cuántas sin leer' })
  list(@CurrentAuth() auth: AuthContext): Promise<NotificationListResponse> {
    return this.notifications.list(auth.user.id);
  }

  @Get('unread')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Cuántas sin leer (el número de la campana)' })
  unread(@CurrentAuth() auth: AuthContext): Promise<NotificationUnreadResponse> {
    return this.notifications.unread(auth.user.id);
  }

  @Post('read')
  @HttpCode(204)
  @ApiOperation({ summary: 'Marcar todas como leídas' })
  markAllRead(@CurrentAuth() auth: AuthContext): Promise<void> {
    return this.notifications.markAllRead(auth.user.id);
  }
}
