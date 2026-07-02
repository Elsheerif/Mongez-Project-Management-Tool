import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiExcludeEndpoint,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  SpaceMemberGuard,
  SpaceRoles,
} from '../spaces/guards/space-member.guard';
import { ConfigService } from '@nestjs/config';
import { TelegramService } from './services/telegram.service';
import { TelegramRepository } from './repositories/telegram.repository';
import { EncryptionService } from '../../shared/services/encryption.service';
import { MessagingCommandExecutor } from '../messaging/commands/messaging-command-executor.service';
import { SetupTelegramDto } from './dto/setup-telegram.dto';
import { RegisterTelegramContactDto } from './dto/register-telegram-contact.dto';
import { LinkByCodeDto } from './dto/link-by-code.dto';

@ApiTags('Telegram')
@Controller('telegram')
export class TelegramController {
  private readonly logger = new Logger(TelegramController.name);

  constructor(
    private readonly service: TelegramService,
    private readonly repo: TelegramRepository,
    private readonly encryption: EncryptionService,
    private readonly executor: MessagingCommandExecutor,
    private readonly config: ConfigService,
  ) {}

  @Post('webhook/:pathId')
  @ApiExcludeEndpoint()
  @HttpCode(HttpStatus.OK)
  async receiveWebhook(
    @Param('pathId') pathId: string,
    @Body() body: any,
    @Req() req: any,
  ) {
    const secret = req.headers['x-telegram-bot-api-secret-token'];
    if (!this.service.verifySecretToken(secret)) {
      throw new UnauthorizedException('Invalid Telegram secret token');
    }
    const account = await this.service.resolveAccountByPathId(pathId);
    if (!account) {
      throw new UnauthorizedException('Unknown Telegram bot');
    }
    this.processUpdate(body, account.spaceId, account.botToken).catch((err) =>
      this.logger.error(`Telegram update processing failed: ${err?.message || err}`),
    );
    return { status: 'ok' };
  }

  private async processUpdate(update: any, spaceId: string, botToken: string): Promise<void> {
    if (spaceId === '__env__') {
      await this.handleEnvBotUpdate(update, botToken);
      return;
    }
    if (update?.callback_query) {
      await this.handleCallback(update.callback_query, spaceId, botToken);
      return;
    }
    if (update?.message?.text) {
      await this.handleMessage(update.message, spaceId, botToken);
    }
  }

  private async handleEnvBotUpdate(update: any, botToken: string): Promise<void> {
    if (!update?.message?.text) return;
    const chatId = String(update.message.chat?.id);
    const text: string = update.message.text.trim();
    const username = update.message.from?.username ? `@${update.message.from.username}` : null;

    if (text.startsWith('/start LINK-')) {
      const code = text.slice('/start LINK-'.length).trim();
      await this.service.storePendingChat(code, chatId, username);
      await this.service.sendMessage(botToken, chatId,
        'Code received! Go back to Mongez and click "I have sent the code" to complete the link.');
      return;
    }

    if (text === '/start') {
      await this.service.sendMessage(botToken, chatId,
        'Welcome to Mongez Bot!\n\nTo link your account:\n1. Open Mongez -> Settings -> Integrations -> Telegram\n2. Click "Link My Telegram"\n3. Copy the code and send it here as:\n   /start LINK-XXXXXX\n\n'
        + this.service.getBotHelpText());
      return;
    }

    const allSpaces = await this.repo.findAllActiveAccountSpaces();
    const spaceIds = allSpaces.length > 0 ? allSpaces.map((a) => a.spaceId) : await this.repo.findAllSpaceIds();
    if (!spaceIds.length) return;

    for (const sid of spaceIds) {
      const contact = await this.repo.findContactByChat(chatId, sid);
      if (contact) {
        await this.handleLinkedMessage(text, chatId, contact.userId, sid, botToken, username);
        return;
      }
    }

    await this.service.sendMessage(botToken, chatId,
      'Your Telegram is not linked to any Mongez account. Open Mongez -> Settings -> Integrations -> Telegram, then click "Link My Telegram" to connect.');
  }

