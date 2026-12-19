import { Module } from "@nestjs/common";
import { WhatsAppRepository } from "../../common/repository/whatsapp.repository.js";
import { MongoAuthState } from "../../common/service/whatsApp/useMongoAuthState.js";
import { WhatsAppService } from "../../common/service/whatsApp/whatsApp.service.js";
import { WhatsAppController } from "./whatsapp.controller.js";
import { WhatsAppSessionModel } from "../../common/model/whatsappSession.model.js";

@Module({
    imports: [WhatsAppSessionModel],
    controllers: [WhatsAppController],
    providers: [WhatsAppService, MongoAuthState, WhatsAppRepository],
    exports: [WhatsAppService],
})
export class WhatsAppModule { }