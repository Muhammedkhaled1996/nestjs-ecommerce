import { Body, Controller, HttpCode, HttpStatus, Post, Query, UsePipes, ValidationPipe } from "@nestjs/common";
import { AuthenticationService } from "./authentication.service.js";
import { LoginDto, SignupDto, SignupQueryDto } from "./dto/authentication.dto.js";

@UsePipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true
}))
@Controller("auth/")
export class AuthenticationController {
    constructor(private readonly authenticationService: AuthenticationService) { }

    @HttpCode(HttpStatus.OK)
    @Post("login")
    async login(
        @Body() body: LoginDto,
    ) {
        const data = await this.authenticationService.login(body);
        return { message: "Done", data };
    }


    @Post("signup")
    async signup(
        @Body() body: SignupDto,
    ) {
        const data = await this.authenticationService.signup(body);
        return { message: "Done", data };
    }
}