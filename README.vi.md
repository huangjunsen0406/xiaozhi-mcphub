# xiaozhi-mcphub: Cầu nối công cụ MCP và giao diện quản lý tối ưu cho nền tảng Xiaozhi AI

[中文版](README.zh.md) \| [English](README.md) \| **Tiếng Việt**

**xiaozhi-mcphub** là cầu nối MCP (Model Context Protocol -- Giao thức
ngữ cảnh mô hình) và giao diện quản lý được tối ưu hóa cho nền tảng
Xiaozhi AI. Dự án cung cấp khả năng quản lý nhiều Endpoint, tự động kết
nối lại, định tuyến thông minh dựa trên vector và hỗ trợ truy cập tương
thích OpenAPI.

![Giao diện tổng quan](assets/dashboard.png)

## 🚀 Các tính năng chính

-   **Tích hợp Xiaozhi nâng cao**:
    -   **Quản lý nhiều Endpoint**: Hỗ trợ kết nối WebSocket hai chiều
        với nhiều Endpoint Xiaozhi (bật/tắt, chỉnh sửa, kết nối lại và
        truy vấn trạng thái).
    -   **Tự động kết nối lại thông minh**: Hỗ trợ chế độ kết nối lại
        nhanh, thời gian chờ tăng dần theo cấp số nhân (Exponential
        Backoff), thử lại không giới hạn và khoảng thời gian nghỉ. Tất
        cả đều có thể cấu hình thông qua biến môi trường.
    -   **Đồng bộ hóa công cụ**: Khi danh sách công cụ trên máy chủ thay
        đổi, hệ thống sẽ thông báo đến các Endpoint Xiaozhi để cập nhật
        danh sách công cụ mới nhất.
    -   **Phân nhóm và định tuyến thông minh**: Có thể liên kết Endpoint
        với các nhóm hoặc sử dụng cơ chế định tuyến thông minh `$smart`.
-   **Quản lý MCP (kế thừa và cải tiến)**:
    -   Quản lý các máy chủ MCP tiêu chuẩn với các phương thức kết nối
        STDIO / SSE / HTTP.
    -   Bật/tắt máy chủ, công cụ và Prompt; hỗ trợ mô tả và phân nhóm.
    -   Cung cấp điểm truy cập MCP thống nhất, điểm truy cập theo nhóm
        và điểm truy cập riêng cho từng máy chủ.
-   **Giao diện quản lý và xác thực**:
    -   Giao diện quản trị được xây dựng bằng React + Vite + Tailwind,
        hỗ trợ quản lý Máy chủ, Nhóm, Người dùng, Nhật ký, Cài đặt,
        Endpoint Xiaozhi và Chợ MCP.
    -   Xác thực dựa trên JWT, tích hợp Middleware quản lý ngữ cảnh
        người dùng và tài khoản quản trị mặc định.
-   **OpenAPI và truy cập công cụ trực tiếp**:
    -   Cung cấp tài liệu OpenAPI và các Endpoint thống kê.
    -   Cho phép gọi trực tiếp công cụ của từng máy chủ thông qua các
        Endpoint tương thích OpenAPI.

## 🧩 Những điểm khác biệt chính so với phiên bản gốc

-   Bổ sung tính năng quản lý nhiều Endpoint Xiaozhi và theo dõi trạng
    thái (vẫn đảm bảo tương thích ngược, tập trung mở rộng khả năng quản
    lý nhiều Endpoint).
-   Bổ sung chiến lược kết nối lại riêng cho từng Endpoint và công tắc
    bật/tắt chế độ kết nối lại nhanh trên toàn hệ thống.
-   Cải tiến cơ chế định tuyến thông minh `$smart` (tùy chọn), hỗ trợ
    liên kết tự động với Xiaozhi.
-   Cơ sở dữ liệu sử dụng **PostgreSQL + pgvector**, đồng thời tự động
    khởi tạo các máy chủ mẫu và tài khoản quản trị mặc định.

