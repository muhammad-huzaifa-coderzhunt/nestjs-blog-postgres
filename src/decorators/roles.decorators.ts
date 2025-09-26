import { SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from 'src/enums/role.enum';

// export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
// export const ROLES_KEY = 'roles';

export const Roles = Reflector.createDecorator<Role[]>();
