import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { IUser } from "../../common/interface/user.interface.js";
import { ConfirmEmailDto, LoginDto, ResendOTPDto, SignupDto } from "./dto/authentication.dto.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { EmailSubjectEnum, LogoutEnum, providerEnum } from "../../common/enum/user.enum.js";
import { SecurityService } from "../../common/service/security.service.js";
import { ICustomJwtPayload, TokenSecurityService } from "../../common/service/token.service.js";
import { NotificationService } from "../../common/service/notification.service.js";
import { CacheService } from "../../common/service/cache.service.js";
import { HUser } from "../../common/model/user.model.js";
import { UserEmailKey, UserEmailTrailsKey } from "../../common/service/email/email.service.js";
import { createOTP } from "../../common/service/email/otp.js";
import { emailEvent } from "../../common/service/email/email.event.js";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from 'google-auth-library'
import { WhatsAppService } from "../../common/service/whatsApp/whatsApp.service.js";

@Injectable()
export class AuthenticationService {
    private ACCESS_TOKEN_EXPIRES_IN: number;
    private WEB_CLIENT_IDS: string[];
    private client: OAuth2Client
    private OtpCode: number
    constructor(
        private readonly UserRepository: UserRepository,
        private readonly SecurityService: SecurityService,
        private readonly token: TokenSecurityService,
        private readonly notificationService: NotificationService,
        private readonly cacheService: CacheService,
        private readonly configService: ConfigService,
        private readonly whatsAppService: WhatsAppService,
    ) {
        this.ACCESS_TOKEN_EXPIRES_IN = parseInt(this.configService.get<string>("ACCESS_TOKEN_EXPIRES_IN") || "900");
        this.WEB_CLIENT_IDS = (this.configService.get<string>("WEB_CLIENT_IDS") || "").split(",");
        this.client = new OAuth2Client();
        this.OtpCode = createOTP()
    }


    // send email otp function
    async sendEmailOtp({
        account,
        subject,
        expiresIn = 120,
        maxTrails = 3,
        blockInSeconds = 300,
    }: {
        account: IUser;
        subject: EmailSubjectEnum;
        expiresIn?: number;
        maxTrails?: number;
        blockInSeconds?: number;
    }): Promise<void> {

        const email = account.email as string;
        const existOtpTtl = await this.cacheService.ttl({ key: UserEmailKey({ email, subject }) });

        if (existOtpTtl > 0) {
            throw new BadRequestException(
                `Sorry we cannot create new otp while existing one still try again later after ${existOtpTtl}s`,
            );
        }

        const oldTrails = (await this.cacheService.get({ key: UserEmailTrailsKey({ email, subject }) })) ?? 0;

        if (oldTrails >= maxTrails) {
            throw new BadRequestException("Max otp trails has been reached");
        }

        await this.cacheService.set({
            key: UserEmailKey({ email, subject }),
            value: await this.SecurityService.hashed({ plainText: this.OtpCode.toString() }),
            ttl: expiresIn,
        });

        const currentTrails = await this.cacheService.incrementBy({
            key: UserEmailTrailsKey({ email, subject }),
            count: 1,
        });

        if (currentTrails == 3) {
            await this.cacheService.expire({ key: UserEmailTrailsKey({ email, subject }), ttl: blockInSeconds });
        }

        emailEvent.emit("sendEmail", {
            recipients: { to: email },
            subject,
            data: { code: this.OtpCode, userName: account.userName as string },
        });
        return;
    }

    // send whatsapp otp function
    async sendWhatsAppOtp({
        phone,
        subject,
        expiresIn = 120,
        maxTrails = 3,
        blockInSeconds = 300,
    }: {
        phone: string;
        subject: EmailSubjectEnum;
        expiresIn?: number;
        maxTrails?: number;
        blockInSeconds?: number;
    }): Promise<void> {

        const existOtpTtl = await this.cacheService.ttl({ key: UserEmailKey({ email: phone, subject }) });

        if (existOtpTtl > 0) {
            throw new BadRequestException(
                `Sorry we cannot create new otp while existing one still try again later after ${existOtpTtl}s`,
            );
        }

        const oldTrails = (await this.cacheService.get({ key: UserEmailTrailsKey({ email: phone, subject }) })) ?? 0;

        if (oldTrails >= maxTrails) {
            throw new BadRequestException("Max otp trails has been reached");
        }


        await this.cacheService.set({
            key: UserEmailKey({ email: phone, subject }),
            value: await this.SecurityService.hashed({ plainText: this.OtpCode.toString() }),
            ttl: expiresIn,
        });

        const currentTrails = await this.cacheService.incrementBy({
            key: UserEmailTrailsKey({ email: phone, subject }),
            count: 1,
        });

        if (currentTrails == 3) {
            await this.cacheService.expire({ key: UserEmailTrailsKey({ email: phone, subject }), ttl: blockInSeconds });
        }

        await this.whatsAppService.sendText({ to: phone, subject: EmailSubjectEnum.CONFIRM_EMAIL, text: this.OtpCode });

        return;
    }

