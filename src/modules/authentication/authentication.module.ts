import { Module } from "@nestjs/common";
import { AuthenticationController } from "./authentication.controller.js";
import { AuthenticationService } from "./authentication.service.js";
import { UserModel } from "../../common/model/user.model.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { SecurityService } from "../../common/service/security.service.js";
import { SecurityModule } from "../../common/module/security.module.js";
import { TokenSecurityService } from "../../common/service/token.service.js";
import { NotificationService } from "../../common/service/notification.service.js";
import { CacheService } from "../../common/service/cache.service.js";
import { ConfigService } from "@nestjs/config";
import { NotificationModel } from "../../common/model/notification.model.js";
import { NotificationRepository } from "../../common/repository/notification.repository.js";
import { RateLimiterService } from "../../common/utils/limiter.js";
import { WhatsAppModule } from "../whatsapp/whatsapp.module.js";

@Module({
    imports: [UserModel, SecurityModule, NotificationModel, WhatsAppModule],
    controllers: [AuthenticationController],
    providers: [
        AuthenticationService,
        UserRepository,
        NotificationRepository,
        SecurityService,
        TokenSecurityService,
        NotificationService,
        CacheService,
        ConfigService,
        RateLimiterService,
    ],
    exports: [AuthenticationService],
})

export class AuthenticationModule { }