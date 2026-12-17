import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import argon2 from "argon2";
import crypto from "crypto";

@Injectable()
export class SecurityService {
    private IV_LENGTH!: number
    private ENC_KEY!: string
    constructor(
        private configService: ConfigService
    ) {
        this.ENC_KEY = this.configService.get<string>('ENC_KEY') as string;
        this.IV_LENGTH = Number(this.configService.get('IV_LENGTH'));
    }

    async hashed({ plainText }: { plainText: string }) {
        try {
            const hashedValue = await argon2.hash(plainText, {
                type: argon2.argon2id, //  النوع الموصى به
                memoryCost: 65536, //  استهلاك الذاكرة: 64 ميجابايت (بالكيلوبايت)
                timeCost: 3, //  عدد الدورات عبر الذاكرة
                parallelism: 4, //  عدد المسارات (Threads)
            });
            return hashedValue;
        } catch (error) {
            console.error("Error hashing password:", error);
            throw new Error("Failed to hash password", { cause: { status: 500 } });
        }
    };

    async compared({ ciperText, plainText }: { ciperText: string; plainText: string }) {
        try {
            // ترجع true إذا كانت كلمة المرور صحيحة، و false إذا كانت خاطئة
            return await argon2.verify(ciperText, plainText);
        } catch (error) {
            console.error("Error verifying password:", error);
            throw new Error("Failed to verify password", { cause: { status: 500 } });
        }
    };

    KEY(ENC_KEY: string): Buffer {
        return Buffer.from(ENC_KEY, "hex");
    }

    async encryption(plainText: string) {
        const iv = crypto.randomBytes(this.IV_LENGTH as number);

        const cipher = crypto.createCipheriv("aes-256-cbc", this.KEY(this.ENC_KEY), iv);

        let encryptedData = cipher.update(plainText, "utf-8", "hex");
        encryptedData += cipher.final("hex");

        return `${iv.toString("hex")}::${encryptedData}`;
    };

    async decryption(ciperText: string) {
        const [iv, encryptedText] = ciperText.split("::") as [string, string];

        const binaryLikeIv = Buffer.from(iv, "hex");

        const decipher = crypto.createDecipheriv("aes-256-cbc", this.KEY(this.ENC_KEY), binaryLikeIv);

        let decryptedData = decipher.update(encryptedText, "hex", "utf8");
        decryptedData += decipher.final("utf-8");

        return decryptedData;
    };

}