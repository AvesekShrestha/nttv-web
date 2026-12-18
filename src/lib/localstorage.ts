export const localstorageUtil = {
  get<T>(key: string): T | null {
    try {
      const value = localStorage.getItem(key);

      if (!value) return null;

      return JSON.parse(value) as T;
    } catch (error) {
      console.error(`Failed to retrieve "${key}" from localStorage:`, error);

      return null;
    }
  },

  set<T>(key: string, value: T): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Failed to store "${key}" in localStorage:`, error);
      return false;
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove "${key}" from localStorage:`, error);
    }
  },

  clear(): void {
    try {
      localStorage.clear();
    } catch (error) {
      console.error("Failed to clear localStorage:", error);
    }
  },

  exists(key: string): boolean {
    try {
      return localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  },
};
