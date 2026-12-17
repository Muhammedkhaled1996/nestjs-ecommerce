import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import mongoose, { HydratedDocument } from "mongoose";
import { INotification } from "../interface/notification.interface.js";
import { NotificationsTypesEnum } from "../enum/notificationTypes.enum.js";


@Schema({
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})

export class Notification implements INotification {
    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true })
    recipient_id: mongoose.Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true })
    sender_id: mongoose.Types.ObjectId;
    @Prop({ type: Number, enum: NotificationsTypesEnum, required: true })
    type: NotificationsTypesEnum;

    @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
    target_id: mongoose.Types.ObjectId;

    @Prop({ type: Date, default: null })
    is_read: Date
}

const notificationSchema = SchemaFactory.createForClass(Notification)

export const NotificationModel = MongooseModule.forFeature([{ name: Notification.name, schema: notificationSchema }])

export type HNotification = HydratedDocument<INotification>

