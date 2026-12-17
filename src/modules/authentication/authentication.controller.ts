import { Body, Controller, HttpCode, HttpStatus, Patch, Post, Query, Req, UsePipes, ValidationPipe } from "@nestjs/common";
import { AuthenticationService } from "./authentication.service.js";
import { ConfirmEmailDto, LoginDto, ResendOTPDto, ResetPasswordDto, SignupDto, SignupQueryDto } from "./dto/authentication.dto.js";
import { getIssuer } from "../../common/utils/issuer.js";
import { RateLimiterService } from "../../common/utils/limiter.js";

@UsePipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true
}))
@Controller("auth/")
export class AuthenticationController {
    constructor(
        private readonly authenticationService: AuthenticationService,
    ) { }

    @HttpCode(HttpStatus.OK)
    @Post("login")
    async login(
        @Body() body: LoginDto,
        @Req() req: any
    ) {
        const data = await this.authenticationService.login(body, getIssuer(req));
        return { message: "Done", data };
    }


    @Post("signup")
    async signup(
        @Body() body: SignupDto,
    ) {
        const data = await this.authenticationService.signup(body);
        return { message: "Done", data };
    }


    @Patch("confirm-email")
    async confirmEmail(
        @Body() body: ConfirmEmailDto,
    ) {
        const data = await this.authenticationService.confirmEmail(body);
        return { message: "Done", data };
    }

    @Patch("resend-otp")
    async resendOtp(
        @Body() body: ResendOTPDto,
    ) {
        const data = await this.authenticationService.resendEmail(body);
        return { message: "Done", data };
    }


    @Post("request-forgot-password-code")
    async requestForgotPasswordCode(
        @Body() body: ResendOTPDto,
    ) {
        const data = await this.authenticationService.requestForgetPasswordCode(body);
        return { message: "Done", data };
    }


    @Patch("verify-forgot-password")
    async verifyforgotPassword(
        @Body() body: ConfirmEmailDto,
    ) {
        const data = await this.authenticationService.verifyForgotPasswordCode(body);
        return { message: "Done", data };
    }


    @Patch("reset-password")
    async resetPassword(
        @Body() body: ResetPasswordDto,
    ) {
        const data = await this.authenticationService.resetPasswordCode(body);
        return { message: "Done", data };
    }


}