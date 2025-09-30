import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const readValue = (): T => {
    try {
      const item = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
      if (!item) return initialValue;

      const parsed = JSON.parse(item);

      // ✅ যদি initialValue array হয়, তবে parsed ও অবশ্যই array হতে হবে
      if (Array.isArray(initialValue)) {
        return Array.isArray(parsed) ? parsed : initialValue;
      }

      // ✅ যদি initialValue object হয়, তবে parsed ও object হতে হবে
      if (
        typeof initialValue === 'object' &&
        initialValue !== null &&
        !Array.isArray(initialValue)
      ) {
        return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
          ? parsed
          : initialValue;
      }

      // ✅ primitive (string, number, boolean)
      return typeof parsed === typeof initialValue ? parsed : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  };

  const [storedValue, setStoredValue] = useState<T>(readValue);

  useEffect(() => {
    const handleStorageChange = () => {
      setStoredValue(readValue());
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key]);

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));

      // ✅ same-tab sync event
      window.dispatchEvent(new CustomEvent('localstorage-updated', { detail: { key, value: valueToStore } }));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue] as const;
}
