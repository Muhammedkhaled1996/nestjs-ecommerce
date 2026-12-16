import { z } from "zod";


export const login =  z.strictObject({
        email: z.email(),
        password: z.string().min(6),
        FCM: z.string().optional(),
    });
