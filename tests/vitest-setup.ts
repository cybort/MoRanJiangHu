const storageStores = new WeakMap<object, Map<string, string>>();

const getBackingStore = (instance: object): Map<string, string> => {
    let store = storageStores.get(instance);
    if (!store) {
        store = new Map<string, string>();
        storageStores.set(instance, store);
    }
    return store;
};

class MemoryStorage implements Storage {
    get length(): number {
        return getBackingStore(this).size;
    }

    clear(): void {
        getBackingStore(this).clear();
    }

    getItem(key: string): string | null {
        const normalizedKey = String(key);
        const store = getBackingStore(this);
        return store.has(normalizedKey) ? store.get(normalizedKey)! : null;
    }

    key(index: number): string | null {
        return Array.from(getBackingStore(this).keys())[index] ?? null;
    }

    removeItem(key: string): void {
        getBackingStore(this).delete(String(key));
    }

    setItem(key: string, value: string): void {
        getBackingStore(this).set(String(key), String(value));
    }
}

const isWorkingStorage = (candidate: unknown): candidate is Storage => {
    if (!candidate || typeof candidate !== 'object') return false;
    const storage = candidate as Partial<Storage>;
    return (
        typeof storage.getItem === 'function'
        && typeof storage.setItem === 'function'
        && typeof storage.removeItem === 'function'
        && typeof storage.clear === 'function'
    );
};

// Node 25+/26+ exposes a stub globalThis.localStorage without --localstorage-file,
// which shadows jsdom's Storage methods under Vitest 3.x.
if (typeof window !== 'undefined') {
    const needsFallbackStorage = (['localStorage', 'sessionStorage'] as const).some(
        (key) => !isWorkingStorage(globalThis[key]) && !isWorkingStorage(window[key]),
    );

    if (needsFallbackStorage) {
        Object.defineProperty(globalThis, 'Storage', {
            value: MemoryStorage,
            configurable: true,
            writable: true,
        });
        if (window !== globalThis) {
            Object.defineProperty(window, 'Storage', {
                value: MemoryStorage,
                configurable: true,
                writable: true,
            });
        }
    }

    for (const key of ['localStorage', 'sessionStorage'] as const) {
        if (isWorkingStorage(globalThis[key]) && isWorkingStorage(window[key])) {
            continue;
        }
        const resolvedStorage = isWorkingStorage(window[key])
            ? window[key]
            : isWorkingStorage(globalThis[key])
                ? globalThis[key]
                : new MemoryStorage();

        Object.defineProperty(globalThis, key, {
            value: resolvedStorage,
            configurable: true,
            writable: true,
        });
        if (window !== globalThis) {
            Object.defineProperty(window, key, {
                value: resolvedStorage,
                configurable: true,
                writable: true,
            });
        }
    }
}
