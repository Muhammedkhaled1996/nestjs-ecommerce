import { IUser } from "../interface/user.interface.js";
import { HUser } from "../model/user.model.js";

declare global {
  namespace Express {
    interface Request {
      validate: any;
      file: any;
      files: any;
      payload: any;
      user: IUser | HUser;
      rateLimit: any;
    }
  }
}

export {};


