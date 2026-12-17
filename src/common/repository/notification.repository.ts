
import { Injectable } from "@nestjs/common";
import { DatabaseRepository } from "./base.repository.js";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { INotification } from "../interface/notification.interface.js";
import { Notification } from "../model/notification.model.js";

@Injectable()
export class NotificationRepository extends DatabaseRepository<INotification> {
  constructor(@InjectModel(Notification.name) protected readonly model: Model<INotification>) {
    super(model);
  }
}
