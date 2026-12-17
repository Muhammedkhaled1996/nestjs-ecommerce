import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { IUser } from "../../common/interface/user.interface.js";
import { LoginDto, SignupDto } from "./dto/authentication.dto.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { providerEnum } from "../../common/enum/user.enum.js";
import { SecurityService } from "../../common/service/security.service.js";

@Injectable()
export class AuthenticationService {
    constructor(
        private readonly UserRepository: UserRepository,
        private readonly SecurityService: SecurityService
    ) { }

    // login function
    async login({ email, password }: LoginDto):
        // Promise<{ access_token: string; refresh_token: string }>
        Promise<IUser> {

        const user = (await this.UserRepository.findOne({
            filter: {
                email, provider: providerEnum.SYSTEM,
                // confirmEmail: { $exists: true }
            },
        }));



        if (!user) {
            throw new NotFoundException("Invalid credentials");
        }

        const cipherPassword = user.password;

        const match = await this.SecurityService.compared({ ciperText: cipherPassword, plainText: password });

        if (!match) {
            throw new NotFoundException("Invalid credentials");
        }

        // const { access_token, refresh_token } = await this.token.createLoginCredentials(
        //     user as IUser & { _id: string },
        //     issuer,
        // );

        // const userId = user._id!.toString();

        // // 1. نجيب التوكنز القديمة المسجلة للمستخدم (عشان ننبه أجهزته التانية لو فيه دخول جديد)
        // const oldTokens = await this.notificationService.getFCMs({ userId });

        // if (oldTokens && oldTokens.length > 0) {
        //     await this.notificationService.sendNotifications({
        //         tokens: oldTokens,
        //         notification: {
        //             title: "New Login Session",
        //             body: "A new login to your account was detected.",
        //         },
        //     });
        // }

        // // 2. نضيف توكن الجهاز الحالي في Redis عشان يستقبل الإشعارات الجاية
        // if (FCM) {
        //     await this.notificationService.addFCM({ userId, FCMToken: FCM });
        // }

        // return { access_token, refresh_token };
        return user.toJSON();
    }

    // signup function
    async signup({ email, password, userName, phone }: SignupDto, issuer?: string): Promise<{ message: string }> {

        const userExists = await this.UserRepository.findOne({
            filter: { email },
        });
        if (userExists) {
            throw new ConflictException("User already exists");
        }

        const account = await this.UserRepository.create({
            data: {
                email,
                userName,
                password,
                phone,
            },
        });

        // const { access_token, refresh_token } = await createLoginCredentials(account[0], issuer);

        // Send confirm email with otp
        // await this.sendEmailOtp({ account, subject: EmailSubjectEnum.CONFIRM_EMAIL });

        // return { access_token, refresh_token };
        return { message: "Account created successfully. Please check your email for confirmation." };
    }
}