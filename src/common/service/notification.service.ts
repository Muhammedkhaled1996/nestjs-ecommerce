import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { Injectable } from "@nestjs/common";
import { CacheService } from "./cache.service.js";
import { NotificationRepository } from "../repository/notification.repository.js";
import { NotificationsTypesEnum } from "../enum/notificationTypes.enum.js";

export type UserIdType = mongoose.Types.ObjectId | string;

@Injectable()
export class NotificationService {
  private client: App;
  constructor(
    private cacheService: CacheService,
    private notificationRepository: NotificationRepository

  ) {
    this.client = initializeApp({
      credential: cert(
        JSON.parse(
          readFileSync(
            resolve(`./src/config/soical-media-app-30ca0-firebase-adminsdk-fbsvc-2ee8e74e2f.json`),
          ) as unknown as string,
        ),
      ),
    });
  }

  key({ userId }: { userId: UserIdType }) {
    return `user:FCM:${userId}`;
  }

  async addFCM({ userId, FCMToken }: { userId: UserIdType; FCMToken: string }) {
    return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCMToken });
  }

  async removeFCM({ userId, FCMToken }: { userId: UserIdType; FCMToken: string }) {
    return await this.cacheService.sRem({ key: this.key({ userId }), value: FCMToken });
  }

  async getFCMs({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sMembers({ key: this.key({ userId }) });
  }

  async hasFCMs({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sCard({ key: this.key({ userId }) });
  }

  async removeFCMUser({ userId }: { userId: UserIdType }) {
    return await this.cacheService.del({ key: this.key({ userId }) });
  }

  async sendNotification({
    token,
    notification,
  }: {
    token: string;
    notification: { title: string; body: string; imageUrl?: string };
  }) {
    return await getMessaging(this.client).send({
      token,
      notification,
    });
  }

  async sendNotifications({
    tokens,
    notification,
  }: {
    tokens: string[];
    notification: { title: string; body: string; imageUrl?: string };
  }) {
    return await Promise.allSettled(tokens.map((token) => this.sendNotification({ token, notification })));
  }

  // داخل NotificationService
  async notifyUser({
    recipientId,
    senderId,
    targetId,
    type,
    title,
    body,
  }: {
    recipientId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    targetId: mongoose.Types.ObjectId;
    title: string;
    type: NotificationsTypesEnum;
    body: string;
  }) {
    // 1. الحفظ في الداتابيز
    await this.notificationRepository.createOne({
      data: {
        recipient_id: recipientId,
        sender_id: senderId,
        target_id: targetId,
        type,
      },
    });

    // 2. الإرسال عبر FCM
    const tokens = await this.getFCMs({ userId: recipientId.toString() });
    if (tokens && tokens.length > 0) {
      await this.sendNotifications({
        tokens,
        notification: { title, body },
      });
    }
  }
}
