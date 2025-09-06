# Remote Test Plan & Checklist — RO IoT Control Board (HTTP/JSON)

**Context & Choices (for sign‑off)**

* ✅ 2.1 API interface integration (HTTP/JSON over TLS)
* ✅ 3.1 Self‑built server (staging + production)
* ✅ 4.3.2 Power: 24V DC
* ✅ 4.6.4 (2) Encapsulation + potting (IP‑rated sealed protection)
* ✅ Compatibility: RO ≤ 400G
* ☐ Display, PCB size, connectors per 4.7 (confirm exact pin map)

> **目标**：支持中国端远程上线设备并与约旦端服务器联调，验证遥测（Telemetry）、远程指令（Commands）、离线工作（Offline）、OTA 升级、租赁配额锁机（Quota Lock）。

---

## 1) 信息确认清单 / Info to confirm with Manufacturer

**设备/固件 / Device & FW**

* 设备唯一标识（`device_id`）与密钥（`secret`）：生成方式、长度、字符集、是否贴纸/二维码提供。
* 蜂窝模组型号与基带（例如 EC200/EC25/ME361 等），TLS 版本支持（≥ TLS 1.2），根证书更新机制。
* 最大 HTTP 包体大小、超时（connect/read）、重试回退策略。
* 固件版本格式（语义化如 `1.0.3`），OTA 支持断点续传/校验（SHA‑256）。

**蜂窝/网络 / Cellular & Network**

* SIM 提供方（你方/我方）、APN、是否需要白名单 IP、每月流量套餐。
* 心跳与轮询频率（建议：心跳 60–120s；命令轮询 60s）。
* NTP 同步（或由服务端在 401/响应头返回时间戳）。

**I/O 与传感器 / I/O & Sensors**

* XH2.54‑12P 引脚定义：电源/进水阀/废水阀/高压/低压/水泵（高低电平逻辑、继电器/三极管）。
* 流量计脉冲常数（pulses/L），TDS（304 不锈钢）输出规范、去抖/滤波。
* 屏幕刷新/显示需求（TDS/用水量/剩余天数/状态图标）。

**租赁/计费 / Rental & Quota**

* 配额单位（升/天数）、锁机条件、解锁命令所需参数与提示信息。

---

## 2) 约旦端测试环境 / Jordan‑side Test Environment

* **Staging 基础域名**：`https://iot-staging.example.com`（占位符，最终以实际为准）
* **认证**：`device_id` + HMAC‑SHA256 `secret`，报文体+时间戳签名。
* **最小接口集 / Minimal API Set**

### 2.1 Telemetry（设备 → 服务器）

**POST** `/iot/v1/telemetry`
**Headers**:

* `X-Device-Id: <device_id>`
* `X-Timestamp: <unix_ms>`
* `X-Signature: <hex(HMAC_SHA256(secret, X-Timestamp + body))>`
* `Content-Type: application/json`

**Body (JSON)**

```json
{
  "msg_id": "b2c52c2f-6a4a-4a7e-a45c-1b0b1b1e5e10",
  "ts": 1725600000123,
  "uptime_s": 9345,
  "net": {"rssi": -72, "rat": "LTE"},
  "power": {"v": 24.1},
  "status": "produce",  
  "tds": {"in": 220, "out": 11},
  "flow": {"pulses": 345, "liters": 6.72},
  "counters": {"total_l": 126.4, "daily_l": 12.3},
  "quota": {"type": "volume", "remaining_l": 3.6, "locked": false},
  "alarms": ["LOW_PRESSURE"],
  "fw": {"ver": "1.0.3"}
}
```

**Response**: `200 OK` with `{ "ok": true }`

### 2.2 Commands（服务器 → 设备）

**GET** `/iot/v1/commands?device_id=...&since=...`
**Response**

```json
{
  "commands": [
    {"id":"cmd-101","type":"flush","params": {"duration_s": 30},"valid_until": 1725600600000},
    {"id":"cmd-102","type":"set_quota","params": {"remaining_l": 5}}
  ]
}
```

**POST** `/iot/v1/command-ack`
Body

```json
{"device_id":"dev-001","command_id":"cmd-101","ts":1725600010000,"result":"ok","detail":"started"}
```

### 2.3 OTA（查询最新固件）