  private async handleMessage(message: any, spaceId: string, botToken: string): Promise<void> {
    const chatId = String(message.chat?.id);
    if (!chatId) return;
    const username = message.from?.username ? `@${message.from.username}` : null;
    const text: string = (message.text || '').trim();

    if (text.startsWith('/start LINK-')) {
      const code = text.slice('/start LINK-'.length).trim();
      await this.service.storePendingChat(code, chatId, username);
      await this.service.sendMessage(botToken, chatId,
        'Code received! Go back to Mongez and click "I have sent the code" to complete the link.');
      return;
    }

    if (text === '/start') {
      const contact = await this.repo.findContactByChat(chatId, spaceId);
      if (contact) {
        await this.service.sendMessage(botToken, chatId,
          `Welcome back! You are already linked to Mongez.\n\n${this.service.getBotHelpText()}`);
      } else {
        await this.service.sendMessage(botToken, chatId,
          `Welcome to Mongez Bot!\n\nTo link your account:\n1. Open Mongez -> Settings -> Integrations -> Telegram\n2. Click "Link My Telegram"\n3. Send: /start LINK-XXXXXX\n\n${this.service.getBotHelpText()}`);
      }
      return;
    }

    const contact = await this.repo.findContactByChat(chatId, spaceId);
    if (!contact) {
      await this.repo.createMessage({ spaceId, direction: 'INBOUND', chatId, content: text,
        tgMessageId: message.message_id, status: 'READ', metadata: { username } });
      await this.service.sendMessage(botToken, chatId,
        'Your Telegram is not linked. Open Mongez -> Settings -> Integrations -> Telegram and click "Link My Telegram".');
      return;
    }
    await this.handleLinkedMessage(text, chatId, contact.userId, spaceId, botToken, username);
  }

  private async handleLinkedMessage(
    text: string, chatId: string, userId: string, spaceId: string, botToken: string, username: string | null,
  ): Promise<void> {
    if (text === '/help') {
      await this.service.sendMessage(botToken, chatId, this.service.getBotHelpText());
      return;
    }
    if (text === '/status') {
      const handle = username ? ` as ${username}` : '';
      await this.service.sendMessage(botToken, chatId,
        `Your Telegram is linked to Mongez${handle}. You will receive notifications here. Use /ai <question> to chat with the AI assistant.`);
      return;
    }
    if (text === '/unlink') {
      const contact = await this.repo.findContactByChat(chatId, spaceId);
      if (contact) {
        await this.repo.upsertContact(contact.userId, spaceId, { chatId, username, optedIn: false });
      }
      await this.service.sendMessage(botToken, chatId,
        'Your Telegram has been unlinked from Mongez. Send /start to link again anytime.');
      return;
    }
    if (text.toLowerCase().startsWith('/ai ') || text.toLowerCase().startsWith('/ai@')) {
      const query = text.replace(/^\/ai[@\w]* ?/i, '').trim();
      if (!query) {
        await this.service.sendMessage(botToken, chatId,
          'Please provide a question after /ai\n\nExample: /ai what tasks are due today?');
        return;
      }
      await this.repo.createMessage({ spaceId, direction: 'INBOUND', chatId, content: text,
        status: 'READ', metadata: { userId, username, type: 'ai' } });
      const { reply } = await this.executor.handleInbound({ channel: 'TELEGRAM', spaceId, userId, text: query });
      if (reply) await this.service.sendMessage(botToken, chatId, reply);
      return;
    }
    await this.repo.createMessage({ spaceId, direction: 'INBOUND', chatId, content: text,
      status: 'READ', metadata: { userId, username } });
    await this.service.sendMessage(botToken, chatId,
      'Use /ai <question> to chat with the AI assistant. Type /help for all available commands.');
  }

  private async handleCallback(callbackQuery: any, spaceId: string, botToken: string): Promise<void> {
    const cqId = callbackQuery.id;
    const chatId = String(callbackQuery.message?.chat?.id);
    const data = callbackQuery.data;
    const contact = chatId ? await this.repo.findContactByChat(chatId, spaceId) : null;
    if (!contact) {
      await this.service.answerCallbackQuery(botToken, cqId, 'Not linked');
      return;
    }
    const result = await this.executor.handleInbound({
      channel: 'TELEGRAM', spaceId, userId: contact.userId, text: '', callbackPayload: data,
    });
    await this.service.answerCallbackQuery(botToken, cqId, result.callbackAnswer || result.reply);
    if (result.reply && chatId) {
      await this.service.sendMessage(botToken, chatId, result.reply);
    }
  }

  @Post('spaces/:spaceId/setup')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @SpaceRoles('OWNER', 'ADMIN')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Register Telegram bot credentials for the space' })
  async setup(@Param('spaceId') spaceId: string, @Body() dto: SetupTelegramDto) {
    const encryptedToken = dto.botToken ? this.encryption.encrypt(dto.botToken) : undefined;
    const account = await this.repo.upsertAccount(spaceId, {
      ...(encryptedToken !== undefined ? { botToken: encryptedToken } : {}),
      ...(dto.botUsername !== undefined ? { botUsername: dto.botUsername } : {}),
      isActive: dto.isActive ?? true,
    });
    return { spaceId, botUsername: account.botUsername, isActive: account.isActive };
  }

