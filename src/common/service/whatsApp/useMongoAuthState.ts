import {
    AuthenticationCreds,
    AuthenticationState,
    BufferJSON,
    initAuthCreds,
    proto,
    SignalDataTypeMap,
} from '@whiskeysockets/baileys';
import { WhatsAppRepository } from '../../repository/whatsapp.repository.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MongoAuthState {
    constructor(private readonly whatsAppRepository: WhatsAppRepository) { }

    /**
     * الدالة الرئيسية التي تعيد { state, saveCreds } المتوافقة مع Baileys
     */
    public async getAuthState(sessionId: string): Promise<{
        state: AuthenticationState;
        saveCreds: () => Promise<void>;
    }> {
        // جلب بيانات الجلسة الأساسية أو تهيئة بيانات جديدة لأول مرة
        const creds: AuthenticationCreds =
            (await this.readData<AuthenticationCreds>(sessionId, 'creds')) ||
            initAuthCreds();

        return {
            state: {
                creds,
                keys: {
                    get: async <T extends keyof SignalDataTypeMap>(
                        type: T,
                        ids: string[]
                    ): Promise<{ [id: string]: SignalDataTypeMap[T] }> => {
                        const data: { [id: string]: SignalDataTypeMap[T] } = {};
                        await Promise.all(
                            ids.map(async (id) => {
                                let value = await this.readData(sessionId, `${type}-${id}`);
                                if (type === 'app-state-sync-key' && value) {
                                    value = proto.Message.AppStateSyncKeyData.fromObject(value);
                                }
                                data[id] = value;
                            })
                        );
                        return data;
                    },
                    set: async (data) => {
                        const tasks: Promise<void>[] = [];
                        for (const category in data) {
                            const categoryKey = category as keyof SignalDataTypeMap;
                            const categoryData = data[categoryKey];
                            if (!categoryData) continue;

                            for (const id in categoryData) {
                                const value = categoryData[id];
                                const dbKey = `${category}-${id}`;
                                tasks.push(
                                    value
                                        ? this.writeData(sessionId, dbKey, value)
                                        : this.removeData(sessionId, dbKey)
                                );
                            }
                        }
                        await Promise.all(tasks);
                    },
                },
            },
            saveCreds: () => this.writeData(sessionId, 'creds', creds),
        };
    }

    /**
     * كتابة أو تحديث مفتاح في قاعدة البيانات
     */
    private async writeData(
        sessionId: string,
        key: string,
        data: unknown
    ): Promise<void> {
        const serialized = JSON.stringify(data, BufferJSON.replacer);
        await this.whatsAppRepository.findOneAndUpdate({
            filter: { sessionId, key },
            data: { value: serialized },
            options: { upsert: true, returnDocument: 'after', lean: true },
        });
    }

    /**
     * قراءة مفتاح من قاعدة البيانات وتحويله مرة أخرى إلى Buffers
     */
    private async readData<T = any>(
        sessionId: string,
        key: string
    ): Promise<T | null> {
        const doc = await this.whatsAppRepository.findOne({
            filter: { sessionId, key },
            options: { lean: true },
        });
        if (!doc || !doc.value) return null;
        return JSON.parse(doc.value, BufferJSON.reviver) as T;
    }

    /**
     * حذف مفتاح معين
     */
    private async removeData(sessionId: string, key: string): Promise<void> {
        await this.whatsAppRepository.deleteOne({
            filter: { sessionId, key },
        });
    }
}