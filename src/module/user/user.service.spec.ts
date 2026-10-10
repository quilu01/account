import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service.js';
import { UserRepository } from './user.repository.js';
import { KafkaService } from '../../config/kafka/kafka.service.js';
import { REDIS_TOKEN } from '../../config/redis/redis.constant.js';
import { BalanceChangedStatus, EventNameEnum, TransactionType } from './user.types.js';

describe('UserService', () => {
  let service: UserService;
  const repo = { findById: vi.fn(), changeBalance: vi.fn() };
  const kafka = { produce: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: UserRepository, useValue: repo },
        { provide: KafkaService, useValue: kafka },
        { provide: REDIS_TOKEN, useValue: { del: vi.fn() } },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('deposit increases balance and emits COMPLETED', async () => {
    repo.findById.mockResolvedValue({ userId: 'u1', balance: '100' });
    await service.changeBalance({
      userId: 'u1',
      amount: '50',
      transactionId: 't1',
      transactionType: TransactionType.DEPOSIT,
    });
    expect(repo.changeBalance).toHaveBeenCalledWith({ userId: 'u1', balance: '150' });
    expect(kafka.produce).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: EventNameEnum.BalanceChanged,
        data: expect.objectContaining({ status: BalanceChangedStatus.COMPLETED }),
      }),
    );
  });

  it('withdrawal below zero emits FAILED and keeps balance', async () => {
    repo.findById.mockResolvedValue({ userId: 'u1', balance: '10' });
    await service.changeBalance({
      userId: 'u1',
      amount: '50',
      transactionId: 't2',
      transactionType: TransactionType.WITHDRAWL,
    });
    expect(repo.changeBalance).not.toHaveBeenCalled();
    expect(kafka.produce).toHaveBeenCalledWith({
      eventName: EventNameEnum.BalanceChanged,
      data: { transactionId: 't2', status: BalanceChangedStatus.FAILED },
    });
  });
});
