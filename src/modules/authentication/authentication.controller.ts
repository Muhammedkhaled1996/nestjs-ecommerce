import { Body, Controller, Post, StandardSchemaValidationPipe, UsePipes } from "@nestjs/common";
import { AuthenticationService } from "./authentication.service.js";
import { CValidationPipe } from "../../common/pipe/custom.validation.pipe.js";

import * as validators from './authentication.validation.js'
import type { LoginDto } from "./dto/authentication.dto.js";

@Controller("auth/")
export class AuthenticationController {
    constructor(private readonly authenticationService: AuthenticationService) { }

    @Post("login")
    @UsePipes(StandardSchemaValidationPipe)
    async login(
        @Body({ schema: validators.login }) { email, password, FCM }: LoginDto,
        // @Body(new CValidationPipe(validators.login)) body: number,
        // @Param() params: any,
        // @Query() query: any,
        // @Req() req: any,
    ) {
        // const data = await this.authenticationService.login(req.body);
        return { message: "Done", data: { email, password, FCM } };
    }

    @Post("signup")
    signup() {
        return { message: "signup" };
    }
}