import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthenticationModule } from './modules/authentication/authentication.module.js';
import { ProductModule } from './modules/product/product.module.js';
import { CategoryModule } from './modules/category/category.module.js';
import { ConfigModule } from '@nestjs/config';
import { Connection } from 'mongoose';
import { MongooseModule } from '@nestjs/mongoose'
import { WhatsAppModule } from './modules/whatsapp/whatsapp.module.js';


@Module({
  imports: [
    ConfigModule.forRoot({ envFilePath: ['.env.development', '.env.production'], isGlobal: true, }),


    MongooseModule.forRoot(process.env.DB_URI as string, {
      onConnectionCreate: (connection: Connection) => {
        connection.on('connected', () => console.log('DB connected 👌'));
        connection.on('open', () => console.log('open'));
        connection.on('disconnected', () => console.log('disconnected'));
        connection.on('reconnected', () => console.log('reconnected'));
        connection.on('disconnecting', () => console.log('disconnecting'));

        return connection;
      },
    }),

    AuthenticationModule, ProductModule, CategoryModule, WhatsAppModule],


  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
