import mongoose from "mongoose";
import { AccountStatusEnum, GenderEnum, providerEnum, UserRole } from "../enum/user.enum.js";

export interface IUser {
  _id?: string;
  id?: mongoose.Types.ObjectId | string;
  status: AccountStatusEnum;
  changeStatusAt?: Date;

  firstName: string;
  lastName: string;
  userName?: string;

  email: string;
  confirmEmail?: Date;
  password: string;
  confirmPassword?: string;

  phone?: string;
  gender?: GenderEnum;
  DOB?: Date;
  image?: string;

  role?: UserRole;
  provider: providerEnum;

  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  changeCredentialsTime?: Date;
}
