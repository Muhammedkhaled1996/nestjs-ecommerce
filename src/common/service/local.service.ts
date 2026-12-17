// common/service/local.service.ts
import { resolve } from "node:path";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { IFile } from "../types/file.type.js";
import { Injectable } from "@nestjs/common";

@Injectable()
export class LocalService {
  // 1. رفع ملف واحد (نفس اسم دالة الكلاود)
  async uploadAsset({ file, folder = "public" }: { file: IFile; folder?: string }): Promise<string> {
    await mkdir(resolve(`./assets/${folder}`), { recursive: true });
    const filePath = `assets/${folder}/${randomUUID()}${path.extname(file.originalname)}`;
    await writeFile(resolve(`./${filePath}`), file.buffer);
    return filePath;
  }

  // 2. رفع أكتر من ملف
  async uploadAssets({ files, folder = "public" }: { files: IFile[]; folder?: string }): Promise<string[]> {
    return Promise.all(files.map((file) => this.uploadAsset({ file, folder })));
  }

  // 3. مسح ملف
  async deleteAsset(filePath: string): Promise<void> {
    await unlink(resolve(`./${filePath}`)).catch(() => { });
  }
  // 3. مسح ملفات (في LocalService)
  async deleteAssets(filePaths: string[] = []): Promise<void> {
    if (!filePaths.length) return;
    await Promise.all(filePaths.map((filePath) => unlink(resolve(`./${filePath}`)).catch(() => { })));
  }
}

export const localService = new LocalService();