## 🔧 Hướng dẫn cài đặt nhanh

### Phương pháp 1: Sử dụng DockerHub (khuyến nghị)

``` bash
# Tải image về máy
docker pull huangjunsen/xiaozhi-mcphub:latest

# Khởi chạy (điều chỉnh DB URL và mật khẩu theo môi trường của bạn)
# Sử dụng DB_URL (phiên bản 1.1.x).
# DATABASE_URL từ phiên bản 1.0.3 vẫn được hỗ trợ để tương thích ngược.
docker run -d \
  --name xiaozhi-mcphub \
  -p 3000:3000 \
  -e DB_URL="postgres://xiaozhi:xiaozhi123456@host.docker.internal:5432/xiaozhi_mcphub" \
  -e SMART_ROUTING_ENABLED="false" \
  -v $(pwd)/data:/app/data \
  huangjunsen/xiaozhi-mcphub:latest

# Truy cập giao diện quản lý
# http://localhost:3000
```

**Các biến môi trường tùy chọn:**

-   `ADMIN_PASSWORD`: Mật khẩu khởi tạo cho tài khoản `admin`. Chỉ có
    hiệu lực trong lần khởi chạy đầu tiên khi cơ sở dữ liệu người dùng
    chưa có dữ liệu. Sẽ bị bỏ qua nếu đã tồn tại người dùng.
-   `BASE_PATH`: Cấu hình triển khai ứng dụng trong một đường dẫn con
    (ví dụ: `/mcphub`).
-   `JWT_SECRET`: Khóa bí mật JWT (khuyến nghị thiết lập rõ ràng khi
    triển khai môi trường thực tế).
-   `SMART_ROUTING_ENABLED`: Bật/tắt tính năng định tuyến thông minh
    (mặc định là `"false"`).
-   `OPENAI_API_KEY`, `OPENAI_API_BASE_URL`,
    `OPENAI_API_EMBEDDING_MODEL`: Các biến cần thiết khi kích hoạt định
    tuyến thông minh.

> **Tài khoản quản trị mặc định (`admin`):**
>
> -   **Docker Compose (`docker-compose.yml`):** Mặc định cấu hình
>     `ADMIN_PASSWORD: "${ADMIN_PASSWORD:-admin123}"`, do đó có thể đăng
>     nhập ngay bằng tài khoản `admin` / `admin123` (hoặc mật khẩu tùy
>     chỉnh trong `ADMIN_PASSWORD`). Sau khi đăng nhập, giao diện sẽ yêu
>     cầu đổi mật khẩu.
> -   **Docker `docker run` / môi trường Production không cấu hình
>     `ADMIN_PASSWORD`:** Trong lần khởi chạy đầu tiên khi cơ sở dữ liệu
>     người dùng còn trống, hệ thống tự động tạo mật khẩu ngẫu nhiên và
>     hiển thị trong nhật ký khởi động
>     (`Generated admin password: ...`). Kiểm tra bằng lệnh
>     `docker logs xiaozhi-mcphub`. Bạn cũng có thể chủ động đặt mật
>     khẩu bằng `-e ADMIN_PASSWORD="your-secure-password"`.
> -   **Nâng cấp từ phiên bản cũ (ví dụ: v1.0.3):** Thông tin đăng nhập
>     quản trị hiện có trong cơ sở dữ liệu sẽ được giữ nguyên, không bị
>     ghi đè.
> -   **Phát triển cục bộ (`NODE_ENV=development` / `pnpm dev`):** Nếu
>     không thiết lập `ADMIN_PASSWORD`, tài khoản mặc định là `admin` /
>     `admin123`.
> -   Vui lòng đổi mật khẩu quản trị sau lần đăng nhập đầu tiên. Lưu ý:
>     Việc tạo mới hoặc chỉnh sửa máy chủ MCP sử dụng phương thức
>     `STDIO` yêu cầu tài khoản quản trị.

