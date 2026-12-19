import { Body, Controller, Post } from '@nestjs/common';
import { WhatsAppService } from '../../common/service/whatsApp/whatsApp.service.js';

@Controller('whatsapp')
export class WhatsAppController {
  constructor(private readonly whatsAppService: WhatsAppService) { }

  // @Post('send-text')
  // async sendText(@Body() body: { to: string; text: string }) {
  //   const result = await this.whatsAppService.sendText({ to: body.to, text: body.text });
  //   return {
  //     success: true,
  //     messageId: result?.key?.id,
  //   };
  // }
}