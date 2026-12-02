import { describe, expect, it } from '@jest/globals';
import {
  bodyHasGlobalOnlySystemFields,
  buildNonAdminEffectiveConfig,
  extractUserConfigPatch,
  mergeMcpRouter,
  mergeModelscope,
  mergeSmartRoutingSettings,
  sanitizeUserSmartRouting,
} from '../../src/utils/effectiveConfig.js';

describe('effectiveConfig helpers', () => {
  it('strips dbUrl from user smartRouting writes', () => {
    expect(
      sanitizeUserSmartRouting({
        enabled: true,
        dbUrl: 'postgres://evil',
        openaiApiKey: 'sk-user',
      } as any),
    ).toEqual({
      enabled: true,
      openaiApiKey: 'sk-user',
    });
  });

  it('always keeps system dbUrl when merging smart routing', () => {
    const merged = mergeSmartRoutingSettings(
      { enabled: false, dbUrl: 'postgres://system', openaiApiKey: 'sk-system' } as any,
      { enabled: true, dbUrl: 'postgres://user', openaiApiKey: 'sk-user' } as any,
    );
    expect(merged).toEqual(
      expect.objectContaining({
        enabled: true,
        dbUrl: 'postgres://system',
        openaiApiKey: 'sk-user',
      }),
    );
  });

  it('extracts only allowlisted user config patches', () => {
    const patch = extractUserConfigPatch({
      smartRouting: { enabled: true, dbUrl: 'postgres://x' },
      modelscope: { apiKey: 'ms-key' },
      routing: { enableGlobalRoute: false },
    });
    expect(patch).toEqual({
      smartRouting: { enabled: true },
      modelscope: { apiKey: 'ms-key' },
    });
  });

  it('flags global-only system fields', () => {
    expect(bodyHasGlobalOnlySystemFields({ email: { host: 'smtp' } })).toBe(true);
    expect(bodyHasGlobalOnlySystemFields({ smartRouting: { enabled: true } })).toBe(false);
    // dbUrl alone is stripped on write; presence is not a hard global-only reject
    expect(bodyHasGlobalOnlySystemFields({ smartRouting: { dbUrl: 'x' } })).toBe(false);
  });

  it('merges modelscope keys with user override', () => {
    expect(mergeModelscope({ apiKey: 'sys' }, { apiKey: 'user' })).toEqual({ apiKey: 'user' });
    expect(mergeModelscope({ apiKey: 'sys' }, {})).toEqual({ apiKey: 'sys' });
    expect(mergeModelscope({ apiKey: 'sys' }, { apiKey: '' })).toEqual({ apiKey: 'sys' });
  });

  it('falls back to system API keys when user override is blank', () => {
    expect(mergeMcpRouter({ apiKey: 'sys-router', baseUrl: 'https://a' }, { apiKey: '   ' })).toEqual({
      apiKey: 'sys-router',
      baseUrl: 'https://a',
    });
    expect(
      mergeSmartRoutingSettings(
        { openaiApiKey: 'sk-sys', azureOpenaiApiKey: 'az-sys', dbUrl: 'postgres://sys' } as any,
        { openaiApiKey: '', azureOpenaiApiKey: '  ' } as any,
      ),
    ).toEqual(
      expect.objectContaining({
        openaiApiKey: 'sk-sys',
        azureOpenaiApiKey: 'az-sys',
        dbUrl: 'postgres://sys',
      }),
    );
  });

  it('redacts all admin/system secrets from non-admin config view (#49)', () => {
    const view = buildNonAdminEffectiveConfig(
      {
        smartRouting: {
          enabled: true,
          dbUrl: 'postgres://admin:secret@db:5432/mcphub',
          openaiApiBaseUrl: 'https://api.openai.com/v1',
          openaiApiKey: 'sk-admin-secret',
          openaiApiEmbeddingModel: 'text-embedding-3-small',
          azureOpenaiApiKey: 'az-admin-secret',
        },
        mcpRouter: {
          apiKey: 'mcprouter-admin-secret',
          baseUrl: 'https://api.mcprouter.to/v1',
        },
        modelscope: {
          apiKey: 'ms-admin-secret',
        },
      },
      {
        smartRouting: { enabled: true },
      },
    );

    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain('postgres://admin:secret');
    expect(serialized).not.toContain('sk-admin-secret');
    expect(serialized).not.toContain('az-admin-secret');
    expect(serialized).not.toContain('mcprouter-admin-secret');
    expect(serialized).not.toContain('ms-admin-secret');

    expect(view.smartRouting.dbUrl).toBeUndefined();
    expect(view.smartRouting.openaiApiKey).toBe('');
    expect(view.smartRouting.azureOpenaiApiKey).toBe('');
    expect(view.smartRouting.hasSystemOpenaiApiKey).toBe(true);
    expect(view.smartRouting.hasSystemAzureOpenaiApiKey).toBe(true);
    expect(view.mcpRouter.apiKey).toBe('');
    expect(view.mcpRouter.hasSystemApiKey).toBe(true);
    expect(view.modelscope.apiKey).toBe('');
    expect(view.modelscope.hasSystemApiKey).toBe(true);
  });

  it('echoes back only the non-admin user own personal API key overrides', () => {
    const view = buildNonAdminEffectiveConfig(
      {
        smartRouting: {
          enabled: false,
          dbUrl: 'postgres://admin:secret@db:5432/mcphub',
          openaiApiBaseUrl: 'https://api.openai.com/v1',
          openaiApiKey: 'sk-admin-secret',
          openaiApiEmbeddingModel: 'text-embedding-3-small',
        },
        mcpRouter: { apiKey: 'mcprouter-admin-secret' },
        modelscope: { apiKey: 'ms-admin-secret' },
      },
      {
        smartRouting: { openaiApiKey: 'sk-alice-own' },
        mcpRouter: { apiKey: 'mcprouter-alice-own' },
        modelscope: { apiKey: 'ms-alice-own' },
      },
    );

    expect(view.smartRouting.openaiApiKey).toBe('sk-alice-own');
    expect(view.mcpRouter.apiKey).toBe('mcprouter-alice-own');
    expect(view.modelscope.apiKey).toBe('ms-alice-own');
    expect(view.smartRouting.dbUrl).toBeUndefined();
  });
});
