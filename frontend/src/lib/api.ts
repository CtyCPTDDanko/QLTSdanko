import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message;
    // Lỗi 401 của chính các API đăng nhập (sai mật khẩu, tài khoản khóa...) phải để
    // trang hiển thị thông báo, không được tự tải lại trang đăng nhập.
    const requestUrl = String(error.config?.url || '');
    const isAuthFormRequest = /\/auth\/(login|forgot-password|reset-password)\b/.test(requestUrl);
    if (isAuthFormRequest) {
      return Promise.reject(error);
    }
    if (error.response?.status === 401 || (error.response?.status === 403 && message === 'Invalid or expired token.')) {
      localStorage.removeItem('token');
      localStorage.removeItem('auth_user');
      const redirect = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?redirect=${redirect}`;
    }
    return Promise.reject(error);
  }
);

/** Địa chỉ gốc của backend (không có /api), dùng cho link file /uploads/... */
export const getBackendOrigin = (): string => {
  const base = String(api.defaults.baseURL || '/api');
  return base.replace(/\/api\/?$/, '');
};

/** Biến đường dẫn file do backend trả về (/uploads/...) thành URL mở được. */
export const resolveFileUrl = (fileUrl?: string | null): string => {
  if (!fileUrl) return '';
  if (/^(https?:|blob:|data:)/i.test(fileUrl)) return fileUrl;
  return `${getBackendOrigin()}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
};

/** URL tới một API GET kèm token, cho các link mở bằng tab mới (PDF...). */
export const apiUrlWithToken = (path: string): string => {
  const token = localStorage.getItem('token') || '';
  const sep = path.includes('?') ? '&' : '?';
  return `${api.defaults.baseURL}${path}${sep}token=${encodeURIComponent(token)}`;
};

/** Tải file từ API có xác thực rồi lưu xuống máy. */
export const downloadFromApi = async (path: string, fallbackName: string, params?: any) => {
  const res = await api.get(path, { params, responseType: 'blob' });
  const disposition = String(res.headers?.['content-disposition'] || '');
  const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
  const fileName = match ? decodeURIComponent(match[1] || match[2]) : fallbackName;
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export default api;
