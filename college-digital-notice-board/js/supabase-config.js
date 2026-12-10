
const SUPABASE_URL = "https://xivsdnejrafuaoyclsna.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_JIRCEBMK071t9KZc7fbPAA_rdnKNvAo";

if (!window.supabase || typeof window.supabase.createClient !== "function") {
    throw new Error("Supabase JS v2 failed to load. Rebuild the local client bundle and retry.");
}

const AUTH_STORAGE_MODE_KEY = "cdnb_supabase_auth_storage_mode";
const supabaseAuthStorage = {
    getItem: function (key) {
        var storage = localStorage.getItem(AUTH_STORAGE_MODE_KEY) === "session" ? sessionStorage : localStorage;
        return storage.getItem(key);
    },
    setItem: function (key, value) {
        var storage = localStorage.getItem(AUTH_STORAGE_MODE_KEY) === "session" ? sessionStorage : localStorage;
        storage.setItem(key, value);
    },
    removeItem: function (key) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    }
};

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            storage: supabaseAuthStorage,
            persistSession: true
        }
    }
);

window.supabaseAuthStorage = {
    setRemember: function (remember) {
        localStorage.setItem(AUTH_STORAGE_MODE_KEY, remember ? "local" : "session");
    }
};
