import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import makeWASocket, {
    DisconnectReason,
    fetchLatestBaileysVersion,
    proto,
    WAMessage,
    WASocket,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { WhatsAppRepository } from '../../repository/whatsapp.repository.js';
import { MongoAuthState } from './useMongoAuthState.js';
import { verifyWhatsAppTemplate } from './whatsApp.templates.js';
import { EmailSubjectEnum } from '../../enum/user.enum.js';

export interface IncomingMessagePayload {
    sender: string;
    text: string;
    rawMessage: proto.IWebMessageInfo;
}

@Injectable()
export class WhatsAppService implements OnModuleInit {
    private readonly logger = new Logger(WhatsAppService.name);
    private readonly sessionId: string = 'default_session';
    private sock: WASocket | null = null;
    public isConnected = false;

    constructor(
        private readonly whatsAppRepository: WhatsAppRepository,
        private readonly mongoAuthState: MongoAuthState
    ) { }

    //  يعمل تلقائياً بمجرد تشغيل الـ Module في NestJS
    async onModuleInit(): Promise<void> {
        await this.connect();
    }

    //  بدء الاتصال بواتساب وتهيئة الـ Socket
    public async connect(): Promise<void> {
        const { state, saveCreds } = await this.mongoAuthState.getAuthState(
            this.sessionId
        );
        const { version } = await fetchLatestBaileysVersion();

        this.sock = makeWASocket({
            version,
            auth: state,
            logger: pino({ level: 'silent' }),
            browser: ['MyApp Service', 'Chrome', '1.0.0'],
            markOnlineOnConnect: false,
            syncFullHistory: false,
        });

        this.registerEvents(saveCreds);

    }

    // ربط الأحداث الخاصة بالجلسة، الاتصال، والرسائل الواردة
    private registerEvents(saveCreds: () => Promise<void>): void {
        if (!this.sock) return;

        this.sock.ev.on('creds.update', saveCreds);

        this.sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr) {
                this.logger.log(
                    `📲 [${this.sessionId}] please scan QrCode from your whatsapp`
                );
                qrcode.generate(qr, { small: true });
            }

            if (connection === 'close') {
                this.isConnected = false;
                const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
                const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

                this.logger.warn(
                    `⚠️ [${this.sessionId}] Connection closed. Reason: ${statusCode}. Reconnecting: ${shouldReconnect}`
                );

                if (shouldReconnect) {
                    await this.connect();
                } else {
                    this.logger.error(
                        `❌ [${this.sessionId}] Logged out. Clearing the session from the database...`
                    );
                    await this.clearSession();
                }
            } else if (connection === 'open') {
                this.isConnected = true;
                this.logger.log(`✅ [${this.sessionId}] Connect to your whatsapp successfully!`);
            }
        });

        this.sock.ev.on('messages.upsert', async (m) => {
            if (m.type !== 'notify') return;

            for (const msg of m.messages) {
                if (msg.key.fromMe || msg.key.remoteJid === 'status@broadcast') continue;

                const sender = msg.key.remoteJid;
                if (!sender) continue;

                const text =
                    msg.message?.conversation ||
                    msg.message?.extendedTextMessage?.text ||
                    '';

                if (text) {
                    await this.handleIncomingMessage({
                        sender,
                        text,
                        rawMessage: msg,
                    });
                }
            }
        });
    }

    // معالجة الرسائل الواردة (يمكنك تعديلها أو ربطها بـ Service أخرى)
    private async handleIncomingMessage(
        payload: IncomingMessagePayload
    ): Promise<void> {
        this.logger.log(`📩 Message from ${payload.sender}: ${payload.text}`);
        // مثال:
        // if (payload.text.trim().toLowerCase() === 'ping') {
        //   await this.sendText(payload.sender, 'pong 🏓');
        // }
    }

    // تنسيق رقم الهاتف إلى صيغة JID الخاصة بواتساب
    private formatJid(phoneNumber: string): string {
        if (
            phoneNumber.includes('@g.us') ||
            phoneNumber.includes('@s.whatsapp.net')
        ) {
            return phoneNumber;
        }
        let cleanNumber = phoneNumber.replace(/\D/g, '');
        if (cleanNumber.startsWith('01') && cleanNumber.length === 11) {
            cleanNumber = `2${cleanNumber}`; // يحوّل 010... إلى 2010...
        }
        return `${cleanNumber}@s.whatsapp.net`;
    }

    //التحقق من حالة الاتصال قبل الإرسال
    private ensureConnected(): WASocket {
        if (!this.sock || !this.isConnected) {
            throw new Error(`واتساب غير متصل حالياً للجلسة: ${this.sessionId}`);
        }
        return this.sock;
    }

    // إرسال رسالة OTP باستخدام الـ Template
    public async sendText({
        to,
        text,
        subject = EmailSubjectEnum.CONFIRM_EMAIL,
    }: {
        to: string;
        text: number;
        subject?: EmailSubjectEnum;
    }): Promise<WAMessage | undefined> {
        const sock = this.ensureConnected();
        const jid = this.formatJid(to);
        const message = verifyWhatsAppTemplate({ text, subject });

        this.logger.log(`>>> Checking connection & JID: ${jid}`);

        // 1. نتأكد إن الرقم موجود على واتساب ونجيب الـ JID الرسمي من السيرفر
        const [result] = (await sock.onWhatsApp(jid)) ?? [];
        if (!result?.exists) {
            throw new Error(`الرقم ${to} غير مسجل على واتساب`);
        }

        this.logger.log(`>>> Verified JID: ${result.jid}. Sending message...`);

        // 2. نضيف Timeout للرسالة (10 ثواني) عشان ما تعلّقش الـ Request أبداً
        const sendPromise = sock.sendMessage(result.jid, { text: message });
        const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('WhatsApp sendMessage timed out after 10s')), 10000)
        );

        const sent = await Promise.race([sendPromise, timeoutPromise]);
        this.logger.log(`>>> WhatsApp message sent! ID: ${sent?.key?.id}`);
        return sent;
    }

    // إرسال صورة (من رابط URL أو Buffer) مع نص اختياري
    public async sendImage(
        to: string,
        imageSource: string | Buffer,
        caption = ''
    ): Promise<WAMessage | undefined> {
        const sock = this.ensureConnected();
        const jid = this.formatJid(to);
        const imagePayload =
            typeof imageSource === 'string' && imageSource.startsWith('http')
                ? { url: imageSource }
                : (imageSource as Buffer);

        return await sock.sendMessage(jid, {
            image: imagePayload,
            caption,
        });
    }

    // حذف بيانات الجلسة من MongoDB عبر الـ Repository
    public async clearSession(): Promise<void> {
        await this.whatsAppRepository.deleteMany({
            filter: { sessionId: this.sessionId },
        });
    }

    // تسجيل الخروج رسمياً وحذف الجلسة
    public async logout(): Promise<void> {
        if (this.sock) {
            await this.sock.logout();
            this.isConnected = false;
            this.sock = null;
        }
        await this.clearSession();
    }
}