import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { IWhatsAppSession } from "../interface/whatsappSession.interface.js";
import { HydratedDocument } from "mongoose";


@Schema({
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})

export class WhatsappSession implements IWhatsAppSession {

    @Prop({ type: String, required: true })
    sessionId: string;

    @Prop({ type: String, required: true })
    key: string;
    // نحفظ البيانات كـ String بعد تمريرها على BufferJSON.replacer لضمان سلامة الـ Buffers

    @Prop({ type: String, required: true })
    value: string

}


const WhatsappSessionSchema = SchemaFactory.createForClass(WhatsappSession)

WhatsappSessionSchema.index({ sessionId: 1, key: 1 }, { unique: true });

export const WhatsAppSessionModel = MongooseModule.forFeature([{ name: WhatsappSession.name, schema: WhatsappSessionSchema }])

export type HWhatsAppSession = HydratedDocument<IWhatsAppSession>