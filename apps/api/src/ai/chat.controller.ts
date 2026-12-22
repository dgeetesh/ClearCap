import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { chatRequestSchema, type ChatRequest } from './chat.schema.js';
import { ChatService } from './chat.service.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(200)
  ask(@Body({ schema: chatRequestSchema }) body: ChatRequest) {
    return this.chatService.ask(body);
  }
}
