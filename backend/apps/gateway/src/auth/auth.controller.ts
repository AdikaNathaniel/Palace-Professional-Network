import {
  Body,
  Controller,
  Get,
  HttpException,
  Inject,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Request } from 'express';
import { AUTH_TCP_PATTERNS, ChangePinDto, LoginDto, RegisterDto } from '@app/shared';
import { BIODATA_SERVICE_CLIENT } from '../clients/backend-client.constants';
import { ChatMediaService } from '../chat/chat-media.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { sendToService } from './send-to-service';

type AuthedRequest = Request & { user?: { sub: string } };

const MAX_PROOF_BYTES = 15 * 1024 * 1024;

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(BIODATA_SERVICE_CLIENT) private readonly client: ClientProxy,
    private readonly media: ChatMediaService,
  ) {}

  /// Multipart: the Register page's fields plus `proof`, the proof of
  /// discipleship classes (a PDF or photo). The request then waits for the
  /// membership admin; no session is returned.
  @Post('register')
  @UseInterceptors(
    FileInterceptor('proof', { storage: memoryStorage(), limits: { fileSize: MAX_PROOF_BYTES } }),
  )
  async register(@Body() dto: RegisterDto, @UploadedFile() proof?: Express.Multer.File) {
    if (!proof) {
      throw new HttpException('Please attach your proof of discipleship classes.', 400);
    }
    if (proof.mimetype !== 'application/pdf' && !proof.mimetype.startsWith('image/')) {
      throw new HttpException('The proof must be a PDF or a photo.', 400);
    }
    const uploaded = await this.media.upload(proof, 'palace-discipleship');
    return sendToService(this.client, AUTH_TCP_PATTERNS.REGISTER, {
      dto,
      discipleshipProof: { url: uploaded.url, name: uploaded.name, mimeType: uploaded.mimeType },
    });
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return sendToService(this.client, AUTH_TCP_PATTERNS.LOGIN, dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: AuthedRequest) {
    return sendToService(this.client, AUTH_TCP_PATTERNS.ME, { phoneNumber: req.user!.sub });
  }

  @Post('change-pin')
  @UseGuards(JwtAuthGuard)
  changePin(@Req() req: AuthedRequest, @Body() dto: ChangePinDto) {
    return sendToService(this.client, AUTH_TCP_PATTERNS.CHANGE_PIN, {
      phoneNumber: req.user!.sub,
      ...dto,
    });
  }
}
