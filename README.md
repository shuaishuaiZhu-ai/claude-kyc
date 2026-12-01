# Claude KYC 查询

[打开独立下载页](https://shuaishuaizhu-ai.github.io/claude-kyc/) · [下载 v1.1.0 ZIP](https://github.com/shuaishuaiZhu-ai/claude-kyc/releases/download/v1.1.0/claude-kyc-1.1.0.zip)

下载 ZIP 并解压，在 `chrome://extensions` 启用开发者模式，点击「加载已解压的扩展程序」，选择含 `manifest.json` 的文件夹。打开已登录的 Claude 标签页并点击扩展图标即可查询。

展开「组织详情」可查看套餐、组织类型、计费类型、限流层级及账号能力。KYC 详情包含状态码、验证服务、检查类型，以及验证记录的创建、更新和完成时间。弹窗只显示接口提供的字段。

查询使用当前标签页，仅向 claude.ai 发起同源 GET 请求。关闭弹窗即清除本次结果。「复制摘要」会把组织名称、ID 和上述详情写入剪贴板。

查询路径参考 [VallierDev/claude-kyc-checker](https://github.com/VallierDev/claude-kyc-checker)。这是非官方扩展，Claude 网页接口可能变更。

## 构建与发布

在此目录运行 `python build.py`（Python 3.8+，仅使用标准库）。版本来自 `extension/manifest.json`。脚本生成版本化 ZIP，并在 `site/index.html` 填入下载地址、大小和 SHA-256。

双击 `site/index.html` 可本地使用。对外发布时，将完整的 `site/` 目录上传至静态托管。开发时也可以在此目录执行 `python -m http.server 8080 --bind 127.0.0.1 --directory site` 浏览下载页。