### Phương pháp 2: Cài đặt nhanh bằng Docker Compose

Kho mã nguồn đã tích hợp sẵn tệp `docker-compose.yml`, bao gồm cả dịch
vụ `pgvector` và ứng dụng MCPHub.

``` bash
# Khởi chạy toàn bộ hệ thống
docker compose up -d

# Xem nhật ký hoạt động (tùy chọn)
docker compose logs -f mcphub
```

**Các biến môi trường quan trọng** (có thể chỉnh sửa trong tệp compose
nếu cần):

-   `DB_URL`: Địa chỉ kết nối cơ sở dữ liệu theo định dạng
    `postgres://xiaozhi:<password>@db:5432/xiaozhi_mcphub`. Biến cũ
    `DATABASE_URL` vẫn được hỗ trợ.
-   `ADMIN_PASSWORD`: Mật khẩu khởi tạo tài khoản `admin`. Mặc định là
    `admin123` trong `docker-compose.yml`. Chỉ có hiệu lực trong lần
    khởi chạy đầu tiên khi cơ sở dữ liệu còn trống. Hãy thay đổi mật
    khẩu trong tệp compose hoặc ngay sau khi đăng nhập. Nếu xóa dòng
    này, hệ thống sẽ tự động tạo mật khẩu ngẫu nhiên và ghi vào nhật ký
    khởi động.
-   `SMART_ROUTING_ENABLED`: Bật/tắt định tuyến thông minh (mặc định là
    `"false"`).
-   Các biến tùy chọn: `BASE_PATH`, `JWT_SECRET`, `OPENAI_API_KEY`...
    (xem phần hướng dẫn bên trên).

### Nâng cấp từ phiên bản v1.0.3

Nếu bạn đã nâng cấp lên phiên bản 1.1.x nhưng các máy chủ MCP bị biến
mất, **TUYỆT ĐỐI KHÔNG XÓA VOLUME POSTGRESQL**.

Từ phiên bản 1.1.x trở lên, hệ thống sẽ tự động phát hiện bảng dữ liệu
cũ `mcp_servers` (nếu vẫn còn tồn tại) và sao chép những bản ghi còn
thiếu sang bảng mới `servers` khi khởi động.

Khuyến nghị đổi tên biến môi trường như sau:

``` bash
# Trước đây (v1.0.3)
DATABASE_URL=postgres://xiaozhi:…@db:5432/xiaozhi_mcphub

# Sau khi nâng cấp (1.1.x) – giữ nguyên thông tin đăng nhập và volume
DB_URL=postgres://xiaozhi:…@db:5432/xiaozhi_mcphub
```

Xem hướng dẫn chi tiết:
[documents/docs/configuration/upgrade-from-v103.md](documents/docs/configuration/upgrade-from-v103.md).

### Phương pháp 3: Phát triển và chạy thử cục bộ

**Yêu cầu môi trường:**

-   Node.js 24 trở lên.
-   pnpm.
-   PostgreSQL 16 trở lên (khuyến nghị sử dụng dịch vụ `db` trong tệp
    compose của dự án).

``` bash
# Sao chép mã nguồn
git clone https://github.com/huangjunsen0406/xiaozhi-mcphub.git
cd xiaozhi-mcphub

# Cài đặt các gói phụ thuộc
pnpm install

# Khởi chạy cơ sở dữ liệu cục bộ (tùy chọn, có thể dùng lại dịch vụ db trong compose)
docker compose up -d db

# Thiết lập kết nối cơ sở dữ liệu (hoặc ghi vào tệp .env)
export DB_URL="postgres://xiaozhi:xiaozhi123456@localhost:5432/xiaozhi_mcphub"

# Khởi chạy đồng thời Backend (:3000) và Frontend (Vite :5173)
pnpm dev
```

