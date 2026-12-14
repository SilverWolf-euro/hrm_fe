// Đăng nhập Microsoft (OAuth2 authorization code) — dùng chung cho Login và MicrosoftCallback.
const CLIENT_ID = "a5aa5270-29d9-4df5-b8ee-01303951be01";
const TENANT = "26cc160b-35bf-4025-999d-e9e02e508b44";
// Phải khớp với scope BE dùng khi đổi code lấy token (User.Read để gọi Graph /me)
const SCOPE = "openid profile email offline_access User.Read";

export const MS_RETRY_KEY = "ms_login_retry";
export const MS_MAX_AUTO_RETRY = 2;

const generateState = (bytes = 16) => {
  const arr = new Uint8Array(bytes);
  window.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => ("0" + b.toString(16)).slice(-2)).join("");
};

export const msRedirectUri = () => `${window.location.origin}/callback/microsoft`;

// Lưu NHIỀU state đang chờ (mỗi lần bấm đăng nhập / mỗi tab 1 state) thay vì 1 khóa duy nhất:
// trước đây mở 2 tab hoặc bấm đăng nhập 2 lần → state tab sau ghi đè tab trước → callback báo lệch state.
const STATES_KEY = "oauth_states";
const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 10;

function readPendingStates() {
  try {
    const list = JSON.parse(localStorage.getItem(STATES_KEY) || "[]");
    const now = Date.now();
    return Array.isArray(list) ? list.filter((s) => s && s.v && now - s.t < STATE_TTL_MS) : [];
  } catch {
    return [];
  }
}

function addPendingState(state) {
  const list = [...readPendingStates(), { v: state, t: Date.now() }].slice(-MAX_PENDING_STATES);
  localStorage.setItem(STATES_KEY, JSON.stringify(list));
}

// Trả về true nếu state hợp lệ (do chính trình duyệt này tạo, còn hạn) và xoá nó khỏi danh sách.
export function consumePendingState(state) {
  const list = readPendingStates();
  const legacy = localStorage.getItem("oauth_state");
  localStorage.removeItem("oauth_state");
  const ok = !!state && (list.some((s) => s.v === state) || legacy === state);
  localStorage.setItem(STATES_KEY, JSON.stringify(list.filter((s) => s.v !== state)));
  return ok;
}

export function startMicrosoftLogin({ resetRetry = true } = {}) {
  if (resetRetry) sessionStorage.removeItem(MS_RETRY_KEY);
  const state = generateState(16);
  // Lưu state để kiểm tra ở callback
  addPendingState(state);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: msRedirectUri(),
    response_mode: "query",
    scope: SCOPE,
    state,
  });
  window.location.href = `https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/authorize?${params.toString()}`;
}

// Tự khởi động lại luồng đăng nhập khi lỗi tạm thời (tối đa MS_MAX_AUTO_RETRY lần). Trả về false nếu đã hết lượt.
export function retryMicrosoftLogin() {
  const n = Number(sessionStorage.getItem(MS_RETRY_KEY) || 0);
  if (n >= MS_MAX_AUTO_RETRY) {
    sessionStorage.removeItem(MS_RETRY_KEY);
    return false;
  }
  sessionStorage.setItem(MS_RETRY_KEY, String(n + 1));
  startMicrosoftLogin({ resetRetry: false });
  return true;
}
