export type WhatsappSignupConfig = { appId: string; configId: string; graphVersion: string };

export type WhatsappSignupResult = {
  code: string;
  wabaId: string;
  phoneNumberId: string | null;
  coexistence: boolean;
};

export class WhatsappSignupCancelled extends Error {}

type LoginResponse = { authResponse?: { code?: string } | null };
type FacebookSdk = {
  init: (options: { appId: string; autoLogAppEvents: boolean; xfbml: boolean; version: string }) => void;
  login: (callback: (response: LoginResponse) => void, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    FB?: FacebookSdk;
    fbAsyncInit?: () => void;
  }
}

const SDK_URL = "https://connect.facebook.net/en_US/sdk.js";
const SESSION_WAIT_MS = 10_000;

let loading: Promise<FacebookSdk> | null = null;

export function loadFacebookSdk(config: WhatsappSignupConfig): Promise<FacebookSdk> {
  loading ??= new Promise<FacebookSdk>((resolve, reject) => {
    window.fbAsyncInit = () => {
      const sdk = window.FB as FacebookSdk;
      sdk.init({ appId: config.appId, autoLogAppEvents: true, xfbml: false, version: config.graphVersion });
      resolve(sdk);
    };
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onerror = () => {
      loading = null;
      reject(new Error("sdk"));
    };
    document.body.appendChild(script);
  });
  return loading;
}

const fromFacebook = (origin: string): boolean => {
  const host = new URL(origin).hostname;
  return host === "facebook.com" || host.endsWith(".facebook.com");
};

export function runWhatsappSignup(sdk: FacebookSdk, config: WhatsappSignupConfig, coexistence: boolean): Promise<WhatsappSignupResult> {
  return new Promise((resolve, reject) => {
    let code: string | null = null;
    let session: Omit<WhatsappSignupResult, "code"> | null = null;
    let wait: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      clearTimeout(wait);
      window.removeEventListener("message", onMessage);
    };
    const fail = (error: Error) => {
      cleanup();
      reject(error);
    };
    const finish = () => {
      if (!code || !session) return;
      cleanup();
      resolve({ code, ...session });
    };

    function onMessage(event: MessageEvent) {
      if (!fromFacebook(event.origin)) return;
      let data: { type?: string; event?: string; data?: { waba_id?: string; phone_number_id?: string } };
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (data.type !== "WA_EMBEDDED_SIGNUP") return;
      if (data.event === "CANCEL") return fail(new WhatsappSignupCancelled());
      if (data.event === "ERROR") return fail(new Error("signup"));
      if (!data.event?.startsWith("FINISH") || !data.data?.waba_id) return;
      session = {
        wabaId: data.data.waba_id,
        phoneNumberId: data.data.phone_number_id ?? null,
        coexistence: data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
      };
      finish();
    }

    window.addEventListener("message", onMessage);

    sdk.login(
      (response) => {
        code = response.authResponse?.code ?? null;
        if (!code) return fail(new WhatsappSignupCancelled());
        finish();
        if (!session) wait = setTimeout(() => fail(new Error("session")), SESSION_WAIT_MS);
      },
      {
        config_id: config.configId,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
          sessionInfoVersion: "3",
          ...(coexistence ? { featureType: "whatsapp_business_app_onboarding" } : {}),
        },
      },
    );
  });
}