    // verify Google account function
    async verifyGoogleAccount(idToken: string): Promise<ICustomJwtPayload | undefined> {
        const ticket = await this.client.verifyIdToken({
            idToken,
            audience: this.WEB_CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        return payload;
    }

    // signup function
    async signup(inputs: SignupDto, issuer?: string): Promise<{ message: string }> {
        const { email, password, confirmPassword, userName, phone, provider } = inputs;

        const userExists = await this.UserRepository.findOne({
            filter: { email },
        });
        if (userExists) {
            throw new ConflictException("User already exists");
        }

        const account = await this.UserRepository.create({
            data: {
                email,
                password,
                userName,
                phone,
                provider,
            },
        });

        // const { access_token, refresh_token } = await createLoginCredentials(account[0], issuer);

        // Send confirm email with otp
        await this.sendEmailOtp({ account, subject: EmailSubjectEnum.CONFIRM_EMAIL });

        // Send whatsapp message if phone number in exists
        if (phone) {
            this.sendWhatsAppOtp({
                phone, // <-- الرقم الأصلي من SignupDto قبل التشفير
                subject: EmailSubjectEnum.CONFIRM_EMAIL,
            }).catch((err) => console.error('WhatsApp OTP failed:', err));
        }

        // return { access_token, refresh_token };
        return { message: "Account created successfully. Please check your email for confirmation." };
    }

    // resend email otp function
    async resendEmail(inputs: ResendOTPDto): Promise<void> {
        const { email } = inputs;

        console.log({ email });

        const account = await this.UserRepository.findOne({
            filter: { email, provider: providerEnum.SYSTEM, confirmEmail: { $exists: false } },
        });

        if (!account) {
            throw new NotFoundException("Invalid email");
        }

        // Send confirm email with otp
        await this.sendEmailOtp({ account, subject: EmailSubjectEnum.CONFIRM_EMAIL });

        // Send whatsapp message if phone number in exists
        const phoneNumber = account?.phone
        const phone = await this.SecurityService.decryption(phoneNumber!)
        if (phone) {
            this.sendWhatsAppOtp({
                phone, // <-- الرقم الأصلي من SignupDto قبل التشفير
                subject: EmailSubjectEnum.CONFIRM_EMAIL,
            }).catch((err) => console.error('WhatsApp OTP failed:', err));
        }

        return;
    }

    // confirm email function
    async confirmEmail(inputs: ConfirmEmailDto): Promise<void> {
        const { email, otp } = inputs;
        console.log({ email, otp });

        const account = await this.UserRepository.findOne({
            filter: { email, provider: providerEnum.SYSTEM, confirmEmail: { $exists: false } },
        });

        if (!account) {
            throw new NotFoundException("Invalid email");
        }

        const userKey = UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL });

        const hashOtp = await this.cacheService.get({ key: userKey });
        if (!hashOtp || !(await this.SecurityService.compared({ ciperText: hashOtp, plainText: otp.toString() }))) {
            throw new ConflictException("Invalid otp");
        }
        account.confirmEmail = new Date();
        await account.save();
        await this.cacheService.del({ key: await this.cacheService.keys({ prefix: userKey }) });
        return;
    }

    // login function
    async login(inputs: LoginDto, issuer: string): Promise<{ access_token: string; refresh_token: string }> {
        const { email, password, FCM } = inputs;

        const user = (await this.UserRepository.findOne({
            filter: { email, provider: providerEnum.SYSTEM, confirmEmail: { $exists: true } },
        })) as IUser;

        if (!user) {
            throw new NotFoundException("Invalid credentials");
        }

        const cipherPassword = user.password;

        const match = await this.SecurityService.compared({
            ciperText: cipherPassword,
            plainText: password,
        });

        if (!match) {
            throw new NotFoundException("Invalid credentials");
        }

        const { access_token, refresh_token } = await this.token.createLoginCredentials(
            user as IUser & { _id: string },
            issuer,
        );

        const userId = user._id!.toString();

        // 1. نجيب التوكنز القديمة المسجلة للمستخدم (عشان ننبه أجهزته التانية لو فيه دخول جديد)
        const oldTokens = await this.notificationService.getFCMs({ userId });

        if (oldTokens && oldTokens.length > 0) {
            await this.notificationService.sendNotifications({
                tokens: oldTokens,
                notification: {
                    title: "New Login Session",
                    body: "A new login to your account was detected.",
                },
            });
        }

        // 2. نضيف توكن الجهاز الحالي في Redis عشان يستقبل الإشعارات الجاية
        if (FCM) {
            await this.notificationService.addFCM({ userId, FCMToken: FCM });
        }

        return { access_token, refresh_token };
    }

    // rotate token function
    async rotateToken(payload: any, user: IUser): Promise<{ access_token: string; refresh_token: string }> {
        const accessExpiresIn = (payload.iat + this.ACCESS_TOKEN_EXPIRES_IN) * 1000;
        const currentTime = Date.now() + 5 * 60000;

        if (currentTime < accessExpiresIn) {
            throw new ConflictException(
                "Sorry we cannot create new login credentials while current access token still within valid time range",
            );
        }

        const { access_token, refresh_token } = await this.token.createLoginCredentials(user as IUser & { _id: string });
        await this.token.createRevokeToken({ payload });
        return { access_token, refresh_token };
    }

