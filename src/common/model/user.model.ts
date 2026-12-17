import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from "@nestjs/mongoose";
import { IUser } from "../interface/user.interface.js";
import { AccountStatusEnum, GenderEnum, providerEnum, UserRole } from "../enum/user.enum.js";
import { HydratedDocument } from "mongoose";
import { SecurityModule } from "../module/security.module.js";
import { SecurityService } from "../service/security.service.js";


@Schema({
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})

export class User implements IUser {
    @Virtual({
        set: function (this: IUser, value: string) {
            const [firstName, lastName] = value.split(" ") || []
            this.firstName = firstName
            this.lastName = lastName
        },
        get: function (this: IUser) {
            return `${this.firstName} ${this.lastName}`
        }
    })
    userName?: string | undefined;


    @Prop({ type: String, required: true, minLength: 2, maxLength: 25 })
    firstName: string;

    @Prop({ type: String, required: true, minLength: 2, maxLength: 25 })
    lastName: string;

    @Prop({ type: String, required: true, unique: true })
    email: string;

    @Prop({
        type: String,
        required: function (this: IUser): boolean {
            return this.provider == providerEnum.SYSTEM;
        }
    })
    password: string;

    @Prop({ type: String })
    phone: string;

    @Prop({
        type: Number, enum: GenderEnum, default: GenderEnum.MALE,
    })
    gender: GenderEnum;

    @Prop({
        type: Number, default: AccountStatusEnum.ACTIVE, enum: AccountStatusEnum
    })
    status: AccountStatusEnum;

    @Prop({ type: Date })
    DOB?: Date | undefined;

    @Prop({ type: Date })
    confirmEmail: Date | undefined;

    @Prop({ type: String })
    image: string | undefined;

    @Prop({
        type: Number, default: UserRole.user, enum: UserRole,
    })
    role: UserRole;

    @Prop({
        type: Number,
        enum: providerEnum,
        default: providerEnum.SYSTEM,
    })
    provider: providerEnum;

    @Prop({ type: Date })
    changeCredentialsTime: Date;

    @Prop({ type: Date })
    deletedAt: Date;

    @Prop({ type: Date })
    changeStatusAt?: Date | undefined;


}

const userSchema = SchemaFactory.createForClass(User)

// export const UserModel = MongooseModule.forFeature([{ name: User.name, schema: userSchema }])


export type HUser = HydratedDocument<IUser>

export const UserModel = MongooseModule.forFeatureAsync([
    {
        name: User.name,
        imports: [SecurityModule],
        inject: [SecurityService],
        useFactory: (securityService: SecurityService) => {
            const schema = userSchema;

            // hash password and encrypt phone number hook
            userSchema.pre("save", async function () {
                if (this.isModified("password")) {
                    this.password = await securityService.hashed({ plainText: this.password });
                }
                if (this.isModified("phone")) {
                    this.phone = await securityService.encryption(this.phone as string);
                }
            });

            userSchema.pre(["find", "findOne"], function () {
                const query = this.getFilter();

                if (query.paranoid != false) {
                    this.setQuery({ ...query, deletedAt: { $exists: false } });
                }
            });

            userSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
                const query = this.getFilter();

                if (query.paranoid != false) {
                    this.setQuery({ ...query, deletedAt: { $exists: false } });
                }
            });

            userSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
                const query = { ...this.getFilter() };

                if (query.force) {
                    this.setQuery(query);
                } else {
                    this.setQuery({
                        ...query,
                        deletedAt: { $exists: true, $ne: null },
                    });
                }
            });

            return schema;
        },
    },
])