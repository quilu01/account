import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';

describe('UserController', () => {
  let controller: UserController;
  const userService = { findAll: vi.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: userService }],
    }).compile();

    controller = module.get<UserController>(UserController);
  });

  it('returns users from UserService', async () => {
    userService.findAll.mockResolvedValue({ items: [], total: 0 });
    await expect(controller.findAll({})).resolves.toEqual({ items: [], total: 0 });
  });
});
