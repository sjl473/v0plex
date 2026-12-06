# v0plex

## 1. 配置

```bash
cp .env.example .env
```

编辑 `.env`，选择一种内容来源：

```dotenv
# 远程 Git
CONTENT_SOURCE=git
GIT_REPO_URL=https://github.com/sjl473/v0plex-markdown.git
GIT_BRANCH=main

# 或者 Local folder
CONTENT_SOURCE=local-folder
LOCAL_FOLDER_PATH=/absolute/path/to/docs
```

`.env` 会被 Git 跟踪，不要写入密码或密钥。

元数据规则：`git`、`default` 和字段省略都要求 Markdown 文件已有 Git 提交记录。`created_at` 取首次提交日期，`last_updated_at` 取最近提交日期，`authors` 取去重后的提交作者。没有 Git 历史会构建失败。显式日期或作者数组会覆盖 Git：

```yaml
created_at: git
last_updated_at: git
authors: git
```

可选：在 `config/min-site.config.ts` 中设置编辑链接前缀：

```ts
export const EDIT_THIS_PAGE_URL = 'https://git.example.com/team/docs/edit/main';
```

## 2. 使用 Docker 构建并导出

按顺序执行。镜像名和容器名为必填参数，每个项目实例使用不同名称：

```bash
# 构建镜像 v0plex-eximbank-builder:latest，并启动容器 v0plex-eximbank-builder。
# 这一步只安装依赖，不编译网站。
./docker/v0plex build v0plex-eximbank-builder:latest v0plex-eximbank-builder

# 在容器 v0plex-eximbank-builder 内编译网站。
./docker/v0plex compile v0plex-eximbank-builder

# 将网站复制到宿主机 gh-page-output/。
./docker/v0plex export v0plex-eximbank-builder
```

如需同时生成 `vmd-archive.zip`：

```bash
./docker/v0plex compile v0plex-eximbank-builder --archive
./docker/v0plex export v0plex-eximbank-builder
```

`build` 会临时使用宿主机代理，构建结束后自动取消代理设置。

## 3. 打包并恢复 Docker 容器

```bash
# 将容器 v0plex-eximbank-builder 打包为镜像 v0plex-eximbank-offline:latest。
# 成功后替换 v0plex-offline.tar.gz。
./docker/v0plex pack v0plex-eximbank-builder v0plex-eximbank-offline:latest

# 从 v0plex-offline.tar.gz 恢复镜像 v0plex-eximbank-offline:latest。
# 再从该镜像创建容器 v0plex-eximbank-builder。
./docker/v0plex load v0plex-eximbank-offline:latest v0plex-eximbank-builder
```

## 4. 使用本地 pnpm 安装并导出

要求：Node.js 26.x。未安装全局 pnpm 时，入口会自动使用 Corepack 或 `npx pnpm@10`。

```bash
./pnpm/v0plex install
./pnpm/v0plex export
```

如需同时生成 `vmd-archive.zip`：

```bash
./pnpm/v0plex export --archive
```

## 5. 在本地预览静态网站

完成 Docker 导出或本地 pnpm 导出后执行：

```bash
./pnpm/v0plex serve
```

打开 `http://localhost:3000`。

使用其他端口：

```bash
PORT=3001 ./pnpm/v0plex serve
```

## 6. 运行测试

```bash
pnpm exec tsx --env-file=.env --test tests/vmd/*.test.ts
```
