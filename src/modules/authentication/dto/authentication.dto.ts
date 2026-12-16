import { z } from "zod";
import { login } from "../authentication.validation.js";

export type LoginDto = z.infer<typeof login>;