    // signup with Gmail function
    async siginUpWithGmail({ idToken }: { idToken: string }, issuer?: string) {
        const { name, email, picture, email_verified }: any = await this.verifyGoogleAccount(idToken);

        if (!email_verified) {
            throw new BadRequestException("Email not verified");
        }

        const existAccount: IUser | null = await this.UserRepository.findOne({ filter: { email } });

        if (existAccount) {
            if (existAccount.provider != providerEnum.GOOGLE) {
                throw new ConflictException("Invalid account provider");
            }
            return {
                status: 200,
                data: await this.token.createLoginCredentials(existAccount as IUser & { _id: string }, issuer),
            };
        }

        const user: IUser | null = await this.UserRepository.createOne({
            data: {
                userName: name,
                email,
                confirmEmail: new Date(),
                provider: providerEnum.GOOGLE,
                image: picture,
            },
        });

        return {
            status: 201,
            data: await this.token.createLoginCredentials(user as IUser & { _id: string }, issuer),
        };
    }

    // logout function
    async logout(payload: ICustomJwtPayload, user: HUser, inputs: { action: number; FCM?: string }): Promise<void> {
        const { action, FCM } = inputs;
        const userId = user._id.toString();

        switch (action) {
            case LogoutEnum.ALL:
                user.changeCredentialsTime = new Date();
                await user.save();

                const keysCount = await this.cacheService.keys({
                    prefix: this.token.userBaseRevokeTokenKey({ userId: payload.sub! }),
                });

                if (keysCount && keysCount.length > 0) {
                    await this.cacheService.del({ key: keysCount });
                }

                // مسح كل توكنز الـ FCM الخاصة بالمستخدم من Redis لأنه خرج من كل الأجهزة
                await this.notificationService.removeFCMUser({ userId });

                break;

            default:
                await this.token.createRevokeToken({ payload });

                // مسح توكن الجهاز الحالي فقط لو مبعوت في الريكويست
                if (FCM) {
                    await this.notificationService.removeFCM({ userId, FCMToken: FCM });
                }

                break;
        }

        return;
    }

    // forget password
    async requestForgetPasswordCode(inputs: { email: string }): Promise<void> {
        const { email } = inputs;

        const account = await this.UserRepository.findOne({
            filter: { email, provider: providerEnum.SYSTEM, confirmEmail: { $exists: true } },
        });

        if (!account) {
            throw new NotFoundException("Invalid credentials");
        }

        await this.sendEmailOtp({ account, subject: EmailSubjectEnum.FORGET_PASSWORD });

        // Send whatsapp message if phone number in exists
        const phoneNumber = account?.phone
        const phone = await this.SecurityService.decryption(phoneNumber!)
        if (phone) {
            this.sendWhatsAppOtp({
                phone, // <-- الرقم الأصلي من SignupDto قبل التشفير
                subject: EmailSubjectEnum.CONFIRM_EMAIL,
            }).catch((err) => console.error('WhatsApp OTP failed:', err));
        }

        return;
    }

    // verify forgot password
    async verifyForgotPasswordCode({ email, otp }: { email: string; otp: string }): Promise<HUser> {
        const account = await this.UserRepository.findOne({
            filter: { email, provider: providerEnum.SYSTEM, confirmEmail: { $exists: true } },
        });

        if (!account) {
            throw new NotFoundException("Invalid email");
        }

        const userKey = UserEmailKey({ email, subject: EmailSubjectEnum.FORGET_PASSWORD });

        const hashOtp = await this.cacheService.get({ key: userKey });
        if (!hashOtp || !(await this.SecurityService.compared({ ciperText: hashOtp, plainText: otp.toString() }))) {
            throw new ConflictException("Invalid otp");
        }
        account.confirmEmail = new Date();
        await account.save();
        await this.cacheService.del({ key: await this.cacheService.keys({ prefix: userKey }) });
        return account;
    }

    // reset forgot password
    async resetPasswordCode(inputs: { email: string; otp: string; password: string }): Promise<IUser> {
        const { email, otp, password } = inputs;
        const account = await this.verifyForgotPasswordCode({ email, otp });

        account.password = await this.SecurityService.hashed({ plainText: password });
        account.changeCredentialsTime = new Date();
        await account.save();

        const result = await Promise.all([
            this.cacheService.keys({ prefix: UserEmailKey({ email, subject: EmailSubjectEnum.FORGET_PASSWORD }) }),
            this.cacheService.keys({ prefix: this.token.userBaseRevokeTokenKey({ userId: account._id.toString() }) }),
        ]);

        const keysToDelete = [...(result[0] || []), ...(result[1] || [])];

        if (keysToDelete.length > 0) {
            await this.cacheService.del({ key: keysToDelete });
        }
        return account;
    }

}