Truy cập giao diện Frontend tại `http://localhost:5173`. Frontend sẽ tự
động chuyển tiếp các yêu cầu đến Backend tại cổng `3000`.

Trong chế độ phát triển cục bộ (`NODE_ENV=development`), nếu không thiết
lập `ADMIN_PASSWORD`, tài khoản quản trị mặc định là `admin` /
`admin123`.

## 🗺️ Định tuyến thông minh (tùy chọn)

Thiết lập `SMART_ROUTING_ENABLED` thành `true` và cung cấp
`OPENAI_API_KEY` để kích hoạt tính năng này.

Hệ thống sử dụng `pgvector` để lưu trữ và lập chỉ mục dữ liệu vector.
Nếu chưa có dữ liệu vector, quá trình xây dựng chỉ mục sẽ được bỏ qua và
dữ liệu sẽ được bổ sung sau thông qua các dịch vụ xử lý vector.

## 🖥️ Các chức năng của giao diện quản lý (Frontend)

-   **Dashboard (Tổng quan):** Hiển thị thông tin tổng quan và trạng
    thái hoạt động của hệ thống.
-   **Servers (Máy chủ):** Quản lý máy chủ MCP và các công cụ.
-   **Groups (Nhóm):** Phân nhóm và gán máy chủ.
-   **Users (Người dùng):** Quản lý tài khoản và phân quyền (dành cho
    quản trị viên).
-   **Logs (Nhật ký):** Theo dõi nhật ký hoạt động theo thời gian thực
    và lịch sử.
-   **Settings (Cài đặt):** Cấu hình hệ thống, bao gồm cả định tuyến
    thông minh.
-   **Xiaozhi Endpoints:** Quản lý các Endpoint kết nối với Xiaozhi.
-   **Market (Chợ MCP):** Tìm kiếm và cài đặt máy chủ MCP từ cộng đồng.

## 📦 Cấu hình mặc định và khởi tạo hệ thống

-   **Tài khoản quản trị mặc định:** Tên đăng nhập là `admin`. Trong lần
    khởi chạy đầu tiên khi cơ sở dữ liệu người dùng còn trống ở môi
    trường Production/Docker, hệ thống sẽ sử dụng mật khẩu trong
    `ADMIN_PASSWORD` nếu được cấu hình. Nếu không, hệ thống tự động tạo
    mật khẩu ngẫu nhiên và ghi vào nhật ký khởi động (kiểm tra bằng
    `docker logs`). Mật khẩu `admin123` chỉ được sử dụng mặc định trong
    môi trường phát triển cục bộ (`NODE_ENV=development`).
-   **Các máy chủ MCP mặc định:** `amap` / `playwright` / `fetch` /
    `slack`. Có thể chỉnh sửa trực tiếp trên giao diện quản lý hoặc cấu
    hình thông qua biến môi trường (ENV).

## 📄 Giấy phép (Apache License 2.0)

Dự án được phát hành theo giấy phép **Apache License 2.0**.

Khi phân phối lại dự án, cần giữ nguyên các tệp `LICENSE` và `NOTICE`,
đồng thời ghi rõ những nội dung đã chỉnh sửa.

Xem chi tiết tại [`LICENSE`](LICENSE) và [`NOTICE`](NOTICE).

## 🤝 Đóng góp cho dự án

Mọi đóng góp đều được hoan nghênh!

Vui lòng tạo Issue hoặc Pull Request (PR) nếu bạn muốn báo lỗi, đề xuất
cải tiến hoặc đóng góp tính năng mới cho dự án.

## 🔗 Liên kết hữu ích

-   **Mã nguồn dự án:**
    <https://github.com/huangjunsen0406/xiaozhi-mcphub>
-   **Nền tảng Xiaozhi AI:** <https://xiaozhi.me>
-   **Model Context Protocol (MCP):** <https://modelcontextprotocol.io>
