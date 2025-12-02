export { }

declare global {
    interface AppSettings {
        theme: "light" | "dark";
        lastApiTitle?: string | undefined;
    }

    interface Window {
        electronAPI: {
            ping: () => Promise<string>;
            getSettings: () => Promise<AppSettings | null>;
            saveSettings: (settings: AppSettings) => Promise<void>;
        };
    }
}
