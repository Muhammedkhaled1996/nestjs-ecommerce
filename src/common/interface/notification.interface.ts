import mongoose from "mongoose";
import { NotificationsTypesEnum } from "../enum/notificationTypes.enum.js";

// `notification_id`, `recipient_id`, `sender_id`, `type`, `target_id`, `is_read`, `created_at`

export interface INotification {
  id?: string;
  _id?: mongoose.Types.ObjectId | string;
  recipient_id: mongoose.Types.ObjectId;
  sender_id: mongoose.Types.ObjectId;
  type: NotificationsTypesEnum;
  target_id: mongoose.Types.ObjectId;
  is_read: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