**GET** `/iot/v1/ota/latest?device_id=...&fw=1.0.2`
**Response**

```json
{"ver":"1.0.3","url":"https://cdn.example.com/fw/ro-1.0.3.bin","sha256":"<hex>","size":523456,"mandatory":false,"notes":"bugfix"}
```

### 2.4 健康检查 / Ping

**GET** `/iot/v1/ping` → `200 {"now": 1725600000123}`

**建议轮询策略 / Polling**

* Telemetry：状态变化即时上报 + 心跳每 60–120s。
* Commands：60s 轮询，指数退避上限 5 分钟。
* 批量/缓存：断网缓存至 5,000 条或 24 小时，重连后 FIFO 上传。

---

## 3) 远程联调步骤 / Remote Bring‑Up Steps (China ↔ Jordan)

**T‑2 天**

1. 我方生成 `device_id/secret`（≥ 32 随机字节，Base32/Hex），CSV 通过端到端加密渠道共享。
2. 开通 `staging` 域名与 TLS 证书，白名单（如需要）。
3. 提供 Postman Collection（含签名脚本）与 `curl` 示例给你方。

**T‑1 天**
4\. 你方烧录固件，配置 APN、`device_id/secret`，验证 `/ping`。
5\. 空载上报一帧 Telemetry，确认服务器验签通过。

**测试日（90 分钟窗口）**
6\. **Connectivity**：连续心跳 3 次（≤120s 周期），无丢帧。
7\. **Produce Start**：进入制水，上报 `status=produce`、流量/脉冲累进。
8\. **Command RTT**：下发 `flush`，60 秒内收到 `ack` 且实际状态改变（遥测可见）。
9\. **Offline**：断网 5 分钟，期间继续制水→配额到期自动 `locked=true`；重连后补传不重号（`msg_id` 去重）。
10\. **Quota Unlock**：充值→下发 `unlock` 或 `set_quota`，设备解锁并继续上报。
11\. **OTA**：查询 latest→下载→校验 SHA‑256→升级→重启→上报新 `fw.ver`。
12\. **Power Loss**：断电→上电，计数/状态合理恢复。

**验收标准 / Acceptance**

* Telemetry 丢包率 < 1%；命令往返 ≤ 60s；OTA 成功率 100%。
* 所有关键用例（6–12）全部通过并有时间戳日志。

---

## 4) 请求与响应数据字典 / Data Dictionary

**status**: `idle | produce | flush | lock | alarm`

**alarms**:

* `LOW_PRESSURE`（低压开关断开）
* `HIGH_PRESSURE`（高压开关闭合过久）
* `LEAK`（可选，流量异常）
* `TDS_HIGH_OUT`（纯水 TDS 超标阈值）

**command types**:

* `power_on`, `power_off`, `flush{duration_s}`, `lock`, `unlock`, `set_quota{remaining_l|days}`, `set_poll{hb_s,cmd_s}`, `calibrate_flow{pulses_per_l}`

**错误码 / Error Codes（服务器 → 设备）**

* `40101` 未授权/签名错误（返回 `Date` 头用于对时）
* `42901` 频率过高（返回 `Retry-After`）
* `400xx` 请求体字段缺失/类型错误
* `500xx` 服务器内部错误（重试）

---

## 5) 测试用日志与追踪 / Logging & Tracing

* 请求 ID（`x-request-id`）与设备 `msg_id` 关联。
* 服务器保存原始包体与解析后对象（脱敏）。
* 提供联调看板：在线设备数、心跳延迟、命令 RTT、失败率。

---

## 6) 交付物 / Deliverables

**你方（中国制造商）**

* 线上样机（带流量计、TDS 传感器、阀/泵仿真亦可）、安装好 SIM 与固件。
* 固件支持以上接口与签名；提供 I/O 引脚表、脉冲常数、固件版本号。

**我方（约旦/服务器侧）**

* `staging` 端点可用，HMAC 验签开启。
* **Production-ready Postman Collection** + 环境（`base_url`, `device_id`, `secret`）。
* 设备清单 CSV（`device_id,secret,notes`）。
* **Comprehensive Test Execution Guide** 与通过/失败矩阵。
* **Professional Testing Suite** with MIT License for international collaboration.

---

## 7) 给对方的确认函（双语可直接发送）

**English**

