import { Module } from "@nestjs/common";
import { AuthenticationController } from "./authentication.controller.js";
import { AuthenticationService } from "./authentication.service.js";
import { UserModel } from "../../common/model/user.model.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { SecurityService } from "../../common/service/security.service.js";
import { SecurityModule } from "../../common/module/security.module.js";

@Module({
    imports: [UserModel, SecurityModule],
    controllers: [AuthenticationController],
    providers: [AuthenticationService, UserRepository],
    exports: [AuthenticationService],
})

export class AuthenticationModule { }