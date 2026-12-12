import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    OpenAI兼容地址已包含版本路径,
    去除OpenAI兼容聊天端点,
    读取OpenAI兼容地址源站,
} from '../utils/openAICompatibleEndpoint';

const manifestPath = path.join(
    process.cwd(),
    'android',
    'app',
    'src',
    'main',
    'AndroidManifest.xml',
);

const networkSecurityConfigPath = path.join(
    process.cwd(),
    'android',
    'app',
    'src',
    'main',
    'res',
    'xml',
    'network_security_config.xml',
);

const capacitorConfigPath = path.join(process.cwd(), 'capacitor.config.ts');

describe('Android cleartext HTTP config for model API', () => {
    it('enables usesCleartextTraffic and references networkSecurityConfig in AndroidManifest.xml', () => {
        const manifest = readFileSync(manifestPath, 'utf8');

        expect(manifest).toContain('android:usesCleartextTraffic="true"');
        expect(manifest).toContain('android:networkSecurityConfig="@xml/network_security_config"');
    });

    it('permits cleartext HTTP traffic in network_security_config.xml while preserving system trust anchors', () => {
        const config = readFileSync(networkSecurityConfigPath, 'utf8');

        expect(config).toContain('<base-config cleartextTrafficPermitted="true">');
        expect(config).toContain('<certificates src="system" />');
    });

    it('keeps Capacitor cleartext and mixed-content flags enabled', () => {
        const capacitorConfig = readFileSync(capacitorConfigPath, 'utf8');

        expect(capacitorConfig).toContain('cleartext: true');
        expect(capacitorConfig).toContain('allowMixedContent: true');
    });

    it('preserves http:// protocol when parsing OpenAI-compatible endpoints', () => {
        expect(读取OpenAI兼容地址源站('http://192.168.1.10:11434/v1/chat/completions')).toBe(
            'http://192.168.1.10:11434',
        );
        expect(去除OpenAI兼容聊天端点('http://192.168.1.10:11434/v1/chat/completions')).toBe(
            'http://192.168.1.10:11434/v1',
        );
        expect(OpenAI兼容地址已包含版本路径('http://192.168.1.10:11434/v1')).toBe(true);
    });
});
