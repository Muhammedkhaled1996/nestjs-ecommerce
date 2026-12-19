
import { Injectable } from "@nestjs/common";
import { IWhatsAppSession } from "../interface/whatsappSession.interface.js";
import { DatabaseRepository } from "./base.repository.js";
import { InjectModel } from "@nestjs/mongoose";
import { WhatsappSession } from "../model/whatsappSession.model.js";
import { Model } from "mongoose";

@Injectable()
export class WhatsAppRepository extends DatabaseRepository<IWhatsAppSession> {
  constructor(@InjectModel(WhatsappSession.name) protected readonly model: Model<IWhatsAppSession>) {
    super(model);
  }
}