> We confirm the HTTP/JSON API option (2.1) and self‑hosted cloud (3.1). Power is 24V DC (4.3.2) and the board will be encapsulated and potted (4.6.4‑2). Please provision each device with a unique `device_id` and `secret` and configure APN. We will share a staging base URL, device credentials (CSV), and a **production-ready Postman collection** for testing. The device should: (1) POST telemetry on state change and heartbeat every 60–120s, (2) GET commands every 60s with exponential backoff, (3) support offline buffering and later upload, and (4) check `/ota/latest` for firmware updates. Let's schedule a 90‑minute remote test window to validate connectivity, command round‑trip, offline behavior, quota lock/unlock, and OTA.
>
> **Contact**: Dr. ALMotasem Bellah Younis, PhD - motasem.youniss@gmail.com  
> **Company**: Natural Power Jordan - Water Treatment Solutions

**中文**

> 我们确认选择 HTTP/JSON API 方案（2.1）与自建云端（3.1）。电源为 24V 直流（4.3.2），控制板采用注塑封装+灌胶（4.6.4‑2）。请为每台设备配置唯一的 `device_id` 与 `secret`，并设置好 APN。我们会提供联调用的 `staging` 域名、设备凭据（CSV）以及 **生产级 Postman 集合**。设备需：（1）状态变化即刻上报 Telemetry，且心跳每 60–120 秒，（2）每 60 秒拉取 Commands（退避），（3）具备离线缓存后补传，（4）支持访问 `/ota/latest` 进行固件更新。建议安排 90 分钟远程联调，验证连通性、指令闭环、离线与配额锁机、OTA 等场景。
>
> **联系人**：Dr. ALMotasem Bellah Younis, PhD - motasem.youniss@gmail.com  
> **公司**：Natural Power Jordan - 水处理解决方案

---

## 8) 参考 `curl` 示例 / Quick curl Examples

```bash
# Telemetry
curl -X POST "$BASE/iot/v1/telemetry" \
  -H "X-Device-Id: $DEVICE" \
  -H "X-Timestamp: $TS" \
  -H "X-Signature: $SIG" \
  -H "Content-Type: application/json" \
  -d '{"msg_id":"uuid","ts":'$TS',"status":"produce","flow":{"liters":1.2},"tds":{"in":220,"out":12}}'

# Pull commands
curl "$BASE/iot/v1/commands?device_id=$DEVICE&since=$TS" \
  -H "X-Device-Id: $DEVICE" -H "X-Timestamp: $TS" -H "X-Signature: $SIG"

# Ack
curl -X POST "$BASE/iot/v1/command-ack" -H "Content-Type: application/json" \
  -d '{"device_id":"'$DEVICE'","command_id":"cmd-101","ts":'$TS',"result":"ok"}'
```

---

## 9) 迁移到 MQTT 的备注（后续可选）

* 当在线设备 > 10k、命令时延 < 5s 严格要求、或需要消息 QoS 时，可评估 MQTT（TLS）+ 保活 60s + 主题分区。
* 目前阶段 HTTP 方案足以支持样机与早期部署。

---

## 10) 最终验收表（样例）

| Test         | Step          | Expected                   | Result |
| ------------ | ------------- | -------------------------- | ------ |
| Connectivity | Heartbeat ×3  | ≤120s interval, 200 OK     | ☐      |
| Telemetry    | produce start | status=produce; liters ↑   | ☐      |
| Command RTT  | flush         | ack ≤60s; status=flush     | ☐      |
| Offline      | 5 min cut     | buffer & FIFO upload       | ☐      |
| Quota Lock   | 5 L limit     | auto lock at threshold     | ☐      |
| Unlock       | set\_quota    | locked→false; continue     | ☐      |
| OTA          | 1.0.2→1.0.3   | sha256 ok; fw\.ver updated | ☐      |
| Power Loss   | reboot        | counters restored          | ☐      |

---

## 📞 **Contact Information**

**Dr. ALMotasem Bellah Younis, PhD**  
**Senior Water Treatment Solutions Engineer**  
**Natural Power Jordan**

- **Email**: motasem.youniss@gmail.com
- **Specialization**: Water Treatment Solutions & IoT Systems
- **Project**: RO IoT Control Board Testing Suite
- **License**: MIT License (International Collaboration)

---

— End of Plan —