  @Get('spaces/:spaceId/status')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Telegram integration status for the space + current user' })
  async status(@Param('spaceId') spaceId: string, @Req() req: any) {
    const resolved = await this.service.resolveAccount(spaceId);
    const contact = await this.repo.findContact(req.user.userId, spaceId);
    return {
      configured: !!resolved,
      isActive: !!resolved,
      botUsername: resolved?.botUsername ?? null,
      source: resolved?.source ?? null,
      contact: contact
        ? { chatId: contact.chatId, username: contact.username, optedIn: contact.optedIn, isVerified: contact.isVerified }
        : null,
    };
  }

  @Get('spaces/:spaceId/link-code')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Generate a short-lived link code for the current user to send to the bot' })
  async getLinkCode(@Param('spaceId') spaceId: string, @Req() req: any) {
    const resolved = await this.service.resolveAccount(spaceId);
    if (!resolved) {
      throw new BadRequestException('Telegram bot is not configured for this space. Ask your admin to set it up.');
    }
    const code = await this.service.generateLinkCode(req.user.userId, spaceId);
    return { code, displayCode: `LINK-${code}`, botUsername: resolved.botUsername, expiresInSecs: 600 };
  }

  @Post('spaces/:spaceId/contact/verify')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Verify link code and link the current user Telegram contact' })
  async verifyLinkCode(@Param('spaceId') spaceId: string, @Req() req: any, @Body() dto: LinkByCodeDto) {
    const linked = await this.service.validateAndLink(dto.code);
    if (!linked) {
      throw new BadRequestException('Invalid or expired link code. Please generate a new code in Mongez and try again.');
    }
    if (linked.userId !== req.user.userId) {
      throw new BadRequestException('This link code belongs to a different user.');
    }
    const contact = await this.repo.upsertContact(linked.userId, spaceId, {
      chatId: linked.chatId, username: linked.username, isVerified: true, optedIn: true,
    });
    const account = await this.service.resolveAccount(spaceId);
    if (account) {
      await this.service.sendMessage(account.botToken, linked.chatId,
        'You are now linked to Mongez! You will receive notifications here. Use /ai <question> to chat with the AI assistant. Type /help for all commands.');
    }
    return { contactId: contact.id, chatId: contact.chatId, username: contact.username };
  }

  @Post('spaces/:spaceId/contact')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Manually register the current user Telegram contact (fallback)' })
  async registerContact(@Param('spaceId') spaceId: string, @Req() req: any, @Body() dto: RegisterTelegramContactDto) {
    const contact = await this.repo.upsertContact(req.user.userId, spaceId, {
      chatId: dto.chatId, username: dto.username, isVerified: true, optedIn: true,
    });
    return { contactId: contact.id, chatId: contact.chatId };
  }

  @Post('spaces/:spaceId/contact/opt-out')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Disable Telegram notifications for the current user' })
  async optOut(@Param('spaceId') spaceId: string, @Req() req: any) {
    const contact = await this.repo.findContact(req.user.userId, spaceId);
    if (!contact) throw new NotFoundException('No Telegram contact found for this user');
    const updated = await this.repo.upsertContact(req.user.userId, spaceId, {
      chatId: contact.chatId, username: contact.username, optedIn: false,
    });
    return { optedIn: updated.optedIn };
  }

  @Get('spaces/:spaceId/unlinked-chats')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Retrieve recent inbound chats not yet linked to any user contact' })
  async getUnlinkedChats(@Param('spaceId') spaceId: string) {
    const chats = await this.repo.findUnlinkedInboundChats(spaceId);
    return { data: chats };
  }

  @Post('spaces/:spaceId/webhook/register')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @SpaceRoles('OWNER', 'ADMIN')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: "Configure the bot's Telegram webhook" })
  async registerWebhook(@Param('spaceId') spaceId: string) {
    const account = await this.service.resolveAccount(spaceId);
    if (!account || !account.webhookPathId) {
      throw new BadRequestException('Telegram bot is not configured for this space.');
    }
    const base = this.config.get<string>('telegram.webhookPublicUrl') || '';
    if (!base) {
      throw new BadRequestException('TELEGRAM_WEBHOOK_PUBLIC_URL is not set.');
    }
    const url = `${base.replace(/\/$/,'')}/api/v1/telegram/webhook/${account.webhookPathId}`;
    const secret = this.config.get<string>('telegram.webhookSecretToken') || undefined;
    const result = await this.service.setWebhook(account.botToken, url, secret);
    return { webhookUrl: url, ok: result.ok, raw: result.raw };
  }
}
