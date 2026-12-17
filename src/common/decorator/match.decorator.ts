import { registerDecorator, ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";

@ValidatorConstraint({ name: "CompareConstraintName", async: false })
export class CompareConstraint implements ValidatorConstraintInterface {
    validate(currentValue: string, validationArguments: ValidationArguments) {
        return currentValue == (validationArguments.object as Record<string, any>)[validationArguments.constraints[0]]
    }

    defaultMessage(validationArguments?: ValidationArguments): string {
        return `${validationArguments?.property} mismatch with ${validationArguments?.constraints[0]}`
    }
}

export function IsMatch(property: string, validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: 'isMatchWith',
            target: object.constructor,
            propertyName: propertyName,
            constraints: [property],
            options: validationOptions,
            validator: CompareConstraint,
        });
    };
}