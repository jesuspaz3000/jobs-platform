import { Body, Controller, Get, HttpCode, Post, Put, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  type ChangeEmailInput,
  changeEmailSchema,
  type ForgotPasswordInput,
  forgotPasswordSchema,
  type LoginInput,
  loginSchema,
  type MeResponse,
  type RegisterInput,
  registerSchema,
  type ResetPasswordInput,
  resetPasswordSchema,
} from '@jobs/contracts';
import type { Response } from 'express';
import type { Env } from '../../../config/env.schema.js';
import { CurrentAuth, ReqMeta } from '../../../shared/http/current-auth.decorator.js';
import { Public } from '../../../shared/http/public.decorator.js';
import { AUTH_LIMITS } from '../../../shared/http/rate-limit.js';
import type { AuthContext, RequestMeta } from '../../../shared/http/request-context.js';
import { clearSessionCookie, setSessionCookie } from '../../../shared/http/session-cookie.js';
import { AuthService } from './auth.service.js';
import { PasswordResetService } from './password-reset.service.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwordReset: PasswordResetService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private get secureCookies() {
    return this.config.get('NODE_ENV', { infer: true }) === 'production';
  }

  @Public()
  @Post('register')
  @Throttle({ default: AUTH_LIMITS.register })
  @ApiOperation({ summary: 'Crear una cuenta (celular obligatorio, correo opcional) e iniciar sesión' })
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @ReqMeta() meta: RequestMeta,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MeResponse> {
    const { token, expiresAt, me } = await this.auth.register(body, meta);
    setSessionCookie(res, token, expiresAt, this.secureCookies);
    return me;
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: AUTH_LIMITS.login })
  @ApiOperation({ summary: 'Iniciar sesión con celular o correo y contraseña' })
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @ReqMeta() meta: RequestMeta,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MeResponse> {
    const { token, expiresAt, me } = await this.auth.login(body, meta);
    setSessionCookie(res, token, expiresAt, this.secureCookies);
    return me;
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(204)
  @Throttle({ default: AUTH_LIMITS.forgotPassword })
  @ApiOperation({ summary: 'Enviar al correo de la cuenta un enlace para cambiar la contraseña (responde igual exista o no)' })
  forgotPassword(@Body({ schema: forgotPasswordSchema }) body: ForgotPasswordInput): void {
    this.passwordReset.request(body);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(204)
  @Throttle({ default: AUTH_LIMITS.resetPassword })
  @ApiOperation({ summary: 'Cambiar la contraseña con el enlace recibido; cierra todas las sesiones' })
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPasswordInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.passwordReset.reset(body);
    clearSessionCookie(res, this.secureCookies);
  }

  @Put('email')
  @Throttle({ default: AUTH_LIMITS.changeEmail })
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Agregar o cambiar el correo de la cuenta (pide la contraseña)' })
  changeEmail(
    @CurrentAuth() auth: AuthContext,
    @Body({ schema: changeEmailSchema }) body: ChangeEmailInput,
  ): Promise<MeResponse> {
    return this.auth.changeEmail(auth.user.id, body);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Cerrar la sesión actual' })
  async logout(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.auth.logout(auth);
    clearSessionCookie(res, this.secureCookies);
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Usuario con la sesión iniciada' })
  me(@CurrentAuth() auth: AuthContext): Promise<MeResponse> {
    return this.auth.me(auth.user.id);
  }
}
