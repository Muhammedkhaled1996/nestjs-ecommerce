import { Injectable } from "@nestjs/common";
import { CacheService } from "./cache.service.js";
import { UserIdType } from "./notification.service.js";


@Injectable()
export class RealtimeService {
  constructor(private readonly cacheService: CacheService) { }

  key({ userId }: { userId: UserIdType }) {
    return `user:Socket:${userId}`;
  }

  async addSocket({ userId, socketToken }: { userId: UserIdType; socketToken: string }) {
    return await this.cacheService.sAdd({ key: this.key({ userId }), value: socketToken });
  }

  async removeSocket({ userId, socketToken }: { userId: UserIdType; socketToken: string }) {
    return await this.cacheService.sRem({ key: this.key({ userId }), value: socketToken });
  }

  async getSockets({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sMembers({ key: this.key({ userId }) });
  }

  async hasSockets({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sCard({ key: this.key({ userId }) });
  }

  async removeSocketUser({ userId }: { userId: UserIdType }) {
    return await this.cacheService.del({ key: this.key({ userId }) });
  }

}
