# v0plex

## 本地安装和运行

要求 Node.js 26.x。

```bash
cp .env.example .env
./pnpm/v0plex install
```

编辑 `.env` 选择内容来源，然后构建并预览：

```bash
./pnpm/v0plex export
./pnpm/v0plex serve
```

打开 `http://localhost:3000`。

可选：在 `config/min-site.config.ts` 中将 `SITE_LANGUAGE` 设置为 `'zh-cn'` 或 `'en'`。每次构建只启用一种语言。

## 使用 Docker 构建和导出

```bash
# 构建镜像并启动容器。
./docker/v0plex build v0plex-eximbank-builder:latest v0plex-eximbank-builder

# 编译网站。
./docker/v0plex compile v0plex-eximbank-builder

# 将网站导出到 gh-page-output/。
./docker/v0plex export v0plex-eximbank-builder
```

## 打包和恢复 Docker 容器

```bash
# 将容器打包为离线镜像。
./docker/v0plex pack v0plex-eximbank-builder v0plex-eximbank-offline:latest

# 将离线镜像恢复为容器。
./docker/v0plex load v0plex-eximbank-offline:latest v0plex-eximbank-builder
```
