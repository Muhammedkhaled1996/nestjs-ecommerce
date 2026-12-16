import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductService {

    listProducts(): string {
        return 'This action returns all products';
    }
}
