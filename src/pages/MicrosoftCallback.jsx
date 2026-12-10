import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { setPermissionsFromToken } from "../utils/permissionStore";
import { msRedirectUri, retryMicrosoftLogin, MS_RETRY_KEY } from "../utils/msLogin";

// Mã code Microsoft chỉ dùng được 1 lần → ghi nhớ code đã gửi để không đổi lại (StrictMode / reload)
const USED_CODE_KEY = "ms_login_used_code";

class RetryableError extends Error {}

export default function MicrosoftCallback() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Đang đăng nhập...");
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const failToLogin = (msg) => {
      setMessage(msg);
      setTimeout(() => navigate("/login"), 2500);
    };

    const run = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const state = params.get("state");
        const error = params.get("error");
        const errorDescription = params.get("error_description");

        if (error) {
          failToLogin(`Đăng nhập thất bại: ${errorDescription || error}`);
          return;
        }
        if (!code) {
          failToLogin("Không nhận được code từ Microsoft.");
          return;
        }
        if (sessionStorage.getItem(USED_CODE_KEY) === code) {
          // Code này đã được xử lý (reload trang) → bắt đầu lại luồng đăng nhập
          throw new RetryableError("code đã được sử dụng");
        }

        // Kiểm tra state (chống CSRF). Lệch state thường do mở nhiều tab đăng nhập → thử lại luồng mới.
        const savedState = localStorage.getItem("oauth_state");
        if (savedState && state !== savedState) {
          throw new RetryableError("State không hợp lệ");
        }
        localStorage.removeItem("oauth_state");
        sessionStorage.setItem(USED_CODE_KEY, code);

        const apiUrl = `${process.env.REACT_APP_BASE_API}/api/v1/authenticate/microsoftCallback`;
        let response;
        try {
          response = await fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            // redirect_uri phải trùng với giá trị đã dùng khi authorize
            body: JSON.stringify({ code, state, redirect_uri: msRedirectUri() }),
          });
        } catch (netErr) {
          throw new RetryableError(netErr?.message || "Lỗi kết nối");
        }

        if (!response.ok) {
          let body = {};
          try {
            body = await response.json();
          } catch {
            /* ignore */
          }
          if (body?.error === "user not registered") {
            failToLogin("Tài khoản chưa được đăng ký hoặc đã bị khóa trên hệ thống HRM.");
            return;
          }
          // Lỗi đổi code / Graph / DB tạm thời → thử lại
          throw new RetryableError(body?.error || `HTTP ${response.status}`);
        }

        const data = await response.json();
        const token = data?.accessToken || data?.access_token;
        if (!token) {
          failToLogin("Không nhận được accessToken");
          return;
        }
        localStorage.setItem("accessToken", token);
        setPermissionsFromToken(token);
        if (data.user) {
          localStorage.setItem("userInfo", JSON.stringify(data.user));
        } else if (data.Department && data.FullName) {
          localStorage.setItem("userInfo", JSON.stringify(data));
        }
        sessionStorage.removeItem(MS_RETRY_KEY);
        sessionStorage.removeItem(USED_CODE_KEY);
        navigate("/leave-requests-all");
      } catch (err) {
        console.error("[MicrosoftCallback]", err);
        if (err instanceof RetryableError && retryMicrosoftLogin()) {
          setMessage("Đang đăng nhập lại...");
          return;
        }
        failToLogin("Có lỗi khi xử lý đăng nhập Microsoft. Vui lòng thử lại.");
      }
    };

    run();
  }, [navigate]);

  return (
    <div style={{ padding: 24 }}>
      <h2>{message}</h2>
    </div>
  );
}
