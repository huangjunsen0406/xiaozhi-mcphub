import { Request, Response } from 'express';
import { jest } from '@jest/globals';

const createUserMock = jest.fn();
const findUserByUsernameMock = jest.fn();
const verifyPasswordMock = jest.fn();
const getSystemConfigMock = jest.fn();
const updateSystemConfigMock = jest.fn();

jest.mock('../../src/models/User.js', () => ({
  createUser: createUserMock,
  findUserByUsername: findUserByUsernameMock,
  findUserByEmail: jest.fn(),
  verifyPassword: verifyPasswordMock,
  updateUserPassword: jest.fn(),
  verifyUserEmail: jest.fn(),
}));

jest.mock('../../src/dao/index.js', () => ({
  getSystemConfigDao: jest.fn(() => ({
    get: getSystemConfigMock,
    update: updateSystemConfigMock,
  })),
}));

jest.mock('../../src/services/emailService.js', () => ({
  getEmailService: jest.fn(() => ({
    isEnabled: jest.fn().mockResolvedValue(false),
  })),
  resolveEmailLanguageFromRequest: jest.fn(() => 'en'),
}));

jest.mock('../../src/services/services.js', () => ({
  getDataService: jest.fn(() => ({
    getPermissions: jest.fn(() => ['']),
  })),
}));

jest.mock('../../src/config/jwt.js', () => ({
  JWT_SECRET: 'test-secret',
}));

jest.mock('../../src/utils/passwordValidation.js', () => ({
  validatePasswordStrength: jest.fn(() => ({ isValid: true, errors: [] })),
  isDefaultPassword: jest.fn(() => false),
}));

jest.mock('../../src/utils/version.js', () => ({
  getPackageVersion: jest.fn(() => 'dev'),
}));

import { login, register } from '../../src/controllers/authController.js';

describe('authController.register', () => {
  it('forces self-registration to create a non-admin user', async () => {
    createUserMock.mockResolvedValue({
      username: 'alice',
      password: 'secret123',
      isAdmin: false,
    });

    const req = {
      body: {
        username: 'alice',
        password: 'secret123',
        isAdmin: true,
      },
      t: (value: string) => value,
    } as unknown as Request;

    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const res = {
      json,
      status,
    } as unknown as Response;

    await register(req, res);

    expect(createUserMock).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret123',
      isAdmin: false,
      // Email service is disabled in tests, so no email and auto-verified
      email: undefined,
      emailVerified: true,
    });
  });
});

describe('authController.login - initialAdminSetupCompleted (#51)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('marks initialAdminSetupCompleted when an admin logs in for the first time', async () => {
    findUserByUsernameMock.mockResolvedValue({
      username: 'admin',
      password: 'hashed-password',
      isAdmin: true,
    });
    verifyPasswordMock.mockResolvedValue(true);
    getSystemConfigMock.mockResolvedValue({ auth: { betterAuth: { enabled: false } } });
    updateSystemConfigMock.mockResolvedValue(true);

    const req = {
      body: { username: 'admin', password: 'secret' },
      t: (value: string) => value,
    } as unknown as Request;
    const json = jest.fn();
    const res = {
      json,
      status: jest.fn(() => ({ json })),
    } as unknown as Response;

    await login(req, res);

    expect(updateSystemConfigMock).toHaveBeenCalledWith({
      auth: {
        betterAuth: { enabled: false },
        initialAdminSetupCompleted: true,
      },
    });
  });

  it('does not update initialAdminSetupCompleted when a non-admin logs in', async () => {
    findUserByUsernameMock.mockResolvedValue({
      username: 'alice',
      password: 'hashed-password',
      isAdmin: false,
    });
    verifyPasswordMock.mockResolvedValue(true);

    const req = {
      body: { username: 'alice', password: 'secret' },
      t: (value: string) => value,
    } as unknown as Request;
    const json = jest.fn();
    const res = {
      json,
      status: jest.fn(() => ({ json })),
    } as unknown as Response;

    await login(req, res);

    expect(updateSystemConfigMock).not.toHaveBeenCalled();
  });
});
