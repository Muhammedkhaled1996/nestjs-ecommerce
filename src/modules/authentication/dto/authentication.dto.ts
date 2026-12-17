import { IsEmail, IsNotEmpty, IsNumber, IsOptional, IsPhoneNumber, IsString, isStrongPassword, IsStrongPassword, Length, Min, ValidateIf } from "class-validator";
import { Type, Transform } from 'class-transformer'
import { IsMatch } from "../../../common/decorator/match.decorator.js";

export class SignupQueryDto {

    @Type(() => Number)
    @Min(1)
    @IsNumber()
    @IsOptional()
    page?: number

    @Type(() => Number)
    @Min(1)
    @IsNumber()
    @IsOptional()
    limit?: number


}


export class SignupDto {

    @Length(2, 52, { message: "username length must be greater than 2 and less than 52" })
    @IsNotEmpty()
    userName: string;

    @IsEmail()
    email: string;

    @IsStrongPassword()
    password: string;

    @ValidateIf((value) => {
        return value.password
    })
    @IsMatch("password")
    confirmPassword: string;

    @IsOptional()
    @IsPhoneNumber()
    phone: string;

    @Type(() => Number)
    @IsOptional()
    @IsNumber()
    gender: number

    @Type(() => Number)
    @IsOptional()
    @IsNumber()
    provider: number

}

export class LoginDto {
    @IsEmail()
    email: string;

    @IsStrongPassword()
    password: string;

    @IsString()
    @IsOptional()
    FCM: string
}

export class ResendOTPDto {
    @IsEmail()
    email: string;
}

export class ConfirmEmailDto {
    @IsEmail()
    email: string;

    @IsString()
    otp: string;

    @IsStrongPassword()
    @IsOptional()
    password: string
}

export class ResetPasswordDto {
    @IsEmail()
    email: string;

    @IsString()
    otp: string;

    @IsStrongPassword()
    password: string

    @ValidateIf((value) => {
        return value.password
    })
    @IsMatch("password")
    confirmPassword: string;
}