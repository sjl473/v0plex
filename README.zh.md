# v0plex

基于 Next.js + React + TypeScript + Carbon Design System 构建的文档站点生成器。

## 快速开始

```bash
sh docker/1-setup.sh   # 构建镜像 + 启动容器 + 安装依赖（容器保持运行）
sh docker/2-build.sh   # 在容器内执行 pnpm run build
sh docker/3-run.sh     # 运行静态站点（http://localhost:3000）
```

> 首次运行前请将 `.env.example` 复制为 `.env` 并配置本地内容源；`.env` 已被 Git 忽略。

构建成功后会自动清除编译、VMD 和 frontpage 中间产物，只保留用于部署的 `gh-page-output/`。预览或发布完成后执行 `pnpm clean:generated`，即可连静态输出一起删除。清理只删除可重新生成的 `dev/` 同步副本，不会删除 `.env` 或 `.env` 配置的外部内容仓库。

## 本地开发环境（VSCode 智能提示）

将两个 `node_modules/`（根目录 + frontpage）打包成单个 tarball，跨机器转移后还原，
让 VSCode 解析所有导入、不报错。无需联网、无需包管理器。

```bash
./scripts/fake-vscode-offline-nm.sh pack      # 源机器：打包两个 node_modules -> fake-vscode-offline-nm.tar.gz
./scripts/fake-vscode-offline-nm.sh restore   # 目标机器：解压还原两个 node_modules
```

- `pack`：把 `node_modules/` + `frontpage/node_modules/` 打进一个 `fake-vscode-offline-nm.tar.gz`
  （pnpm 符号链接原样保留，硬链接变为独立副本）。
- `restore`：先清空两个 `node_modules/`，解压还原，并创建 `.next/types/routes.d.ts`
  占位文件避免 VSCode 报 TS6053。
- 平台特定的原生二进制（esbuild/sharp）随包携带但无害——TS 语言服务器只读 `.d.ts`/`.js`，
  从不执行它们，跨架构（如 macOS arm64 → x86 Linux）lint 结果一致。

## 内容源配置（`.env`）

| 变量 | 说明 |
|------|------|
| `USE_LOCAL_GIT=false` | 远程 git 模式（默认），构建时容器内 `git clone $GIT_REPO_URL` |
| `USE_LOCAL_GIT=true` | 本地 git 仓库模式，bind mount `LOCAL_GIT_PATH`（离线可用） |
| `LOCAL_GIT_PATH` | 宿主机本地仓库路径（仅 local 模式） |
| `LOCAL_GIT_MOUNT_TARGET` | 由 `config/content-source.server.ts` 读取的内容路径（仅 local 模式必需） |
| `GIT_REPO_URL` | 远程仓库地址（仅 remote 模式必需） |
| `GIT_BRANCH` | 远程仓库分支（仅 remote 模式必需） |

## 断网镜像

将已安装好全部依赖的容器打包成 tar 文件，拷贝到断网机器上使用。

打包永远是这三步，跟模式无关：

```bash
# 源码仓库：https://git.example.com/clpm/v0plex.git
cd /path/to/v0plex
sh docker/1-setup.sh
docker commit v0plex-builder v0plex-offline:latest
docker save v0plex-offline:latest -o v0plex-offline.tar
```

### 远程 git 模式（默认）

`.env`：`USE_LOCAL_GIT=false`，`GIT_REPO_URL=https://git.example.com/clpm/v0plex-markdown.git`。

**离线安装（能连内网 git，别的外网连不了）：**

```bash
docker load -i v0plex-offline.tar

docker run -d --name v0plex-offline \
  -v /path/to/v0plex:/v0plex \
  -p 3000:3000 \
  -e CHROME_BIN=/usr/bin/chromium \
  -e GIT_REPO_URL=https://git.example.com/clpm/v0plex-markdown.git \
  -e GIT_BRANCH=main \
  v0plex-offline:latest sleep infinity

sh docker/2-build.sh v0plex-offline
sh docker/3-run.sh v0plex-offline
```

> 只需拷贝两样东西：`v0plex-offline.tar`、`/path/to/v0plex`（源码）。
> 源码可从 `https://git.example.com/clpm/v0plex.git` 克隆。
> build 时自动 `git clone` markdown 内容到 `dev/`。

### 本地 git 模式

`.env`：`USE_LOCAL_GIT=true`，`LOCAL_GIT_PATH=/path/to/v0plex-markdown`。

**离线安装（完全断网）：**

```bash
docker load -i v0plex-offline.tar

docker run -d --name v0plex-offline \
  -v /path/to/v0plex:/v0plex \
  -v /path/to/v0plex-markdown:/v0plex-markdown:ro \
  -p 3000:3000 \
  -e CHROME_BIN=/usr/bin/chromium \
  -e USE_LOCAL_GIT=true \
  -e LOCAL_GIT_MOUNT_TARGET=/v0plex-markdown \
  v0plex-offline:latest sleep infinity

sh docker/2-build.sh v0plex-offline
sh docker/3-run.sh v0plex-offline
```

> 需要拷贝三样东西：`v0plex-offline.tar`、`/path/to/v0plex`（源码）、`/path/to/v0plex-markdown`（内容仓库）。
> build 完全离线，markdown 通过 bind mount 挂载，不需要 git。

### 原理

| 资源 | 位置 | docker commit 能否捕获 |
|------|------|----------------------|
| node_modules | `/opt/deps/`（容器可写层） | 能 |
| .venv-pandoc | `/workspace/.venv-pandoc/`（镜像层） | 能 |
| dev/（markdown 内容） | `/v0plex/dev/`（bind mount） | 不能 |
| gh-page-output（构建产物） | `/v0plex/gh-page-output/`（bind mount） | 不能，需重新 build |
