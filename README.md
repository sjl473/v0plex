# v0plex（银河麒麟 V10 SP3 专用版）

本分支为 `cexim-special`。本分支提供的 Docker 离线包仅面向以下环境，其他操作系统、CPU 架构或 Docker 版本均未适配，请勿直接混用。

## 适用环境

| 项目 | 要求 |
| --- | --- |
| 操作系统 | 银河麒麟高级服务器操作系统 **V10 SP3** |
| CPU 架构 | **x86_64 / amd64** |
| Docker | **18.09.0** |
| Docker API | **1.39** |
| 容器运行时 | **Debian 11（Bullseye）/ glibc 2.31** |
| Node.js / pnpm | **26.15.1 / 10.34.9** |

不适用于银河麒麟桌面版、其他 V10 SP 版本、ARM64/aarch64 机器，以及其他 Docker 版本。

部署前检查：

```bash
uname -m
docker version
```

`uname -m` 应输出 `x86_64`，Docker 客户端和服务端版本均应为 `18.09.0`，服务端 API 版本应为 `1.39`。

## 离线包

文件名：

```text
v0plex-offline.tar.gz
```

镜像名称：

```text
v0plex-eximbank-offline:debian-docker-18.09
```

SHA-256：

```text
72f15057d5aa98ce0146da2442421ff4b346ffc89f4417adfc935117ec33a771
```

传输到银河麒麟服务器后，先校验文件：

```bash
sha256sum v0plex-offline.tar.gz
```

## 加载并启动

在项目根目录执行：

```bash
./docker/v0plex load \
  v0plex-eximbank-offline:debian-docker-18.09 \
  v0plex-eximbank-builder-18.09
```

该命令会加载离线镜像，并创建、启动名为 `v0plex-eximbank-builder-18.09` 的容器。如果同名容器已经存在，脚本会将其替换。

也可以不使用脚本，直接执行：

```bash
docker load -i v0plex-offline.tar.gz

docker run -d \
  --name v0plex-eximbank-builder-18.09 \
  v0plex-eximbank-offline:debian-docker-18.09
```

检查容器：

```bash
docker ps --filter name=v0plex-eximbank-builder-18.09
```

## 导出编译结果

离线镜像已经包含编译完成的网站和内容归档，无需在服务器上重新安装依赖。

网站文件位于容器内：

```text
/workspace/v0plex/gh-page-output
```

内容归档位于容器内：

```text
/workspace/v0plex/vmd-archive.zip
```

将编译结果导出到项目根目录：

```bash
./docker/v0plex export v0plex-eximbank-builder-18.09
```

导出后，网站位于宿主机的 `gh-page-output/` 目录。

## Docker 18.09 兼容说明

- 容器运行时使用 Debian 11 和 glibc，不使用 Alpine 或 musl；Node.js 26.15.1 使用官方二进制。
- 离线包由 Docker 18.09.0 原生构建并使用 `docker save` 打包。
- 已在 Docker 18.09.0 默认 seccomp 配置下完成依赖安装、完整网站编译、离线打包、重新加载及容器启动验证，无需额外 seccomp 参数。
- `docker/v0plex` 使用逐个 `-e KEY=VALUE` 传递环境变量，不使用 Docker 18.09 不支持的 `docker exec --env-file`。
- 直接加载和启动本离线包不需要 BuildKit 或 Docker Buildx。
- Debian 11 软件包来自 Debian 官方归档站，保留仓库签名校验，仅关闭归档 Release 文件的过期时间检查。
